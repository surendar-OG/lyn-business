import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';

export type EnquiryAvatar = {
  skin: string;
  hair: string;
  outfit: string;
  style: 'long' | 'short' | 'bun' | 'curly';
};

export type EnquiryType = {
  /** Segmented-control label. */
  label: string;
  /** Headline shown in the coloured band. */
  title: string;
  /** Floating label for the message field. */
  messageLabel: string;
  /** Band colour for this enquiry type. */
  band: string;
  /** Suggested interests (optional chips). */
  chips: string[];
  avatar: EnquiryAvatar;
};

type Props = {
  endpoint: string;
  phoneLabel?: string;
  fallbackEmail: string;
  fallbackPhone: string;
  submitLabel: string;
  consentLabel: string;
  types: EnquiryType[];
};

type Values = {
  name: string;
  email: string;
  phone: string;
  message: string;
  consent: boolean;
};

type Errors = Partial<Record<keyof Values, string>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TOTAL_STEPS = 5;

/* Avatar art from the enquiry design. Kept local: it is illustration, not data. */
function avatarSvg({ skin, hair, outfit, style }: EnquiryAvatar) {
  const back =
    style === 'long'
      ? `<path d="M62 86c-6-40 16-58 38-58s44 18 38 58c3 24 1 44-8 56H70c-9-12-11-32-8-56z" fill="${hair}"/>`
      : '';
  const extra =
    style === 'bun'
      ? `<circle cx="100" cy="38" r="15" fill="${hair}"/>`
      : style === 'curly'
        ? `<circle cx="70" cy="62" r="13" fill="${hair}"/><circle cx="130" cy="62" r="13" fill="${hair}"/><circle cx="100" cy="44" r="15" fill="${hair}"/>`
        : '';
  return `<svg viewBox="0 0 200 200">${back}<path d="M10 200C10 156 52 136 100 136s90 20 90 64z" fill="${outfit}"/><rect x="88" y="108" width="24" height="34" fill="${skin}"/><path d="M82 136l18 22 18-22z" fill="${skin}"/><circle cx="100" cy="84" r="34" fill="${skin}"/>${extra}<path d="M66 84c-2-30 14-48 34-48s36 18 34 48c-8-14-18-22-34-22s-26 8-34 22z" fill="${hair}"/><circle cx="88" cy="86" r="2.7" fill="#1b1713"/><circle cx="112" cy="86" r="2.7" fill="#1b1713"/><circle cx="81" cy="96" r="5" fill="rgba(232,69,44,.28)"/><circle cx="119" cy="96" r="5" fill="rgba(232,69,44,.28)"/><path d="M91 98q9 8 18 0" stroke="#1b1713" stroke-width="2.7" fill="none" stroke-linecap="round"/></svg>`;
}

/* Celebration is decoration only: skipped under reduced motion and harmless if
   the browser refuses the animation. */
function burst(x: number, y: number, count = 26) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let fx = document.querySelector<HTMLElement>('.enq-fx');
  if (!fx) {
    fx = document.createElement('div');
    fx.className = 'enq-fx';
    fx.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fx);
  }
  const colours = ['#e8452c', '#2f5b46', '#e3a233', '#1b1713', '#c9744f'];
  for (let i = 0; i < count; i += 1) {
    const piece = document.createElement('span');
    const size = 5 + Math.random() * 6;
    const angle = Math.random() * Math.PI * 2;
    const distance = 80 + Math.random() * 140;
    piece.className = 'enq-cf';
    piece.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size * 1.8}px;background:${colours[i % 5]}`;
    fx.appendChild(piece);
    piece
      .animate(
        [
          { transform: 'translate(0,0) rotate(0)', opacity: 1 },
          {
            transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance + 70}px) rotate(${Math.random() * 720 - 360}deg)`,
            opacity: 0,
          },
        ],
        { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.1,.7,.3,1)' },
      )
      .addEventListener('finish', () => piece.remove());
  }
}

export default function ContactForm({
  endpoint,
  phoneLabel = 'Phone',
  fallbackEmail,
  fallbackPhone,
  submitLabel,
  consentLabel,
  types,
}: Props) {
  const canSend = Boolean(endpoint);
  const uid = useId().replace(/[:]/g, '');
  const [values, setValues] = useState<Values>({ name: '', email: '', phone: '', message: '', consent: false });
  const [errors, setErrors] = useState<Errors>({});
  const [typeIndex, setTypeIndex] = useState(0);
  const [interests, setInterests] = useState<string[]>([]);
  // With no endpoint there is nothing to send to, so the honest state is the first state —
  // in the server-rendered markup, before React hydrates, rather than only after a click.
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'notice' | 'error'>(canSend ? 'idle' : 'notice');

  const buttonRef = useRef<HTMLButtonElement>(null);
  const okRef = useRef<HTMLDivElement>(null);

  const active = types[typeIndex] ?? types[0];

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (!values.name.trim()) next.name = 'Tell us your name.';
    if (!values.email.trim()) next.email = 'We need an email address to reply.';
    else if (!emailPattern.test(values.email.trim())) next.email = 'That email address looks incomplete.';
    if (!values.phone.trim()) next.phone = 'A reachable number, please.';
    else if (values.phone.replace(/\D/g, '').length < 8) next.phone = 'That number looks too short.';
    if (!values.message.trim()) next.message = 'A sentence about what you need is enough.';
    if (!values.consent) next.consent = 'Please tick this so we can reply.';
    return next;
  };

  const fieldError = (key: keyof Values) => errors[key];

  const stepCount =
    [values.name.trim().length > 1, emailPattern.test(values.email.trim()), values.phone.replace(/\D/g, '').length >= 7, values.message.trim().length > 3].filter(
      Boolean,
    ).length + (values.consent ? 1 : 0);

  const chooseType = (index: number) => {
    setTypeIndex(index);
    setInterests([]);
  };

  const toggleInterest = (chip: string) => {
    setInterests((current) => (current.includes(chip) ? current.filter((c) => c !== chip) : [...current, chip]));
  };

  const aimButton = (event: React.PointerEvent<HTMLButtonElement>) => {
    const button = buttonRef.current;
    if (!button) return;
    const rect = button.getBoundingClientRect();
    button.style.setProperty('--bx', `${event.clientX - rect.left}px`);
    button.style.setProperty('--by', `${event.clientY - rect.top}px`);
  };

  const reset = () => {
    setValues({ name: '', email: '', phone: '', message: '', consent: false });
    setErrors({});
    setInterests([]);
    setTypeIndex(0);
    setStatus(canSend ? 'idle' : 'notice');
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setStatus('idle');
      const order = ['name', 'email', 'phone', 'message', 'consent'] as const;
      const firstKey = order.find((key) => found[key]);
      window.requestAnimationFrame(() => {
        if (firstKey) document.getElementById(`${uid}-${firstKey}`)?.focus();
      });
      return;
    }

    // Nothing is configured to receive this, so say so instead of pretending to send it.
    if (!canSend) {
      setStatus('notice');
      return;
    }

    setStatus('sending');
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...values, enquiryType: active.title, interests }),
      });
      if (!response.ok) throw new Error(String(response.status));
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  };

  useEffect(() => {
    if (status !== 'sent') return;
    const target = okRef.current;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top + rect.height * 0.42);
  }, [status]);

  const describedBy = (key: keyof Values) => (fieldError(key) ? `${uid}-${key}-error` : undefined);

  return (
    <>
      <div className="enq-band" style={{ background: active.band }}>
        <span className="enq-kick">Enquiry type</span>
        <div className="enq-bt">{active.title}</div>
        <span
          key={typeIndex}
          className="enq-av"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: avatarSvg(active.avatar) }}
        />
        <span className="enq-ring" aria-hidden="true">
          <svg viewBox="0 0 36 36">
            <circle className="enq-rb" cx="18" cy="18" r="15.9155" />
            <circle
              className="enq-rf"
              cx="18"
              cy="18"
              r="15.9155"
              strokeDasharray={`${(stepCount / TOTAL_STEPS) * 100} 100`}
            />
          </svg>
          <b>{stepCount}/{TOTAL_STEPS}</b>
        </span>
      </div>

      <form
        className="enq-form"
        onSubmit={onSubmit}
        noValidate
        toolname="lyn_business_enquiry"
        tooldescription="Fill the LYN Business enquiry form for hiring, a job search or digital growth. The visitor reviews and submits it."
      >
        <div className="enq-seg" role="radiogroup" aria-label="I am">
          <span className="enq-th" aria-hidden="true" style={{ transform: `translateX(${typeIndex * 100}%)` }} />
          {types.map((type, index) => (
            <label key={type.label}>
              <input
                type="radio"
                name="enquiry-type"
                value={index}
                checked={typeIndex === index}
                onChange={() => chooseType(index)}
                toolparamdescription="Enquiry type: hiring, job seeker or growth."
              />
              <span>{type.label}</span>
            </label>
          ))}
        </div>

        <div className="enq-two">
          <div className={`enq-f${fieldError('name') ? ' err' : ''}`}>
            <input
              id={`${uid}-name`}
              name="name"
              type="text"
              autoComplete="name"
              toolparamdescription="Full name of the person making the enquiry."
              placeholder=" "
              required
              value={values.name}
              onChange={(e) => set('name', e.target.value)}
              onBlur={() => setErrors((e) => ({ ...e, name: validate().name }))}
              aria-invalid={fieldError('name') ? 'true' : 'false'}
              aria-describedby={describedBy('name')}
            />
            <label htmlFor={`${uid}-name`}>Name *</label>
            <span className="enq-em" id={`${uid}-name-error`} aria-live="polite">{fieldError('name')}</span>
          </div>

          <div className={`enq-f${fieldError('email') ? ' err' : ''}`}>
            <input
              id={`${uid}-email`}
              name="email"
              type="email"
              autoComplete="email"
              toolparamdescription="Email address where LYN Business should reply."
              placeholder=" "
              required
              value={values.email}
              onChange={(e) => set('email', e.target.value)}
              onBlur={() => setErrors((e) => ({ ...e, email: validate().email }))}
              aria-invalid={fieldError('email') ? 'true' : 'false'}
              aria-describedby={describedBy('email')}
            />
            <label htmlFor={`${uid}-email`}>Email *</label>
            <span className="enq-em" id={`${uid}-email-error`} aria-live="polite">{fieldError('email')}</span>
          </div>
        </div>

        <div className={`enq-f${fieldError('phone') ? ' err' : ''}`}>
          <input
            id={`${uid}-phone`}
            name="phone"
            type="tel"
            autoComplete="tel"
            toolparamdescription="Phone or WhatsApp number, including country code."
            placeholder=" "
            required
            value={values.phone}
            onChange={(e) => set('phone', e.target.value)}
            onBlur={() => setErrors((e) => ({ ...e, phone: validate().phone }))}
            aria-invalid={fieldError('phone') ? 'true' : 'false'}
            aria-describedby={describedBy('phone')}
          />
          <label htmlFor={`${uid}-phone`}>{phoneLabel} *</label>
          <span className="enq-em" id={`${uid}-phone-error`} aria-live="polite">{fieldError('phone')}</span>
        </div>

        <div className={`enq-f${fieldError('message') ? ' err' : ''}`}>
          <textarea
            id={`${uid}-message`}
            name="message"
            placeholder=" "
            required
            toolparamdescription="The role to fill, the work wanted, or the business goal."
            value={values.message}
            onChange={(e) => set('message', e.target.value)}
            onBlur={() => setErrors((e) => ({ ...e, message: validate().message }))}
            aria-invalid={fieldError('message') ? 'true' : 'false'}
            aria-describedby={describedBy('message')}
          />
          <label htmlFor={`${uid}-message`}>{active.messageLabel}</label>
          <span className="enq-em" id={`${uid}-message-error`} aria-live="polite">{fieldError('message')}</span>
        </div>

        <div className="enq-ci">
          <small>Interested in <span>(optional)</span></small>
          <div className="enq-chips in" key={typeIndex}>
            {active.chips.map((chip, index) => (
              <button
                key={chip}
                type="button"
                className={interests.includes(chip) ? 'on' : undefined}
                style={{ '--k': index } as CSSProperties}
                aria-pressed={interests.includes(chip)}
                onClick={() => toggleInterest(chip)}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        <label className={`enq-ck${fieldError('consent') ? ' err' : ''}`}>
          <input
            id={`${uid}-consent`}
            type="checkbox"
            name="consent"
            checked={values.consent}
            toolparamdescription="Permission for LYN Business to contact this person about the enquiry."
            onChange={(e) => set('consent', e.target.checked)}
            aria-invalid={fieldError('consent') ? 'true' : 'false'}
            aria-describedby={fieldError('consent') ? `${uid}-consent-error` : undefined}
          />
          <b>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5 11-11" /></svg>
          </b>
          <span>{consentLabel}</span>
        </label>
        <p className="enq-ck-err" id={`${uid}-consent-error`} aria-live="polite">{fieldError('consent')}</p>

        <button
          ref={buttonRef}
          className={`enq-hb${status === 'sending' ? ' load' : ''}${stepCount === TOTAL_STEPS ? ' ready' : ''}`}
          type="submit"
          disabled={status === 'sending'}
          onPointerEnter={aimButton}
          onPointerMove={aimButton}
          aria-busy={status === 'sending'}
        >
          <span className="enq-tx">
            <span>{submitLabel}</span>
            <span>{submitLabel}</span>
          </span>
          <i className="enq-ar" aria-hidden="true">→</i>
        </button>

        <p className="enq-fine">Required fields are marked with an asterisk. We use these details only to answer your enquiry.</p>

        {(status === 'notice' || status === 'error') && (
          <div className={`enq-notice${status === 'error' ? ' enq-notice--error' : ''}`} role="status" aria-live="polite">
            {status === 'notice' ? (
              <span>
                This build is not connected to an inbox yet, so nothing was sent. Until the form endpoint is configured, email{' '}
                <a href={`mailto:${fallbackEmail}`}>{fallbackEmail}</a> or call{' '}
                <a href={`tel:${fallbackPhone.replace(/\s/g, '')}`}>{fallbackPhone}</a>. Nothing was lost — your message is still in the form.
              </span>
            ) : (
              <span>
                The form could not be sent. Please try again, or email{' '}
                <a href={`mailto:${fallbackEmail}`}>{fallbackEmail}</a>.
              </span>
            )}
          </div>
        )}
      </form>

      {status === 'sent' && (
        <div ref={okRef} className="enq-ok is-on" role="status" aria-live="polite">
          <div className="enq-stamp">Received</div>
          <p>Thank you. Your enquiry is on its way — we reply on working days.</p>
          <button type="button" onClick={reset}>Write another</button>
        </div>
      )}
    </>
  );
}

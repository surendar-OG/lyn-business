/* LYN Business enquiry — page-level interactions for the premium v2 section.
   The card and its form are React (ContactForm.tsx); this file only handles the
   left column: entrance, cursor heat, parallax, copy buttons, open-now pill and
   the starburst sticker. All selectors are scoped to [data-enquiry]. */

const root = document.querySelector<HTMLElement>('[data-enquiry]');

if (root) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const wrap = root.querySelector<HTMLElement>('[data-enq-wrap]');
  if (wrap) {
    if (!('IntersectionObserver' in window)) {
      wrap.classList.add('enq-go');
    } else {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            wrap.classList.add('enq-go');
            observer.disconnect();
          }
        },
        { threshold: 0.15 },
      );
      observer.observe(wrap);
    }
  }

  /* Headline letters warm up near the cursor. Splitting is presentation only:
     the heading keeps an aria-label with the full sentence. */
  const title = root.querySelector<HTMLElement>('[data-enq-title]');
  if (title && !reduced) {
    title.setAttribute('aria-label', title.getAttribute('data-enq-label') ?? (title.textContent ?? '').replace(/\s+/g, ' ').trim());
    const letters: HTMLElement[] = [];

    const split = (node: Node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const fragment = document.createDocumentFragment();
          for (const character of child.nodeValue ?? '') {
            if (character === ' ') {
              fragment.appendChild(document.createTextNode(' '));
            } else {
              const span = document.createElement('span');
              span.className = 'enq-hl';
              span.textContent = character;
              fragment.appendChild(span);
              letters.push(span);
            }
          }
          child.parentNode?.replaceChild(fragment, child);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          const element = child as Element;
          if (element.tagName.toLowerCase() !== 'svg') split(element);
        }
      });
    };

    split(title);

    let mouseX = -999;
    let mouseY = -999;
    let heatFrame = 0;

    const heat = () => {
      heatFrame = 0;
      letters.forEach((letter) => {
        const rect = letter.getBoundingClientRect();
        const distance = Math.hypot(mouseX - (rect.left + rect.width / 2), mouseY - (rect.top + rect.height / 2));
        letter.style.setProperty('--g', Math.max(0, 1 - distance / 150).toFixed(2));
      });
    };

    root.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!heatFrame) heatFrame = requestAnimationFrame(heat);
    });
    root.addEventListener('pointerleave', () => {
      mouseX = -999;
      mouseY = -999;
      if (!heatFrame) heatFrame = requestAnimationFrame(heat);
    });
  }

  /* Slow vertical drift for the oversized "Hi". */
  if (!reduced) {
    let scrollFrame = 0;
    const onScroll = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const rect = root.getBoundingClientRect();
        root.style.setProperty('--sy', String(Math.max(-window.innerHeight, Math.min(window.innerHeight, -rect.top))));
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* Starburst sticker. jsdom/browsers without CSS polygon support keep the
     ten-point fallback declared in the stylesheet. */
  const star = root.querySelector<HTMLElement>('[data-enq-star]');
  if (star) {
    const points: string[] = [];
    const spikes = 18;
    for (let i = 0; i < spikes * 2; i += 1) {
      const radius = i % 2 ? 41 : 50;
      const angle = (i / (spikes * 2)) * Math.PI * 2;
      points.push(`${(50 + Math.cos(angle) * radius).toFixed(1)}% ${(50 + Math.sin(angle) * radius).toFixed(1)}%`);
    }
    star.style.setProperty('--star', `polygon(${points.join(',')})`);
  }

  /* Open-now pill, fixed to the office's India time. */
  const pill = root.querySelector<HTMLElement>('[data-enq-open]');
  const pillLabel = root.querySelector<HTMLElement>('[data-enq-open-label]');
  if (pill && pillLabel) {
    let day = '';
    let hour = 0;
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      hour: 'numeric',
      hour12: false,
    }).formatToParts(new Date());
    parts.forEach((part) => {
      if (part.type === 'weekday') day = part.value;
      if (part.type === 'hour') hour = Number(part.value) % 24;
    });
    const open = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(day) && hour >= 9 && hour < 18;
    pill.classList.toggle('on', open);
    pillLabel.textContent = open ? 'Open now' : 'Closed now';
  }

  /* Copy a phone number or email. */
  root.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy ?? '');
      } catch {
        /* Clipboard permission may be denied; the label is still useful. */
      }
      button.classList.add('ok');
      window.setTimeout(() => button.classList.remove('ok'), 1400);
    });
  });
}

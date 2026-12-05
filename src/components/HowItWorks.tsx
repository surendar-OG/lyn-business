import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import "./how-it-works.css";

/* ------------------------------------------------------------------ */
/* Types + default content                                             */
/* ------------------------------------------------------------------ */

export type HwPalette = "midnight" | "lavender" | "ember" | "ivory" | "sage" | "violet";
export type HwDeco = "bars" | "radar" | "venn";

export interface HwCard {
  chip: string;
  title: string;
  body: string;
  palette: HwPalette;
  deco?: HwDeco;
}

export interface HwTrack {
  title: string;
  cards: HwCard[];
}

export interface HowItWorksProps {
  id?: string;
  eyebrow?: string;
  /** One string per visual line of the heading. */
  headingLines?: string[];
  intro?: string;
  tracks?: HwTrack[];
  /** Set true when this section is the second section inside <SectionBlend>. */
  blendTarget?: boolean;
  className?: string;
}

const DEFAULT_TRACKS: HwTrack[] = [
  {
    title: "A shortlist you can defend.",
    cards: [
      {
        chip: "For employers",
        title: "Send the brief",
        body: "The role, the team, the timeline and the two or three things a hire must get right. One call is enough to start.",
        palette: "midnight",
        deco: "bars",
      },
      {
        chip: "For employers",
        title: "We search and screen",
        body: "Our own methodology: understand the client’s objective and the candidate’s job needs, then test both against the brief.",
        palette: "lavender",
        deco: "radar",
      },
      {
        chip: "For employers",
        title: "You meet the shortlist",
        body: "A small set of people who fit, each with a clear reason for being there. You decide; we keep the process moving.",
        palette: "ember",
        deco: "venn",
      },
    ],
  },
  {
    title: "A process that tells you where you stand.",
    cards: [
      {
        chip: "For job seekers",
        title: "Send your résumé",
        body: "One form, any role. Tell us the work you want next and the work you will not take.",
        palette: "ivory",
        deco: "bars",
      },
      {
        chip: "For job seekers",
        title: "We match it to live roles",
        body: "Your résumé is checked against open briefs, so you are only put forward where you genuinely fit.",
        palette: "sage",
        deco: "radar",
      },
      {
        chip: "For job seekers",
        title: "You hear back",
        body: "We tell you where you stand, in plain language, at every step until the offer.",
        palette: "violet",
        deco: "venn",
      },
    ],
  },
];

/* The three nebula / particle / beacon colours, one per step. */
const STEP_COLORS = [
  { r: 184, g: 230, b: 208, hex: "#B8E6D0" },
  { r: 212, g: 207, b: 255, hex: "#D4CFFF" },
  { r: 234, g: 62, b: 35, hex: "#EA3E23" },
];

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */

function Card({
  card,
  index,
  focused,
  onEnter,
  onLeave,
}: {
  card: HwCard;
  index: number;
  focused: boolean;
  onEnter: (index: number) => void;
  onLeave: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  // Fade/slide in once when scrolled into view. Kept in React state so a track
  // switch (which rewrites className) does not strip the revealed state.
  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);

  // Soft light that follows the cursor
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <article
      ref={ref}
      className={`hw-card hw-${card.palette}${shown ? " hw-in" : ""}${focused ? " is-focused" : ""}`}
      style={{ "--i": index } as CSSProperties}
      tabIndex={0}
      aria-label={`Step ${String(index + 1).padStart(2, "0")}: ${card.title}`}
      onPointerMove={onMove}
      onPointerEnter={() => onEnter(index)}
      onPointerLeave={onLeave}
      onFocus={() => onEnter(index)}
      onBlur={onLeave}
    >
      <span className="hw-num">{String(index + 1).padStart(2, "0")}</span>
      <div className="hw-body">
        <span className="hw-chip">{card.chip}</span>
        <h3>{card.title}</h3>
        <p>{card.body}</p>
      </div>
      {card.deco === "bars" && (
        <div className="hw-deco hw-bars" aria-hidden="true">
          <i /><i /><i /><i />
        </div>
      )}
      {card.deco === "radar" && <div className="hw-deco hw-radar" aria-hidden="true" />}
      {card.deco === "venn" && (
        <div className="hw-deco hw-venn" aria-hidden="true">
          <i /><i /><b />
        </div>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

export default function HowItWorks({
  id,
  eyebrow = "How it works",
  headingLines = ["Two ways in.", "One method."],
  intro = "Understand the role before the résumé. Understand the candidate before the offer. Then make the introduction.",
  tracks = DEFAULT_TRACKS,
  blendTarget = false,
  className = "",
}: HowItWorksProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetRef = useRef(STEP_COLORS[0]);
  const [activeTrack, setActiveTrack] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [focusedStep, setFocusedStep] = useState<number | null>(null);

  const track = tracks[activeTrack] ?? tracks[0];
  const accent = STEP_COLORS[activeStep] ?? STEP_COLORS[0];
  const baseId = id ?? "how-it-works";
  const headingId = `${baseId}-title`;
  const panelId = `${baseId}-panel`;

  useEffect(() => {
    targetRef.current = STEP_COLORS[activeStep] ?? STEP_COLORS[0];
  }, [activeStep]);

  /* Heading + intro entrance */
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          wrap.classList.add("hw-go");
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(wrap);
    return () => io.disconnect();
  }, []);

  /* Colour-morphing micro-particle canvas */
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let raf = 0;
    let visible = true;
    let tick = 0;
    const current = { ...STEP_COLORS[0] };

    /* A few more motes than before, still restrained against the nebula. */
    const particles = Array.from({ length: 92 }, (_, i) => ({
      x: 0,
      y: 0,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.14 - Math.random() * 0.24,
      r: 0.9 + (i % 3) * 0.65,
      twinkleOffset: Math.random() * Math.PI * 2,
      tintMix: (i % 5) / 4,
      /* Cursor displacement is eased on the render position, never on the
         drift velocity, so motes settle back without drifting away. */
      ox: 0,
      oy: 0,
    }));

    /* Pointer field: motes ease away from the cursor and glow a little
       brighter near it, then return to their slow drift. */
    const pointer = { x: 0, y: 0, active: false };
    const FIELD = 260;
    let box = cv.getBoundingClientRect();

    const size = () => {
      const r = cv.getBoundingClientRect();
      const d = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      box = r;
      cv.width = W * d;
      cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };

    const draw = () => {
      tick += 0.025;
      const target = targetRef.current;
      current.r += (target.r - current.r) * 0.045;
      current.g += (target.g - current.g) * 0.045;
      current.b += (target.b - current.b) * 0.045;

      ctx.clearRect(0, 0, W, H);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -12) {
          p.y = H + 12;
          p.x = Math.random() * W;
        }
        if (p.x < -12) p.x = W + 12;
        if (p.x > W + 12) p.x = -12;

        /* Displacement toward a soft ring around the pointer: motes inside it
           ease outward, motes outside ease inward, and a small curl keeps the
           ring from looking like a perfect circle. */
        let tx = 0;
        let ty = 0;
        let near = 0;
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < FIELD && dist > 0.01) {
            const RING = 90;
            const band = 1 - Math.abs(dist - RING) / FIELD;
            if (band > 0) {
              near = band * band;
              const mag = near * 42;
              const radial = dist > RING ? -1 : 1;
              const swirl = near * 16;
              tx = (dx / dist) * radial * mag - (dy / dist) * swirl;
              ty = (dy / dist) * radial * mag + (dx / dist) * swirl;
            }
          }
        }
        p.ox += (tx - p.ox) * 0.1;
        p.oy += (ty - p.oy) * 0.1;

        /* Slow hover sway so the field feels suspended, not just rising. */
        const sway = Math.sin(tick * 0.55 + p.twinkleOffset) * 3;
        const px = p.x + p.ox + sway;
        const py = p.y + p.oy;

        const alpha = 0.22 + (Math.sin(tick + p.twinkleOffset) * 0.5 + 0.5) * 0.42 + near * 0.4;
        const r = Math.round(255 * (1 - p.tintMix) + current.r * p.tintMix);
        const g = Math.round(255 * (1 - p.tintMix) + current.g * p.tintMix);
        const b = Math.round(255 * (1 - p.tintMix) + current.b * p.tintMix);

        ctx.beginPath();
        ctx.arc(px, py, p.r + near * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, alpha).toFixed(3)})`;
        ctx.fill();
      }
    };

    const loop = () => {
      raf = 0;
      draw();
      if (visible) raf = requestAnimationFrame(loop);
    };
    const play = () => {
      if (!raf && visible) raf = requestAnimationFrame(loop);
    };

    size();
    for (const p of particles) {
      p.x = Math.random() * W;
      p.y = Math.random() * H;
    }
    draw();

    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(cv);

    /* Reduced motion gets one static frame, no loop and no hover field. */
    if (reduce) return () => ro.disconnect();

    /* Pointer field lives on the section, so moving over the cards still
       stirs the motes behind them. Mouse only; touch scrolling stays calm. */
    const section = cv.closest(".hw-section") ?? cv.parentElement;
    const onMove = (e: Event) => {
      const pe = e as globalThis.PointerEvent;
      if (pe.pointerType !== "mouse") return;
      box = cv.getBoundingClientRect();
      pointer.x = pe.clientX - box.left;
      pointer.y = pe.clientY - box.top;
      pointer.active =
        pointer.x >= 0 && pointer.y >= 0 && pointer.x <= box.width && pointer.y <= box.height;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    section?.addEventListener("pointermove", onMove, { passive: true });
    section?.addEventListener("pointerleave", onLeave, { passive: true });

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) play();
    });
    io.observe(cv);
    play();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      section?.removeEventListener("pointermove", onMove);
      section?.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const enter = (index: number) => {
    setActiveStep(index);
    setFocusedStep(index);
  };
  const leave = () => setFocusedStep(null);

  return (
    <section
      id={id}
      className={`hw-section ${className}`}
      aria-labelledby={headingId}
      {...(blendTarget ? { "data-blend-target": "" } : {})}
    >
      <div className="hw-base" aria-hidden="true" />
      <div className="hw-fx" aria-hidden="true">
        <div className={`hw-nebula hw-nebula--1${activeStep === 0 ? " is-active" : ""}`} />
        <div className={`hw-nebula hw-nebula--2${activeStep === 1 ? " is-active" : ""}`} />
        <div className={`hw-nebula hw-nebula--3${activeStep === 2 ? " is-active" : ""}`} />
        <div className="hw-gridlines" />
        <div className="hw-orbit" />
        <canvas ref={canvasRef} className="hw-particles" />
      </div>
      <div className="hw-seam hw-seam--top" aria-hidden="true" />
      <div className="hw-hairline" aria-hidden="true" />
      <div className="hw-seam hw-seam--bottom" aria-hidden="true" />

      <div ref={wrapRef} className="hw-wrap">
        <div className="hw-eyebrow">
          <span
            className="hw-beacon"
            style={{ background: accent.hex, boxShadow: `0 0 10px ${accent.hex}` }}
            aria-hidden="true"
          />
          <span>{eyebrow}</span>
        </div>

        <header className="hw-head">
          <h2 id={headingId}>
            {headingLines.map((line, i) => {
              const dot = line.endsWith(".");
              return (
                <span className="hw-ln" key={i}>
                  <span>
                    {dot ? line.slice(0, -1) : line}
                    {dot && (
                      <i className="hw-dot" aria-hidden="true">
                        .
                      </i>
                    )}
                  </span>
                </span>
              );
            })}
          </h2>
          <p className="hw-lead">{intro}</p>
        </header>

        <div className="hw-subbar">
          <div className="hw-subleft">
            <h3 className="hw-caption" key={activeTrack}>
              {track.title}
            </h3>
            <span className="hw-rule" aria-hidden="true" />
          </div>

          <div className="hw-switch" role="tablist" aria-label="Choose your path">
            {tracks.map((t, i) => (
              <button
                key={t.cards[0]?.chip ?? i}
                type="button"
                role="tab"
                id={`${baseId}-tab-${i}`}
                aria-selected={i === activeTrack}
                aria-controls={panelId}
                className={`hw-tab${i === activeTrack ? " is-active" : ""}`}
                onClick={() => {
                  setActiveTrack(i);
                  setFocusedStep(null);
                }}
              >
                {t.cards[0]?.chip ?? `Path ${i + 1}`}
              </button>
            ))}
          </div>
        </div>

        <div
          id={panelId}
          className={`hw-track${focusedStep !== null ? " has-focus" : ""}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeTrack}`}
        >
          {track.cards.map((c, i) => (
            <Card
              key={i}
              card={c}
              index={i}
              focused={focusedStep === i}
              onEnter={enter}
              onLeave={leave}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import BackgroundPaths from "./BackgroundPaths.tsx";
import "./services-neon.css";

/* ------------------------------------------------------------------ */
/* Types + default content                                             */
/* ------------------------------------------------------------------ */

type Accent = "red" | "mint" | "white" | "violet";
type Decor = "none" | "globe" | "sweep" | "orb";

export interface ServiceCard {
  title: string;
  body: string;
  items?: string[];
  cta: { label: string; href: string };
  accent?: Accent;
  decor?: Decor;
}

export interface ServicesNeonProps {
  /** One string per visual line of the heading. */
  headingLines?: string[];
  /** Small kicker above the heading. */
  eyebrow?: string;
  intro?: string;
  cards?: ServiceCard[];
  id?: string;
  headingId?: string;
  /** The blend stage owns the waves on the home page; keep this off there. */
  withWaves?: boolean;
  /** Enable the flowing ribbon background (BackgroundPaths). */
  withRibbon?: boolean;
  /** Enable the dual-tone contour wave from the Services design. */
  withContour?: boolean;
  className?: string;
}

const DEFAULT_LINES = ["Four ways", "we help you", "build a team"];
const DEFAULT_INTRO =
  "Recruitment at the centre. Training, regional hiring and growth around it — so a hire settles in and the business is easier to find.";

const DEFAULT_CARDS: ServiceCard[] = [
  {
    title: "Recruitment",
    body: "Permanent, temporary and volume hiring, run by people who read the brief first.",
    items: [
      "Permanent staffing",
      "Temporary staffing",
      "Walk-in interviews",
      "Campus recruitment & job fairs",
      "Sales-force recruitment",
      "Onsite recruitment",
      "Executive search",
      "RPO — human resource",
    ],
    cta: { label: "See recruitment services", href: "#" },
    accent: "red",
  },
  {
    title: "APAC recruitment",
    body: "Recruitment support for teams hiring across the Asia-Pacific region.",
    cta: { label: "See APAC support", href: "#" },
    accent: "mint",
    decor: "globe",
  },
  {
    title: "Training & placement",
    body: "IT and HR training with placement support, from manpower planning to executive HRM.",
    items: ["IT training & placement", "HR training & placement", "Ten practical HR modules"],
    cta: { label: "See training programmes", href: "#" },
    accent: "white",
    decor: "sweep",
  },
  {
    title: "Growth",
    body: "Business consulting and digital marketing that make the business easier to find.",
    items: ["Business consulting", "SEO, SEM and social", "Email and inbound marketing"],
    cta: { label: "See digital marketing", href: "#" },
    accent: "violet",
    decor: "orb",
  },
];

/* Grid spans: the four-card layout is 7 + 5 on row 1, 5 + 7 on row 2.
   With fewer cards (the digital/training toggle) the set falls back gracefully. */
const SPAN_SETS: Record<number, number[]> = {
  1: [12],
  2: [6, 6],
  3: [7, 5, 12],
  4: [7, 5, 5, 7],
};

/* ------------------------------------------------------------------ */
/* Neon wave canvas                                                    */
/* ------------------------------------------------------------------ */

const N = 34; // number of lines
const K = 90; // samples per line

export function NeonWaves() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const host = cv.parentElement;
    const ctx = cv.getContext("2d");
    if (!host || !ctx) return;
    /* In the blend stage the canvas sits in a pointer-events:none layer, so
       the wrapper carries the pointer events instead. */
    const stage = cv.closest<HTMLElement>(".section-blend") ?? host;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let t = 40;
    let raf = 0;
    let last = 0;
    let visible = true;
    const ys = Array.from({ length: N }, () => new Float32Array(K + 1));
    const ptr = { x: -999, y: -999, a: 0, on: false };
    const pulses = Array.from({ length: 8 }, () => ({
      l: Math.floor(Math.random() * N),
      u: Math.random(),
      v: 0.05 + Math.random() * 0.07,
    }));

    const size = () => {
      const r = cv.getBoundingClientRect();
      const d = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width;
      H = r.height;
      cv.width = W * d;
      cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };

    const lineY = (i: number, x: number, s: number) =>
      H * 0.5 +
      Math.sin(x * 0.0042 + t * 0.5 + i * 0.05) * H * 0.07 +
      Math.sin(x * 0.0017 - t * 0.3) * H * 0.1 +
      s * H * 0.62 * (0.65 + 0.35 * Math.sin(x * 0.0022 + t * 0.22 + s));

    const build = () => {
      for (let i = 0; i < N; i++) {
        const s = i / (N - 1) - 0.5;
        for (let k = 0; k <= K; k++) {
          const x = (-0.05 + (k / K) * 1.1) * W;
          let v = lineY(i, x, s);
          if (ptr.a > 0.001) {
            const dx = x - ptr.x;
            const dy = v - ptr.y;
            const f = Math.exp(-(dx * dx + dy * dy) / (170 * 170));
            v += (dy / (Math.abs(dy) + 26)) * f * 58 * ptr.a; // parts the lines around the cursor
          }
          ys[i][k] = v;
        }
      }
    };

    const path = (i: number) => {
      ctx.beginPath();
      for (let k = 0; k <= K; k++) {
        const x = (-0.05 + (k / K) * 1.1) * W;
        if (k) ctx.lineTo(x, ys[i][k]);
        else ctx.moveTo(x, ys[i][k]);
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      build();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      // 1. base lines
      ctx.lineWidth = 1;
      ctx.shadowBlur = 0;
      for (let i = 0; i < N; i++) {
        ctx.strokeStyle = `rgba(240,65,45,${0.1 + 0.14 * (1 - Math.abs(i / (N - 1) - 0.5) * 2)})`;
        path(i);
        ctx.stroke();
      }

      // 2. neon core: a few brighter lines with a soft glow
      ctx.shadowColor = "rgba(240,65,45,.9)";
      ctx.shadowBlur = 10;
      ctx.lineWidth = 1.3;
      for (let i = 3; i < N; i += 7) {
        ctx.strokeStyle = "rgba(255,106,74,.34)";
        path(i);
        ctx.stroke();
      }

      // 3. cursor lens: lines light up around the pointer
      if (ptr.a > 0.01) {
        const g = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, 260);
        g.addColorStop(0, `rgba(255,120,90,${0.95 * ptr.a})`);
        g.addColorStop(1, "rgba(255,120,90,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.shadowBlur = 14;
        for (let i = 0; i < N; i++) {
          path(i);
          ctx.stroke();
        }
      }

      // 4. travelling light pulses
      ctx.shadowBlur = 16;
      ctx.lineWidth = 2.2;
      for (const p of pulses) {
        const a = Math.max(0, Math.floor((p.u - 0.07) * K));
        const b = Math.min(K, Math.floor(p.u * K));
        if (b <= a) continue;
        const x0 = (-0.05 + (a / K) * 1.1) * W;
        const x1 = (-0.05 + (b / K) * 1.1) * W;
        const gr = ctx.createLinearGradient(x0, 0, x1, 0);
        gr.addColorStop(0, "rgba(255,106,74,0)");
        gr.addColorStop(1, "rgba(255,170,140,.95)");
        ctx.strokeStyle = gr;
        ctx.beginPath();
        for (let k = a; k <= b; k++) {
          const x = (-0.05 + (k / K) * 1.1) * W;
          if (k === a) ctx.moveTo(x, ys[p.l][k]);
          else ctx.lineTo(x, ys[p.l][k]);
        }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
    };

    const loop = (now: number) => {
      raf = 0;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      for (const p of pulses) {
        p.u += dt * p.v;
        if (p.u > 1.15) {
          p.u = -0.1;
          p.l = Math.floor(Math.random() * N);
          p.v = 0.05 + Math.random() * 0.07;
        }
      }
      ptr.a += ((ptr.on ? 1 : 0) - ptr.a) * 0.1;
      draw();
      if (visible) raf = requestAnimationFrame(loop);
    };
    const play = () => {
      if (!raf && visible && !reduce) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    size();
    draw();
    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) play();
    });
    io.observe(host);

    const onMove = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = cv.getBoundingClientRect();
      ptr.x = e.clientX - r.left;
      ptr.y = e.clientY - r.top;
      ptr.on = true;
      play();
    };
    const onLeave = () => {
      ptr.on = false;
    };
    stage.addEventListener("pointermove", onMove, { passive: true });
    stage.addEventListener("pointerleave", onLeave);
    play();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="sn-canvas" aria-hidden="true" />;
}

/* ------------------------------------------------------------------ */
/* Contour wave canvas (Services design)                               */
/* ------------------------------------------------------------------ */

const CONTOUR_STRANDS = 22;

export function ContourWaves() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const host = cv.parentElement;
    const ctx = cv.getContext("2d");
    if (!host || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let t = 0;
    let raf = 0;
    let visible = true;
    const ptr = { x: -9999, y: -9999, tx: -9999, ty: -9999 };

    const strands = Array.from({ length: CONTOUR_STRANDS }, (_, i) => ({
      offset: i * 0.32,
      amp: 24 + (i % 5) * 9,
      freq: 0.002 + (i % 4) * 0.00032,
      yBase: 0.05 + (i / CONTOUR_STRANDS) * 0.88,
      alpha: 0.09 + (i % 4) * 0.032,
      /* A few strands carry the orange neon instead of every line glowing. */
      neon: i % 5 === 1,
    }));

    const size = () => {
      const r = cv.getBoundingClientRect();
      const d = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      cv.width = W * d;
      cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (const s of strands) {
        const grad = ctx.createLinearGradient(0, 0, W, 0);
        grad.addColorStop(0, `rgba(212,207,255,${s.alpha})`);
        grad.addColorStop(0.542, `rgba(224,152,168,${s.alpha * 1.05})`);
        grad.addColorStop(0.74, `rgba(255,134,48,${Math.min(1, s.alpha + (s.neon ? 0.2 : 0.05))})`);
        grad.addColorStop(1, `rgba(255,72,28,${Math.min(1, s.alpha + 0.06)})`);
        ctx.beginPath();
        ctx.lineWidth = s.neon ? 1.45 : 1.1;
        ctx.strokeStyle = grad;
        /* Keep the neon restrained: only the accent strands cast a soft glow. */
        ctx.shadowBlur = s.neon ? 10 : 0;
        ctx.shadowColor = s.neon ? "rgba(255,126,46,.72)" : "transparent";
        const baseY = H * s.yBase;
        for (let x = -20; x <= W + 20; x += 18) {
          let y =
            baseY +
            Math.sin(x * s.freq + t + s.offset) * s.amp +
            Math.cos(x * s.freq * 0.55 - t * 0.7 + s.offset) * (s.amp * 0.48);
          const dx = x - ptr.x;
          const dy = y - ptr.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 240) {
            const pull = Math.pow(1 - dist / 240, 2);
            y += (dy >= 0 ? 1 : -1) * pull * 32;
          }
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    const loop = () => {
      raf = 0;
      t += 0.011;
      ptr.x += (ptr.tx - ptr.x) * 0.08;
      ptr.y += (ptr.ty - ptr.y) * 0.08;
      draw();
      if (visible) raf = requestAnimationFrame(loop);
    };
    const play = () => {
      if (!raf && visible) raf = requestAnimationFrame(loop);
    };

    size();
    draw();
    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(host);

    /* Reduced motion gets one static frame, no loop and no pointer tracking. */
    if (reduce) return () => ro.disconnect();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) play();
    });
    io.observe(host);

    const onMove = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = cv.getBoundingClientRect();
      ptr.tx = e.clientX - r.left;
      ptr.ty = e.clientY - r.top;
      play();
    };
    const onLeave = () => {
      ptr.tx = -9999;
      ptr.ty = -9999;
    };
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    play();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="sn-wave" aria-hidden="true" />;
}

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */

function Card({ card, index, span }: { card: ServiceCard; index: number; span: number }) {
  const ref = useRef<HTMLElement>(null);
  const { accent = "red", decor = "none" } = card;

  // Reveal once when scrolled into view
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("sn-in");
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    el.style.setProperty("--ry", `${((x / r.width - 0.5) * 6).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - y / r.height) * 5).toFixed(2)}deg`);
  };
  const onLeave = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  };

  return (
    <article
      ref={ref}
      data-accent={accent}
      className={`sn-card sn-span-${span}`}
      style={{ "--d": `${index * 0.1}s` } as CSSProperties}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {decor === "globe" && (
        <>
          <span className="sn-ping" aria-hidden="true" />
          <svg className="sn-globe" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
            <circle cx="50" cy="50" r="46" />
            <ellipse cx="50" cy="50" rx="24" ry="46" />
            <ellipse cx="50" cy="50" rx="42" ry="46" />
            <ellipse cx="50" cy="50" rx="46" ry="20" />
            <path d="M6 50h88M12 28h76M12 72h76" />
          </svg>
        </>
      )}
      {decor === "sweep" && <span className="sn-sweep" aria-hidden="true" />}
      {decor === "orb" && <span className="sn-orb" aria-hidden="true" />}
      {decor !== "globe" && <span className="sn-idx" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>}

      <div>
        <h3>{card.title}</h3>
        <p>{card.body}</p>
      </div>
      {card.items && (
        <ul>
          {card.items.map((it) => (
            <li key={it}>{it}</li>
          ))}
        </ul>
      )}
      <a href={card.cta.href}>
        {card.cta.label} <span aria-hidden="true">→</span>
      </a>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

export default function ServicesNeon({
  headingLines = DEFAULT_LINES,
  eyebrow,
  intro = DEFAULT_INTRO,
  cards = DEFAULT_CARDS,
  id,
  headingId,
  withWaves = true,
  withRibbon = false,
  withContour = false,
  className = "",
}: ServicesNeonProps) {
  const spans = SPAN_SETS[cards.length] ?? SPAN_SETS[4];
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`sn-section ${className}`}
      data-services
    >
      {withWaves && <NeonWaves />}
      {withContour && (
        <>
          <div className="sn-aurora" aria-hidden="true" />
          <div className="sn-seam" aria-hidden="true" />
          <ContourWaves />
        </>
      )}
      {withRibbon && (
        <div className="sn-ribbon" aria-hidden="true">
          <BackgroundPaths
            count={36}
            spread={0.9}
            angle={-6}
            speed={0.7}
            interactive={true}
            strength={1.8}
            fade={true}
            className="h-full w-full"
          >
            {null}
          </BackgroundPaths>
        </div>
      )}
      <div className="sn-inner">
        {eyebrow && <p className="sn-eyebrow">{eyebrow}</p>}
        <div className="sn-head">
          <h2 id={headingId}>
            {headingLines.map((line, i) => (
              <span key={i}>
                {line}
                {i === headingLines.length - 1 && <i className="sn-dot" aria-hidden="true" />}
                {i < headingLines.length - 1 && <br />}
              </span>
            ))}
          </h2>
          <p>{intro}</p>
        </div>
        <div className="sn-grid">
          {cards.map((c, i) => (
            <Card key={c.title} card={c} index={i} span={spans[i % spans.length]} />
          ))}
        </div>
      </div>
    </section>
  );
}

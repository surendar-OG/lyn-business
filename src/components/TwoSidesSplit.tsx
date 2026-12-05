import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import "./two-sides-split.css";

interface Cta {
  label: string;
  href: string;
  external?: boolean;
}

interface SideContent {
  eyebrow: string;
  /** One string per visual line of the headline. */
  lines: string[];
  body: string;
  primary: Cta;
  secondary: Cta;
}

interface TwoSidesSplitProps {
  employer?: SideContent;
  jobSeeker?: SideContent;
  badgeText?: string;
  employerLabel?: string;
  jobSeekerLabel?: string;
  className?: string;
}

const DEFAULT_EMPLOYER: SideContent = {
  eyebrow: "For employers",
  lines: ["You need", "the right", "person.", "Not a pile", "of résumés."],
  body: "Send one brief. We come back with a shortlist that fits the role, the team and the timeline — and the reasoning behind it.",
  primary: { label: "Start a hiring brief", href: "#" },
  secondary: { label: "See recruitment services", href: "#" },
};

const DEFAULT_JOB_SEEKER: SideContent = {
  eyebrow: "For job seekers",
  lines: ["You want", "work that", "fits.", "And someone", "who calls back."],
  body: "Send your résumé once. We match it to live roles and tell you where you stand, in plain language.",
  primary: { label: "Post your résumé", href: "#" },
  secondary: { label: "See current openings", href: "#" },
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

function magnetMove(e: PointerEvent<HTMLAnchorElement>) {
  if (document.documentElement.classList.contains("reduced")) return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${
    (e.clientY - r.top - r.height / 2) * 0.3
  }px)`;
}
function magnetLeave(e: PointerEvent<HTMLAnchorElement>) {
  e.currentTarget.style.transform = "";
}

function linkProps(cta: Cta) {
  return cta.external ? { target: "_blank", rel: "noopener noreferrer" } : {};
}

export default function TwoSidesSplit({
  employer = DEFAULT_EMPLOYER,
  jobSeeker = DEFAULT_JOB_SEEKER,
  badgeText = "TWO SIDES · ONE STANDARD · TWO SIDES · ONE STANDARD ·",
  employerLabel = "Employers",
  jobSeekerLabel = "Job seekers",
  className = "",
}: TwoSidesSplitProps) {
  const pinRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const jobRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pin = pinRef.current;
    const stage = stageRef.current;
    if (!pin || !stage) return;

    /* Static fallback: show the finished split, no scroll scene. */
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false) {
      stage.style.setProperty("--p", "1");
      stage.style.setProperty("--w", "1");
      stage.style.setProperty("--ev", "1");
      stage.style.setProperty("--rv", "1");
      return;
    }

    let raf = 0;

    const update = () => {
      raf = 0;
      const total = pin.offsetHeight - window.innerHeight;
      const p = clamp(-pin.getBoundingClientRect().top / Math.max(1, total));
      const w = easeOut(clamp((p - 0.12) / 0.55));
      const ev = easeOut(clamp((p - 0.02) / 0.22));
      const rv = clamp((p - 0.42) / 0.38);
      stage.style.setProperty("--p", p.toFixed(3));
      stage.style.setProperty("--w", w.toFixed(3)); // wipe
      stage.style.setProperty("--ev", ev.toFixed(3)); // employer reveal
      stage.style.setProperty("--rv", rv.toFixed(3)); // job-seeker reveal
      /* Keep the still-hidden panel out of the tab order and the a11y tree. */
      if (jobRef.current) jobRef.current.inert = rv < 0.3;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onPointer = (e: globalThis.PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      stage.style.setProperty("--mx", `${e.clientX}px`);
      stage.style.setProperty("--my", `${e.clientY}px`);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    stage.addEventListener("pointermove", onPointer);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      stage.removeEventListener("pointermove", onPointer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={pinRef} className={`ts-pin ${className}`}>
      <div ref={stageRef} className="ts-stage">
        {/* Side 1: employers */}
        <div className="ts-panel ts-emp">
          <span className="ts-ghost" aria-hidden="true">01</span>
          <span className="ts-orb" aria-hidden="true" />
          <div className="ts-copy ts-copy-emp">
            <div className="ts-mask ts-mask-eyebrow">
              <span className="ts-eyebrow" style={{ "--d": "0" } as CSSProperties}>
                {employer.eyebrow}
              </span>
            </div>
            <h3 className="ts-h2">
              {employer.lines.map((line, i) => (
                <span className="ts-l" key={i}>
                  <span style={{ "--d": (i * 0.1).toFixed(2) } as CSSProperties}>{line}</span>
                </span>
              ))}
            </h3>
            <div className="ts-mask ts-mask-body">
              <p className="ts-body" style={{ "--d": "0.42" } as CSSProperties}>
                {employer.body}
              </p>
            </div>
            <div className="ts-mask ts-mask-row">
              <div className="ts-row" style={{ "--d": "0.52" } as CSSProperties}>
                <a
                  className="ts-btn"
                  href={employer.primary.href}
                  {...linkProps(employer.primary)}
                  onPointerMove={magnetMove}
                  onPointerLeave={magnetLeave}
                >
                  {employer.primary.label} <span aria-hidden="true">→</span>
                </a>
                <a className="ts-lnk" href={employer.secondary.href} {...linkProps(employer.secondary)}>
                  {employer.secondary.label}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Side 2: job seekers (wipes in over side 1) */}
        <div ref={jobRef} className="ts-panel ts-job">
          <span className="ts-ghost" aria-hidden="true">02</span>
          <span className="ts-orb" aria-hidden="true" />
          <div className="ts-copy ts-copy-job">
            <div className="ts-mask ts-mask-eyebrow">
              <span className="ts-eyebrow" style={{ "--d": "0" } as CSSProperties}>
                {jobSeeker.eyebrow}
              </span>
            </div>
            <h3 className="ts-h2">
              {jobSeeker.lines.map((line, i) => (
                <span className="ts-l" key={i}>
                  <span style={{ "--d": (i * 0.1).toFixed(2) } as CSSProperties}>{line}</span>
                </span>
              ))}
            </h3>
            <div className="ts-mask ts-mask-body">
              <p className="ts-body" style={{ "--d": "0.42" } as CSSProperties}>
                {jobSeeker.body}
              </p>
            </div>
            <div className="ts-mask ts-mask-row">
              <div className="ts-row" style={{ "--d": "0.52" } as CSSProperties}>
                <a
                  className="ts-btn"
                  href={jobSeeker.primary.href}
                  {...linkProps(jobSeeker.primary)}
                  onPointerMove={magnetMove}
                  onPointerLeave={magnetLeave}
                >
                  {jobSeeker.primary.label} <span aria-hidden="true">→</span>
                </a>
                <a className="ts-lnk" href={jobSeeker.secondary.href} {...linkProps(jobSeeker.secondary)}>
                  {jobSeeker.secondary.label}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Rotating badge on the seam */}
        <div className="ts-badge" aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <defs>
              <path id="ts-circle" d="M50 50m-37 0a37 37 0 1 1 74 0a37 37 0 1 1-74 0" />
            </defs>
            <text fontSize="9.4" fontWeight="700" letterSpacing="2.2" fill="currentColor">
              <textPath href="#ts-circle">{badgeText}</textPath>
            </text>
          </svg>
          <b>↔</b>
        </div>

        {/* Progress bar */}
        <div className="ts-bar" aria-hidden="true">
          <span>{employerLabel}</span>
          <i />
          <span>{jobSeekerLabel}</span>
        </div>
      </div>
    </div>
  );
}

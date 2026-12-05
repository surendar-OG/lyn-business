import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/** Card colour variants (mapped to the --color-* tokens in global.css). */
export type StackVariant = "ink" | "lilac" | "verm" | "white";

export interface StackItem {
  number?: ReactNode; // big index number
  eyebrow?: ReactNode; // small label above title
  title?: ReactNode;
  body?: ReactNode;
  chips?: ReactNode[]; // outlined pills
  action?: ReactNode; // underlined link / button
  variant?: StackVariant;
}

const VARIANT: Record<StackVariant, string> = {
  ink: "bg-ink text-white",
  lilac: "bg-lilac text-ink",
  verm: "bg-verm-deep text-white",
  white: "bg-white text-ink",
};

const ORDER: StackVariant[] = ["ink", "lilac", "verm", "white"];

/**
 * Sticky stacked cards. Each card sticks under the previous one and the
 * previous card scales down (1 -> 0.93) while the next one scrolls over it.
 * No dependencies besides React.
 */
export default function StackedCards({
  items,
  className = "",
}: {
  items: StackItem[];
  className?: string;
}) {
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;

    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const start = vh * 0.92; // next card top reaches 92% of viewport
      const end = vh * 0.18; // ...until it reaches 18%
      refs.current.forEach((el, i) => {
        const next = refs.current[i + 1];
        if (!el || !next) return;
        const t = next.getBoundingClientRect().top;
        const p = Math.min(1, Math.max(0, (start - t) / (start - end)));
        el.style.transform = `scale(${1 - 0.07 * p})`;
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [items.length]);

  return (
    <div className={className}>
      {/*
        The variant classes are chosen at runtime, so Tailwind's file scanner
        cannot see them. Keep one static copy for scripts/scan-classes.mjs.
        This node never renders.
      */}
      {false && (
        <span
          className="bg-ink text-white bg-lilac text-ink bg-verm-deep bg-white"
          aria-hidden="true"
        />
      )}

      {items.map((item, i) => {
        const variant = item.variant ?? ORDER[i % ORDER.length];
        return (
          <article
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            style={{ "--i": i } as unknown as CSSProperties}
            className={`sticky mb-10 grid origin-top items-start will-change-transform top-[calc(5rem_+_var(--i)*0.8rem)] md:top-[calc(5.5rem_+_var(--i)*1.2rem)] grid-cols-1 gap-[clamp(1.25rem,3vw,3rem)] rounded-[32px] p-[clamp(1.5rem,3.5vw,3rem)] md:min-h-[22rem] md:grid-cols-[auto_minmax(0,1fr)] ${VARIANT[variant]}`}
          >
            <span className="font-display text-[clamp(3.4rem,8vw,7.5rem)] font-extrabold leading-[.8] tracking-[-.07em]">
              {item.number}
            </span>

            <div className="self-center">
              {item.eyebrow && (
                <span className="inline-block rounded-full bg-mint px-[.85rem] py-[.28rem] text-[.78rem] font-bold uppercase tracking-[.1em] text-ink">
                  {item.eyebrow}
                </span>
              )}
              <h3 className="mb-4 mt-3 font-display text-[clamp(1.5rem,3vw,2.7rem)] font-semibold leading-[1.05] tracking-[-.03em]">
                {item.title}
              </h3>
              <p className="m-0 max-w-[52ch]">{item.body}</p>
            </div>

            {(item.chips || item.action) && (
              <div className="flex flex-col items-start gap-5 self-start md:col-start-2">
                {item.chips && (
                  <ul className="m-0 flex list-none flex-wrap gap-[.45rem] p-0">
                    {item.chips.map((c, k) => (
                      <li
                        key={k}
                        className="rounded-full border-[1.5px] border-current px-[.9rem] py-[.3rem] text-[.92rem] font-bold"
                      >
                        {c}
                      </li>
                    ))}
                  </ul>
                )}
                {item.action && (
                  <span className="font-bold underline decoration-2 underline-offset-[5px]">
                    {item.action}
                  </span>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

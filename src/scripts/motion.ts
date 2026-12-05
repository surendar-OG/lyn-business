import Lenis from 'lenis';

type LenisInstance = InstanceType<typeof Lenis>;

let started = false;
let lenis: LenisInstance | null = null;

const reduceQuery = () => window.matchMedia('(prefers-reduced-motion: reduce)');

function setRevealStagger() {
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    const siblings = Array.from(el.parentElement?.children ?? []).filter((node) =>
      node.hasAttribute('data-reveal'),
    );
    el.style.setProperty('--i', String(Math.max(0, siblings.indexOf(el))));
  });
}

function initReveals() {
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (items.length === 0) return;
  setRevealStagger();

  const show = (el: Element) => el.classList.add('is-in');

  if (!('IntersectionObserver' in window)) {
    items.forEach(show);
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        show(entry.target);
        io.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
  );

  items.forEach((el) => io.observe(el));

  let frame = 0;
  const sweep = () => {
    items.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.98 && rect.bottom > 0) show(el);
    });
  };
  const scheduleSweep = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(sweep);
  };

  window.addEventListener('scroll', scheduleSweep, { passive: true });
  window.addEventListener('resize', scheduleSweep);
  window.addEventListener('load', sweep);
  sweep();
}


function initDetailLists() {
  document.querySelectorAll<HTMLElement>('[data-detail-list]').forEach((list) => {
    const items = Array.from(list.querySelectorAll<HTMLElement>('[data-detail-item]'));
    const counter = list.querySelector<HTMLElement>('[data-detail-counter]');
    if (items.length === 0) return;

    const total = String(items.length).padStart(2, '0');
    const setActive = (index: number) => {
      items.forEach((item, itemIndex) => {
        item.classList.toggle('is-active', itemIndex === index);
      });
      if (counter) {
        counter.textContent = `${String(index + 1).padStart(2, '0')} / ${total}`;
      }
    };

    setActive(0);

    let frame = 0;
    const update = () => {
      const line = window.innerHeight * 0.42;
      let active = 0;
      items.forEach((item, index) => {
        if (item.getBoundingClientRect().top <= line) active = index;
      });
      setActive(active);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
  });
}

function startLenis() {  lenis = new Lenis({
    lerp: 0.075,
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.35,
    anchors: { offset: -80 },
  });
  (window as Window & { __lenis?: LenisInstance }).__lenis = lenis;
  document.documentElement.classList.add('lenis', 'lenis-smooth');

  return lenis;
}

function nativeRafLoop(instance: LenisInstance) {
  const raf = (time: number) => {
    instance.raf(time);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
}

async function initScenes(instance: LenisInstance) {
  let gsapModule;
  try {
    gsapModule = await import('gsap');
    const { ScrollTrigger } = await import('gsap/ScrollTrigger');
    const gsap = gsapModule.gsap;
    gsap.registerPlugin(ScrollTrigger);

    instance.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => instance.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    const mm = gsap.matchMedia();

    /* ---- hero drift, M4: full travel on desktop, half below 900 ---- */
    mm.add('(min-width: 900px)', () => {
      heroDrift(gsap, 1);
    });
    mm.add('(max-width: 899px)', () => {
      heroDrift(gsap, 0.5);
    });

    /* ---- scrubbed word statement, M6 ---- */
    document.querySelectorAll<HTMLElement>('[data-scrub-words]').forEach((statement) => {
      const words = statement.querySelectorAll<HTMLElement>('.word');
      if (words.length === 0) return;
      gsap.fromTo(
        words,
        { color: '#7e7f7a' },
        {
          color: '#0d0f1a',
          stagger: 0.12,
          ease: 'none',
          scrollTrigger: {
            trigger: statement,
            start: 'top 85%',
            end: 'bottom 55%',
            scrub: 0.5,
          },
        },
      );
    });

    /* ---- stacked sticky cards, M11 ---- */
    document.querySelectorAll<HTMLElement>('.stack').forEach((stack) => {
      const steps = Array.from(stack.querySelectorAll<HTMLElement>('[data-step]'));
      steps.forEach((step, index) => {
        const next = steps[index + 1];
        if (!next) return;
        gsap.to(step, {
          scale: 0.93,
          ease: 'none',
          scrollTrigger: {
            trigger: next,
            start: 'top bottom',
            end: 'top top',
            scrub: true,
          },
        });
      });
    });

    /* ---- services wire draw, M13 shortened (no pin, keyboard-safe) ---- */
    const wire = document.querySelector<SVGPathElement>('[data-services-wire]');
    if (wire) {
      gsap.fromTo(
        wire,
        { strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: '[data-services]',
            start: 'top 75%',
            end: 'bottom 65%',
            scrub: 0.6,
          },
        },
      );
    }

    /* ---- footer wordmark scrub and velocity skew, M17 ---- */
    const footerTrack = document.querySelector<HTMLElement>('[data-footer-marquee]');
    if (footerTrack) {
      gsap.fromTo(
        footerTrack,
        { xPercent: 0 },
        {
          xPercent: -50,
          ease: 'none',
          scrollTrigger: {
            trigger: '.site-footer',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.5,
          },
        },
      );

      const skewTo = gsap.quickTo(footerTrack, 'skewX', {
        duration: 0.35,
        ease: 'power2.out',
      });
      instance.on('scroll', ({ velocity }: { velocity: number }) => {
        const skew = gsap.utils.clamp(-9, 9, velocity * 0.35);
        skewTo(skew);
      });
    }

    document.fonts.ready.then(() => ScrollTrigger.refresh());
  } catch (error) {
    document.documentElement.classList.add('no-motion');
    console.warn('Motion scenes unavailable, showing static layout.', error);
  }
}

function heroDrift(gsap: typeof import('gsap')['gsap'], multiplier: number) {
  const lineA = document.querySelector<HTMLElement>('[data-hero-line="0"]');
  const lineB = document.querySelector<HTMLElement>('[data-hero-line="1"]');
  const ring = document.querySelector<HTMLElement>('[data-ring]');
  if (!lineA || !lineB) return;

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: '[data-hero]',
      start: 'top top',
      end: 'bottom top',
      scrub: 0.6,
    },
  });
  tl.to(lineA, { xPercent: -14 * multiplier, yPercent: -6 * multiplier, ease: 'none' }, 0);
  tl.to(lineB, { xPercent: 14 * multiplier, yPercent: 6 * multiplier, ease: 'none' }, 0);
  if (ring) {
    tl.to(ring, { rotation: 260, scale: 1.25, ease: 'none' }, 0);
  }
}

function initSectionVisibility() {
  if (!('IntersectionObserver' in window)) return;
  const sections = Array.from(document.querySelectorAll('section'));
  if (sections.length === 0) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
      });
    },
    { rootMargin: '240px 0px' },
  );

  sections.forEach((section) => {
    section.classList.add('is-offscreen');
    io.observe(section);
  });
}

export async function init() {
  if (started) return;
  started = true;

  initSectionVisibility();
  initReveals();
  initDetailLists();

  if (reduceQuery().matches) {
    document.documentElement.classList.add('reduced');
    return;
  }

  const instance = startLenis();

  /* About carries the M6 statement scrub but no home scenes; every scene
     inside initScenes is guarded by its own element, so running it there is
     safe and cheaper than a second GSAP entry point. */
  if (document.querySelector('[data-home], [data-scrub-words]')) {
    await initScenes(instance);
  } else {
    nativeRafLoop(instance);
  }
}

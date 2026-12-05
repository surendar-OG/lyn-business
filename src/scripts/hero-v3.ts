/* LYN Business hero v3 — interaction layer.
   Port of the attached design's demo script, scoped to [data-hero-v3] so the
   rest of the site is untouched. The demo nav, load curtain and purple next
   section are intentionally omitted; the fixed site header stays. */

type Candidate = {
  n: string;
  r: string;
  m: number;
  a: string;
  bg: string;
  sk: string;
  hr: string;
  out: string;
  st: 'long' | 'short' | 'bun' | 'curly';
  sk2: string[];
  l: string;
  e: string;
};

const CANDIDATES: Candidate[] = [
  {
    n: 'Priya S.',
    r: 'Operations Manager',
    m: 92,
    a: 'Available in 30 days',
    bg: '#c9744f',
    sk: '#f2c9a4',
    hr: '#2a1c14',
    out: '#1b1713',
    st: 'long',
    sk2: ['Planning', 'MIS', 'Vendor mgmt'],
    l: 'Chennai',
    e: '6 yrs',
  },
  {
    n: 'Ravi K.',
    r: 'Sales Lead',
    m: 88,
    a: 'Available now',
    bg: '#2f5b46',
    sk: '#c98e64',
    hr: '#1b1713',
    out: '#f3e7cf',
    st: 'short',
    sk2: ['Key accounts', 'B2B', 'Negotiation'],
    l: 'Coimbatore',
    e: '8 yrs',
  },
  {
    n: 'Anita M.',
    r: 'HR Executive',
    m: 95,
    a: 'Available in 15 days',
    bg: '#e3a233',
    sk: '#e7b48c',
    hr: '#3a2418',
    out: '#e8452c',
    st: 'bun',
    sk2: ['Sourcing', 'Onboarding', 'Payroll'],
    l: 'Chennai',
    e: '4 yrs',
  },
  {
    n: 'Suresh J.',
    r: 'Accounts Officer',
    m: 90,
    a: 'Available in 30 days',
    bg: '#2a2520',
    sk: '#8d5a3b',
    hr: '#1b1713',
    out: '#c9744f',
    st: 'curly',
    sk2: ['Tally', 'GST', 'Audit support'],
    l: 'Chennai',
    e: '5 yrs',
  },
];

function avatar(candidate: Candidate): string {
  const back =
    candidate.st === 'long'
      ? `<path d="M62 86c-6-40 16-58 38-58s44 18 38 58c3 24 1 44-8 56H70c-9-12-11-32-8-56z" fill="${candidate.hr}"/>`
      : '';
  const front = `<path d="M66 84c-2-30 14-48 34-48s36 18 34 48c-8-14-18-22-34-22s-26 8-34 22z" fill="${candidate.hr}"/>`;
  const extra =
    candidate.st === 'bun'
      ? `<circle cx="100" cy="38" r="15" fill="${candidate.hr}"/>`
      : candidate.st === 'curly'
        ? `<circle cx="70" cy="62" r="13" fill="${candidate.hr}"/><circle cx="130" cy="62" r="13" fill="${candidate.hr}"/><circle cx="100" cy="44" r="15" fill="${candidate.hr}"/>`
        : '';

  return `<svg viewBox="0 0 200 200" aria-hidden="true">${back}<path d="M10 200C10 156 52 136 100 136s90 20 90 64z" fill="${candidate.out}"/><rect x="88" y="108" width="24" height="34" fill="${candidate.sk}"/><path d="M82 136l18 22 18-22z" fill="${candidate.sk}"/><circle cx="100" cy="84" r="34" fill="${candidate.sk}"/>${extra}${front}<circle cx="88" cy="86" r="2.7" fill="#1b1713"/><circle cx="112" cy="86" r="2.7" fill="#1b1713"/><circle cx="81" cy="96" r="5" fill="rgba(232,69,44,.28)"/><circle cx="119" cy="96" r="5" fill="rgba(232,69,44,.28)"/><path d="M91 98q9 8 18 0" stroke="#1b1713" stroke-width="2.7" fill="none" stroke-linecap="round"/></svg>`;
}

export function initHeroV3() {
  const root = document.querySelector<HTMLElement>('[data-hero-v3]');
  if (!root) return;

  const hero = root.querySelector<HTMLElement>('[data-hv-hero]');
  const fx = root.querySelector<HTMLElement>('[data-hv-fx]');
  const deck = root.querySelector<HTMLElement>('[data-hv-deck]');
  const view = root.querySelector<HTMLElement>('[data-hv-view]');
  const hint = root.querySelector<HTMLElement>('[data-hv-hint]');
  const sticker = root.querySelector<HTMLElement>('[data-hv-stk]');
  const cur = root.querySelector<HTMLElement>('[data-hv-cur]');
  const yes = root.querySelector<HTMLButtonElement>('[data-hv-yes]');
  const no = root.querySelector<HTMLButtonElement>('[data-hv-no]');
  if (!hero || !fx || !deck || !view || !hint) return;

  const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dotMouse = { x: -999, y: -999 };

  window.setTimeout(() => root.classList.add('hv-go'), rm ? 0 : 900);

  /* ---------- rotating verb ---------- */
  const words = Array.from(root.querySelectorAll<HTMLElement>('.hv-w'));
  words.forEach((word) => {
    const text = word.textContent ?? '';
    word.textContent = '';
    Array.from(text).forEach((char, index) => {
      const span = document.createElement('span');
      span.className = 'hv-l';
      span.style.setProperty('--k', String(index));
      span.textContent = char;
      word.appendChild(span);
    });
  });

  let wordIndex = 0;
  const nextWord = () => {
    const current = words[wordIndex];
    const next = words[(wordIndex + 1) % words.length];
    if (!current || !next) return;
    current.classList.remove('hv-on');
    current.classList.add('hv-off');
    next.classList.add('hv-on');

    window.setTimeout(() => {
      current.classList.add('hv-rs');
      current.classList.remove('hv-off');
      void current.offsetWidth;
      current.classList.remove('hv-rs');
    }, 1000);

    wordIndex = (wordIndex + 1) % words.length;
  };

  if (!rm && words.length > 1) {
    window.setInterval(nextWord, 3200);
  }

  /* ---------- kinetic headline: letters lift + warm near the cursor ---------- */
  const heated: HTMLElement[] = [];
  const split = (node: HTMLElement) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.nodeValue ?? '';
        const fragment = document.createDocumentFragment();
        Array.from(text).forEach((char) => {
          if (char === ' ') {
            fragment.appendChild(document.createTextNode(' '));
          } else {
            const span = document.createElement('span');
            span.className = 'hv-hl';
            span.textContent = char;
            fragment.appendChild(span);
            heated.push(span);
          }
        });
        child.parentNode?.replaceChild(fragment, child);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const element = child as HTMLElement;
        if (element.tagName.toLowerCase() !== 'svg') split(element);
      }
    });
  };

  const lines = Array.from(root.querySelectorAll<HTMLElement>('.hv-ln'));
  lines.slice(1).forEach(split);

  const pointer = { x: -999, y: -999 };
  let heatFrame = 0;
  const heat = () => {
    heatFrame = 0;
    heated.forEach((span) => {
      const rect = span.getBoundingClientRect();
      const glow = Math.max(
        0,
        1 - Math.hypot(pointer.x - (rect.left + rect.width / 2), pointer.y - (rect.top + rect.height / 2)) / 150,
      );
      span.style.setProperty('--g', glow.toFixed(2));
    });
  };
  const queueHeat = () => {
    if (!heatFrame) heatFrame = requestAnimationFrame(heat);
  };

  /* ---------- scramble ---------- */
  const scramble = (element: HTMLElement, text: string) => {
    const set = 'ABCDEFGHJKLMNPRSTUVWXYZ#%&';
    const started = performance.now();
    const frame = (now: number) => {
      const progress = Math.min(1, (now - started) / 650);
      let output = '';
      for (let i = 0; i < text.length; i += 1) {
        output += i < text.length * progress || text[i] === ' ' ? text[i] : set[(Math.random() * set.length) | 0];
      }
      element.textContent = output;
      if (progress < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  /* ---------- confetti ---------- */
  const burst = (x: number, y: number, count: number) => {
    if (rm) return;
    const colors = ['#e8452c', '#2f5b46', '#e3a233', '#1b1713', '#c9744f'];
    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement('i');
      const width = 5 + Math.random() * 6;
      const angle = Math.random() * 6.3;
      const distance = 80 + Math.random() * 140;
      particle.className = 'hv-cf';
      particle.style.cssText = `left:${x}px;top:${y}px;width:${width}px;height:${width * 1.8}px;background:${colors[i % 5]}`;
      fx.appendChild(particle);

      const animation = particle.animate(
        [
          { transform: 'translate(0,0) rotate(0)', opacity: 1 },
          {
            transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance + 70}px) rotate(${Math.random() * 720 - 360}deg)`,
            opacity: 0,
          },
        ],
        { duration: 900 + Math.random() * 600, easing: 'cubic-bezier(.1,.7,.3,1)' },
      );
      animation.onfinish = () => particle.remove();
    }
  };

  /* ---------- talent deck ---------- */
  const cards: HTMLElement[] = [];
  const order: number[] = [];

  CANDIDATES.forEach((candidate, index) => {
    const element = document.createElement('article');
    element.className = 'hv-tc';
    element.style.setProperty('--bgc', candidate.bg);
    element.innerHTML = `<div class="hv-tc-top"><span class="hv-pill"><i></i>${candidate.a}</span><span class="hv-ring"><svg viewBox="0 0 36 36" aria-hidden="true"><circle class="hv-ring-bg" cx="18" cy="18" r="15.9155"/><circle class="hv-ring-fg" cx="18" cy="18" r="15.9155" style="stroke-dasharray:${candidate.m} 100"/></svg><b>${candidate.m}</b></span><span class="hv-av">${avatar(candidate)}</span></div><div class="hv-tc-bot"><p class="hv-tc-name">${candidate.n}</p><p>${candidate.r}</p><div class="hv-chips">${candidate.sk2
      .map((skill, skillIndex) => `<span style="--k:${skillIndex}">${skill}</span>`)
      .join('')}</div></div><div class="hv-m2"><span>${candidate.l}</span><span>${candidate.e}</span></div><div class="hv-stm hv-yes">Shortlist</div><div class="hv-stm hv-no">Pass</div>`;
    deck.appendChild(element);
    cards.push(element);
    order.push(index);
    element.style.setProperty('--dd', `${1.2 + index * 0.12}s`);
    element.classList.add('hv-drop');
    element.addEventListener('animationend', (event) => {
      if (event.target === element) element.classList.remove('hv-drop');
    });
  });

  const layout = () => {
    order.forEach((cardIndex, stackIndex) => {
      cards[cardIndex].style.setProperty('--i', String(stackIndex));
      cards[cardIndex].classList.toggle('hv-front', stackIndex === 0);
    });
  };
  layout();

  const unhover = (element: HTMLElement) => {
    element.classList.remove('hv-hov');
    element.style.setProperty('--tx', '0');
    element.style.setProperty('--ty', '0');
  };

  let busy = false;
  let timer = 0;
  let startX = 0;
  let dragging: HTMLElement | null = null;

  const decide = (direction: number, celebrate = true) => {
    if (busy) return;
    busy = true;
    const front = cards[order[0]];
    if (!front) {
      busy = false;
      return;
    }
    unhover(front);
    front.classList.remove('hv-drag');
    front.classList.add('hv-fly');
    front.style.setProperty('--dx', String(direction * 520));
    front.style.setProperty('--sg', String(direction));

    /* Confetti is a reward for a deliberate swipe or button press. The
       ambient auto-advance skips it: 22 element inserts every few seconds
       were pure main-thread cost with nobody watching the celebration. */
    if (celebrate && direction > 0) {
      const rect = deck.getBoundingClientRect();
      burst(rect.left + rect.width / 2, rect.top + rect.height * 0.45, 22);
    }
    hint.style.opacity = '0';

    window.setTimeout(() => {
      order.push(order.shift() as number);
      front.style.transition = 'none';
      front.classList.remove('hv-fly');
      front.style.setProperty('--dx', '0');
      front.style.setProperty('--sg', '0');
      layout();
      void front.offsetWidth;
      front.style.transition = '';
      busy = false;
      const next = cards[order[0]];
      if (next) scramble(view, CANDIDATES[order[0]].r);
      arm();
    }, 520);
  };

  const arm = () => {
    window.clearTimeout(timer);
    if (rm) return;
    timer = window.setTimeout(() => {
      /* No point shuffling cards nobody can see. Re-arm so the deck resumes
         as soon as the hero is back in view. */
      if (root.classList.contains('is-offscreen') || document.hidden) {
        arm();
        return;
      }
      if (busy || dragging) {
        arm();
        return;
      }
      const direction = Math.random() < 0.78 ? 1 : -1;
      const front = cards[order[0]];
      if (!front) return;
      front.style.setProperty('--dx', String(direction * 150));
      front.style.setProperty('--sg', String(direction));
      window.setTimeout(() => decide(direction, false), 520);
    }, 4200);
  };

  deck.addEventListener('pointerdown', (event) => {
    if (busy) return;
    const front = cards[order[0]];
    if (!front || !front.contains(event.target as Node)) return;
    unhover(front);
    dragging = front;
    startX = event.clientX;
    front.classList.add('hv-drag');
    deck.setPointerCapture(event.pointerId);
    window.clearTimeout(timer);
  });

  deck.addEventListener('pointermove', (event) => {
    if (dragging) {
      const dx = event.clientX - startX;
      dragging.style.setProperty('--dx', String(dx));
      dragging.style.setProperty('--sg', String(Math.max(-1, Math.min(1, dx / 110))));
      return;
    }
    if (busy || event.pointerType !== 'mouse') return;

    const front = cards[order[0]];
    if (!front) return;
    const rect = front.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    front.style.setProperty('--tx', ((x - 0.5) * 2).toFixed(3));
    front.style.setProperty('--ty', ((y - 0.5) * 2).toFixed(3));
    front.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
    front.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
    front.classList.add('hv-hov');
    window.clearTimeout(timer);
  });

  deck.addEventListener('pointerleave', () => {
    if (dragging) return;
    const front = cards[order[0]];
    if (front) unhover(front);
    arm();
  });

  const endDrag = () => {
    if (!dragging) return;
    const front = dragging;
    const dx = parseFloat(front.style.getPropertyValue('--dx')) || 0;
    dragging = null;
    front.classList.remove('hv-drag');

    if (Math.abs(dx) > 100) {
      decide(dx > 0 ? 1 : -1);
    } else {
      front.style.setProperty('--dx', '0');
      front.style.setProperty('--sg', '0');
      arm();
    }
  };

  deck.addEventListener('pointerup', endDrag);
  deck.addEventListener('pointercancel', endDrag);

  yes?.addEventListener('click', () => {
    window.clearTimeout(timer);
    const front = cards[order[0]];
    if (!front) return;
    front.style.setProperty('--dx', '150');
    front.style.setProperty('--sg', '1');
    window.setTimeout(() => decide(1), 300);
  });

  no?.addEventListener('click', () => {
    window.clearTimeout(timer);
    const front = cards[order[0]];
    if (!front) return;
    front.style.setProperty('--dx', '-150');
    front.style.setProperty('--sg', '-1');
    window.setTimeout(() => decide(-1), 300);
  });

  window.setTimeout(arm, 2800);

  /* ---------- starburst sticker ---------- */
  if (sticker) {
    const points: string[] = [];
    const spikes = 18;
    for (let i = 0; i < spikes * 2; i += 1) {
      const radius = i % 2 ? 41 : 50;
      const angle = (i / (spikes * 2)) * 6.2832;
      points.push(`${(50 + Math.cos(angle) * radius).toFixed(1)}% ${(50 + Math.sin(angle) * radius).toFixed(1)}%`);
    }
    sticker.style.setProperty('--star', `polygon(${points.join(',')})`);
  }

  /* ---------- buttons: liquid fill from the cursor, magnetic pull, confetti ---------- */
  root.querySelectorAll<HTMLElement>('[data-hv-magnet]').forEach((button) => {
    const setOrigin = (event: PointerEvent) => {
      const rect = button.getBoundingClientRect();
      button.style.setProperty('--bx', `${event.clientX - rect.left}px`);
      button.style.setProperty('--by', `${event.clientY - rect.top}px`);
      return rect;
    };

    button.addEventListener('pointerenter', setOrigin);
    button.addEventListener('pointermove', (event) => {
      const rect = setOrigin(event);
      button.style.transform = `translate(${(event.clientX - rect.left - rect.width / 2) * 0.16}px,${(event.clientY - rect.top - rect.height / 2) * 0.28}px)`;
    });
    button.addEventListener('pointerleave', () => {
      button.style.transform = '';
    });

    if (button.hasAttribute('data-hv-burst')) {
      button.addEventListener('click', (event) => burst(event.clientX, event.clientY, 26));
    }
  });

  /* ---------- crossed-ribbon footer: speed + direction follow scroll ---------- */
  const ribbonA = ['Recruitment', 'Training', 'Placement', 'Digital growth'];
  const ribbonB = [
    'Permanent staffing',
    'Temporary staffing',
    'Walk-in interviews',
    'Campus recruitment',
    'Executive search',
    'RPO',
    'APAC hiring',
    'IT &amp; HR training',
    'SEO &amp; social',
  ];
  const tracks = Array.from(root.querySelectorAll<HTMLElement>('[data-hv-dir]'));

  if (tracks.length === 2) {
    [ribbonB, ribbonA].forEach((items, trackIndex) => {
      let markup = '';
      for (let repeat = 0; repeat < 3; repeat += 1) {
        items.forEach((item) => {
          markup += `<span>${item}</span><i>✦</i>`;
        });
      }
      tracks[trackIndex].innerHTML = markup + markup;
    });

    const hovering = [false, false];
    root.querySelectorAll<HTMLElement>('.hv-rib').forEach((ribbon, index) => {
      ribbon.addEventListener('pointerenter', () => {
        hovering[index] = true;
      });
      ribbon.addEventListener('pointerleave', () => {
        hovering[index] = false;
      });
    });

    const positions = [0, 0];
    const factors = [1, 1];
    const halves = [1, 1];
    let velocity = 0;
    let lastScroll = window.scrollY;

    /* Measure once, not once per frame: reading scrollWidth after writing a
       transform forces a synchronous layout on every tick. */
    const measureTracks = () => {
      tracks.forEach((track, index) => {
        halves[index] = Math.max(1, track.scrollWidth / 2);
      });
    };
    measureTracks();
    document.fonts?.ready.then(measureTracks);
    window.addEventListener('resize', measureTracks, { passive: true });

    /* The ribbon is ambient, not interactive on a touch screen. Run it at
       30fps there and scale each step by elapsed time so the speed is
       unchanged; a 60fps transform write per track is the single largest
       remaining main-thread cost on mobile. */
    const frameInterval = window.matchMedia('(pointer: fine)').matches ? 0 : 32;
    let lastFrame = 0;

    const tick = (now: number) => {
      requestAnimationFrame(tick);
      /* The section observer in motion.ts pauses every decorative loop once
         the hero leaves the viewport; mirror that here so the rAF stops
         writing transforms while the ribbon is offscreen. */
      if (root.classList.contains('is-offscreen') || document.hidden) {
        lastFrame = now;
        return;
      }
      if (frameInterval && now - lastFrame < frameInterval) return;

      const step = lastFrame ? Math.min(3, (now - lastFrame) / 16.667) : 1;
      lastFrame = now;

      const delta = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      velocity += (delta - velocity) * 0.1;

      tracks.forEach((track, index) => {
        const direction = Number(track.dataset.hvDir ?? 1);
        const half = halves[index];
        factors[index] += ((hovering[index] ? 0.15 : 1) - factors[index]) * 0.08;
        positions[index] += direction * (0.7 * factors[index] + velocity * 0.4) * step;
        while (positions[index] > 0) positions[index] -= half;
        while (positions[index] < -half) positions[index] += half;
        track.style.transform = `translateX(${positions[index]}px) skewX(${Math.max(-14, Math.min(14, -velocity * 0.5)).toFixed(2)}deg)`;
      });
    };

    if (!rm) requestAnimationFrame(tick);
  }

  /* ---------- reactive dot-grid background ---------- */
  const canvas = root.querySelector<HTMLCanvasElement>('[data-hv-dots]');
  const context = canvas?.getContext('2d');
  if (canvas && context) {
    let width = 0;
    let height = 0;
    let dpr = 1;
    const gap = 30;
    let visible = true;
    let frameId = 0;
    let lastDraw = 0;
    /* A coarse pointer has no cursor to react to, so the travelling wave is
       the only reason to repaint. Run it slower there: 12fps is enough for a
       six-second ambient wave and cuts full-screen raster work by ~60%. */
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const frameInterval = finePointer ? 32 : 80;
    /* A phone at DPR 2.6 does not need a 2x backing store for 1px dots.
       Capping at 1.5 cuts the full-screen canvas raster by ~44% with no
       visible difference at this dot size. */
    const maxDpr = finePointer ? 2 : 1.5;

    /* The grid itself never changes. Paint it once into an offscreen canvas
       and blit it each frame; only the handful of dots under the cursor or
       the travelling wave are redrawn as paths. */
    const base = document.createElement('canvas');
    const baseContext = base.getContext('2d');
    const dotsX: number[] = [];
    const dotsY: number[] = [];
    const dotsFromCentre: number[] = [];

    const size = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      dotsX.length = 0;
      dotsY.length = 0;
      dotsFromCentre.length = 0;
      const centerX = width * 0.5;
      const centerY = height * 0.5;
      for (let y = gap / 2; y < height; y += gap) {
        for (let x = gap / 2; x < width; x += gap) {
          dotsX.push(x);
          dotsY.push(y);
          dotsFromCentre.push(Math.hypot(x - centerX, y - centerY));
        }
      }

      if (!baseContext) return;
      base.width = Math.round(width * dpr);
      base.height = Math.round(height * dpr);
      baseContext.setTransform(dpr, 0, 0, dpr, 0, 0);
      baseContext.clearRect(0, 0, width, height);
      baseContext.beginPath();
      for (let i = 0; i < dotsX.length; i += 1) {
        baseContext.moveTo(dotsX[i] + 1.1, dotsY[i]);
        baseContext.arc(dotsX[i], dotsY[i], 1.1, 0, 6.3);
      }
      baseContext.fillStyle = 'rgba(27,23,19,.17)';
      baseContext.fill();
    };

    const drawDots = (time: number) => {
      context.clearRect(0, 0, width, height);
      context.drawImage(base, 0, 0, width, height);

      const maxRadius = Math.max(width, height) * 1.1;
      const ring = (time * 0.22) % (maxRadius * 1.4);
      const pointerOn = dotMouse.x > -900;
      let fill = '';

      for (let i = 0; i < dotsX.length; i += 1) {
        const x = dotsX[i];
        const y = dotsY[i];
        let near = 0;
        let dx = 0;
        let dy = 0;
        let distance = 0;
        if (pointerOn) {
          dx = x - dotMouse.x;
          dy = y - dotMouse.y;
          const squared = dx * dx + dy * dy;
          if (squared < 22500) {
            distance = Math.sqrt(squared);
            near = 1 - distance / 150;
          }
        }

        let wave = 0;
        if (!rm) {
          const offset = dotsFromCentre[i] - ring;
          /* Outside this band the gaussian is effectively zero; skipping it
             keeps exp() off the hot path for most of the grid. */
          if (offset > -170 && offset < 170) {
            wave = Math.exp(-Math.pow(offset / 55, 2)) * 0.7;
          }
        }

        const mix = Math.max(near, wave);
        if (mix <= 0.02) continue;

        const px = x + (distance > 1 ? (dx / distance) * near * 10 : 0);
        const py = y + (distance > 1 ? (dy / distance) * near * 10 : 0);
        const dot = 1.1 + near * 2.8 + wave * 1.8;
        const next = `rgba(232,69,44,${(0.25 + mix * 0.7).toFixed(2)})`;
        if (next !== fill) {
          fill = next;
          context.fillStyle = fill;
        }
        context.beginPath();
        context.arc(px, py, dot, 0, 6.3);
        context.fill();
      }
    };

    const loop = (time: number) => {
      frameId = 0;
      /* Ambient texture: 30fps is indistinguishable from 60 and halves the
         paint cost of a full-screen canvas. */
      if (time - lastDraw > frameInterval) {
        lastDraw = time;
        drawDots(time);
      }
      if (visible && !rm) frameId = requestAnimationFrame(loop);
    };

    size();
    drawDots(0);
    new ResizeObserver(() => {
      size();
      drawDots(0);
    }).observe(canvas);
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !frameId && !rm) frameId = requestAnimationFrame(loop);
    }).observe(hero);
    if (!rm) frameId = requestAnimationFrame(loop);
  }

  /* ---------- pointer + scroll plumbing ---------- */
  hero.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const rect = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', String(((event.clientX - rect.left) / rect.width - 0.5) * 2));
    hero.style.setProperty('--my', String(((event.clientY - rect.top) / rect.height - 0.5) * 2));
    if (canvas) {
      dotMouse.x = event.clientX - rect.left;
      dotMouse.y = event.clientY - rect.top;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    queueHeat();
  });

  hero.addEventListener('pointerleave', () => {
    hero.style.setProperty('--mx', '0');
    hero.style.setProperty('--my', '0');
    dotMouse.x = -999;
    dotMouse.y = -999;
    pointer.x = -999;
    pointer.y = -999;
    queueHeat();
  });

  let scrollFrame = 0;
  window.addEventListener(
    'scroll',
    () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        hero.style.setProperty('--sy', String(Math.min(window.scrollY, window.innerHeight)));
      });
    },
    { passive: true },
  );

  /* ---------- cursor ring (only while the pointer is over the hero) ---------- */
  if (cur && window.matchMedia('(pointer:fine)').matches && !rm) {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    window.addEventListener('pointermove', (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      const element = event.target instanceof Element ? event.target : null;
      const inside = !!element?.closest('[data-hero-v3]');

      if (!inside) {
        cur.classList.remove('hv-on', 'hv-h', 'hv-d');
        return;
      }

      cur.classList.add('hv-on');
      const inDeck = !!element?.closest('[data-hv-deck]');
      cur.classList.toggle('hv-d', inDeck);
      cur.classList.toggle('hv-h', !inDeck && !!element?.closest('a,button,[data-hv-rib]'));
      cur.textContent = inDeck ? 'drag' : '';
    });

    let lastX = Number.NaN;
    let lastY = Number.NaN;
    const follow = () => {
      currentX += (targetX - currentX) * 0.2;
      currentY += (targetY - currentY) * 0.2;
      /* Skip the DOM write when the ring has settled: a transform write
         invalidates style and layer state even when nothing changed. */
      if (Math.abs(currentX - lastX) > 0.05 || Math.abs(currentY - lastY) > 0.05) {
        cur.style.transform = `translate(${currentX}px,${currentY}px)`;
        lastX = currentX;
        lastY = currentY;
      }
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
  }
}

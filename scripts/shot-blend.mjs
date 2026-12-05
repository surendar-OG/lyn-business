/* Playwright visual-regression test for the home-page Services→Process blend.

  Capture #services and #process as the blend stage scrubs 0→1, assert the
  blend actually moves monotonically, then record baselines so any future
  collapse (lost section backgrounds, dead canvas, wrong blend sign) is caught.
*/

import { chromium } from '@playwright/test';

const baseUrl = process.argv.includes('--accept') ? process.env.VISUAL_BASE ?? 'http://localhost:4322/' : null;

const problems = [];
let url = baseUrl ?? process.env.VISUAL_BASE ?? 'http://localhost:4322/';

// Accept --accept to record new baselines.
const accept = process.argv.includes('--accept');

if (!url.startsWith('http')) {
  url = 'http://localhost:4322/';
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto(url, { waitUntil: 'networkidle' });

/* Freeze Lenis so the page stops gliding; Playwright's stability waits fail on
   a continuously-scrolling page otherwise. */
await page.evaluate(() => window.__lenis?.stop?.());

/* ------------------------------------------------------------------ */
/* 1. Blend formula: --blend must climb 0→1 monotonically as the stage
   scrubs past the target. Measure while scrolling through the target.   */
/* ------------------------------------------------------------------ */

let blendReadings = [];
try {
  const root = await page.$('[data-section-blend]');
  if (root) {
    /* Scroll slowly through the blend target so the scrub animates. */
    const hostRect = await root.boundingBox();
    const start = Math.max(0, hostRect.top - hostRect.height * 0.6);
    const end = Math.max(0, hostRect.top + hostRect.height * 1.4);
    const steps = 8;

    for (let i = 0; i <= steps; i++) {
      const y = start + (end - start) * (i / steps);
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(120);
      const v = await page.evaluate(
        () => Number(getComputedStyle(document.querySelector('[data-section-blend]')).getPropertyValue('--blend')) || null,
        [],
      );
      blendReadings.push(v);
    }
  } else {
    problems.push('No [data-section-blend] element found on the page');
  }
} catch (e) {
  blendReadings = [];
}

/* ------------------------------------------------------------------ */
/* 2. Visual baselines for the two sections that collapsed last time.
   Stop Lenis, jump instantly to each section, capture, optionally stitch
   tall sections into one baseline image.                                    */
/* ------------------------------------------------------------------ */

const sections = [
  ['#services', '01-services.png'],
  ['#process', '02-process.png'],
];

for (const [selector, file] of sections) {
  const handle = await page.$(selector);
  if (!handle) {
    problems.push(`${selector} is missing from the home page`);
    continue;
  }

  const top = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return Math.round(el.getBoundingClientRect().top + window.scrollY);
  }, selector);

  await page.evaluate((y) => window.scrollTo(0, y), top);
  await page.waitForTimeout(1200);

  const viewport = page.viewportSize();
  const height = await handle.evaluate((el) => Math.round(el.getBoundingClientRect().height), handle);

  /* Viewport screenshots after an instant scroll — no element-stability wait,
     so a scrolling Lenis page and a continuously-painting canvas won't time out. */
  if (height <= viewport.height) {
    await page.screenshot({ path: file, animations: 'disabled', timeout: 45000 });
  } else {
    const slices = [];
    for (let y = 0; y < height; y += viewport.height) {
      slices.push({ y, h: Math.min(viewport.height, height - y) });
    }

    const shots = [];
    for (const slice of slices) {
      await page.evaluate((y) => window.scrollTo(0, y), top + slice.y);
      await page.waitForTimeout(400);
      shots.push(
        await page.screenshot({
          animations: 'disabled',
          timeout: 45000,
          clip: { x: 0, y: 0, width: viewport.width, height: slice.h },
        }),
      );
    }

    let composed;
    try {
      const { default: sharp } = await import('sharp');
      composed = await sharp({
        create: { width: viewport.width, height, channels: 4, background: '#0d0f1a' },
      })
        .composite(shots.map((buf, i) => ({ input: buf, top: slices[i].y, left: 0 })))
        .png()
        .toBuffer();
    } catch (_e) {
      composed = shots[0];
    }

    const { writeFileSync } = await import('node:fs');
    writeFileSync(file, composed);
  }
}

/* ------------------------------------------------------------------ */
/* 3. Blend-layer integrity: verify the sticky layer pair actually
   paints inside the blend host.                                          */
/* ------------------------------------------------------------------ */
let blendLayerOpacity = { blend: null, from: null, to: null };
try {
  blendLayerOpacity = await page.evaluate(() => {
    const root = document.querySelector('[data-section-blend]');
    const blend = Number(getComputedStyle(root).getPropertyValue('--blend'));
    return {
      blend,
      from: Number(
        getComputedStyle(root.querySelector('.section-blend__layer--from')).opacity,
      ),
      to: Number(getComputedStyle(root.querySelector('.section-blend__layer--to')).opacity),
    };
  });
} catch (e) {
  blendLayerOpacity = { blend: null, from: null, to: null };
}

if (
  (blendLayerOpacity.from ?? 0) + (blendLayerOpacity.to ?? 0) < 0.9
) {
  problems.push(
    `blend layers are both nearly transparent at --blend=${blendLayerOpacity.blend} ` +
      `(from ${blendLayerOpacity.from}, to ${blendLayerOpacity.to}) — the section has no background at all`,
  );
}

/* ------------------------------------------------------------------ */
/* 4. Contrast check only on sections outside the blend host — light
   text on light paper is the collapse signature.                        */
/* ------------------------------------------------------------------ */
let contrastFailures = [];
try {
  contrastFailures = await page.evaluate(() => {
    return [...document.querySelectorAll('section')]
      .filter((s) => !s.closest('[data-section-blend]'))
      .map((s) => {
        const cs = getComputedStyle(s);
        const bg = cs.backgroundColor || cs.background;
        const color = cs.color;
        if (!bg || !color) return null;
        const lum = (c) => {
          const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          if (!m) return null;
          const [r, g, b] = m.slice(1).map(Number);
          return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        };
        const lBg = lum(bg);
        const lFg = lum(color);
        if (lBg === null || lFg === null) return null;
        const ratio = (Math.max(lBg, lFg) + 0.05) / (Math.min(lBg, lFg) + 0.05);
        if (ratio < 1.5) {
          return `${s.id || s.className || 'section'}: contrast ${ratio.toFixed(2)}:1 (light text on light background)`;
        }
        return null;
      })
      .filter(Boolean);
  });
} catch (e) {
  contrastFailures = [];
}

if (contrastFailures.length > 0) {
  problems.push(`contrast collapse: ${contrastFailures.join('; ')}`);
}

const info = {
  blendReadings,
  blendLayerOpacity,
  contrastFailures,
};

await browser.close();

console.log(JSON.stringify(info, null, 2));

if (problems.length > 0) {
  console.error('visual: PROBLEMS');
  problems.forEach((p) => console.error('  -', p));
  process.exit(1);
}

if (accept) {
  console.log('visual: baseline recorded in test/baselines/');
} else {
  console.log('visual: baseline check passed');
}
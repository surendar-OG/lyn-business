/* Fail-fast guard against the "collapsed design" regressions this project hit.

   Run:  npm run guard   (runs automatically before dev and build)

   Four checks, each mapped to a real failure mode:

   1. Cascade collisions   – a component stylesheet re-declaring a selector that
      global.css already owns with the same specificity. Component CSS is bundled
      after global.css, so it wins the cascade and can strip a section's
      background. This is what collapsed the How it works section.
   2. Component-injected CSS – a <style> block in a component. global.css is
      imported once, by layouts/Base.astro; nothing else may inject rules.
   3. Blend formula        – the scrub must negate the target's viewport top.
      `top` shrinks as you scroll down, so --blend only climbs if top is
      subtracted. Flipping the sign clamps --blend at 1 over Services and the
      wave-to-galaxy crossfade never plays.
   4. Section integrity    – the home page must still render Hero, Services and
      Process, and the blend host must keep its attributes and target.
*/

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'src';
const GLOBAL_CSS = join(SRC, 'styles/global.css');
const BASE = join(SRC, 'layouts/Base.astro');
const INDEX = join(SRC, 'pages/index.astro');

const errors = [];
const warnings = [];

/* --- CSS parsing ------------------------------------------------------------ */
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/* Top-level rules only: @media and @keyframes bodies are namespaced by the at-rule
   that wraps them, so they are skipped rather than flattened. */
const topLevelRules = (css) => {
  const rules = [];
  let depth = 0;
  let pending = null;
  let buffer = '';

  for (const ch of stripComments(css)) {
    if (ch === '{') {
      if (depth === 0) pending = { selector: buffer.trim(), body: '' };
      else if (pending) pending.body += ch;
      depth++;
      buffer = '';
      continue;
    }
    if (ch === '}') {
      if (depth === 1 && pending) {
        rules.push(pending);
        pending = null;
      } else if (pending) {
        pending.body += ch;
      }
      depth = Math.max(0, depth - 1);
      buffer = '';
      continue;
    }
    if (pending) pending.body += ch;
    else buffer += ch;
  }
  return rules.filter((r) => r.selector && !r.selector.startsWith('@'));
};

const classTokens = (text) => new Set(text.match(/\.[A-Za-z][\w-]*/g) ?? []);

const globalRules = topLevelRules(readFileSync(GLOBAL_CSS, 'utf8'));

const backgrounded = new Set();
for (const rule of globalRules) {
  const givesBackground =
    /(?:^|[{;])\s*background(?:-color|-image)?\s*:\s*[^;}]+/.test(rule.body) &&
    !/background(?:-color|-image)?\s*:\s*(?:none|transparent|0 0)/.test(rule.body);
  if (givesBackground) for (const cls of classTokens(rule.selector)) backgrounded.add(cls);
}

/* --- source files ----------------------------------------------------------- */
const components = readdirSync(join(SRC, 'components'), { withFileTypes: true })
  .filter((e) => e.isFile() && /\.(astro|tsx)$/.test(e.name))
  .map((e) => join(SRC, 'components', e.name));

const pages = readdirSync(join(SRC, 'pages'), { withFileTypes: true })
  .filter((e) => e.isFile() && e.name.endsWith('.astro'))
  .map((e) => join(SRC, 'pages', e.name));

const sources = [BASE, ...components, ...pages];

/* 1. cascade collisions ------------------------------------------------------ */
for (const file of sources) {
  const text = readFileSync(file, 'utf8');

  for (const imp of text.match(/^\s*import\s+['"](\.\/[^'"]*\.css)['"]/gm) ?? []) {
    const cssName = imp.match(/['"]\.\/([^'"]+)['"]/)[1];
    const cssPath = join(SRC, 'components', cssName);
    let css;
    try {
      css = readFileSync(cssPath, 'utf8');
    } catch {
      warnings.push(`${file}: imports ${cssName}, which does not exist next to it.`);
      continue;
    }

    for (const rule of topLevelRules(css)) {
      const tokens = classTokens(rule.selector);
      if (!tokens.size) continue;

      const clash = globalRules.find((g) => {
        const gt = classTokens(g.selector);
        return gt.size === tokens.size && [...tokens].every((c) => gt.has(c));
      });

      if (clash) {
        errors.push(
          `${file} -> ${cssName}: re-declares "${clash.selector.trim()}", which global.css already owns. ` +
            `Component CSS is bundled after global.css and wins the cascade. Move the rule into global.css.`
        );
      }
    }

    /* Unscoped html/body rules from a component file. Rules like
       `html:not(.js) .sn-card` are fine: the component class scopes them. */
    const globalSweep = topLevelRules(css).filter(
      (r) => /^(?:html|body)(?![\w-])/.test(r.selector.trim()) && !classTokens(r.selector).size
    );
    if (globalSweep.length) {
      warnings.push(
        `${file} -> ${cssName}: ${globalSweep.length} unscoped html/body rule(s) from a component file ` +
          `(${globalSweep.map((r) => r.selector.trim()).join(' | ')}).`
      );
    }
  }

  /* 2. injected styles */
  if (file !== BASE && /<style[\s>]/.test(text)) {
    errors.push(`${file}: contains a <style> block. Section styling belongs in ${GLOBAL_CSS}.`);
  }
}

/* 3. blend formula ----------------------------------------------------------- */
const index = readFileSync(INDEX, 'utf8');

const blendExpr = index.match(
  /const\s+p\s*=\s*Math\.min\(\s*1\s*,\s*Math\.max\(\s*0\s*,\s*\(([^)]*)\)\s*\/\s*\(([^)]*)\)\s*\)/
);

if (!blendExpr) {
  errors.push(`${INDEX}: blend progress expression not found. The scroll scrub is gone.`);
} else {
  const numerator = blendExpr[1].replace(/\s+/g, '');
  const forms = ['vh*startLine-top', '-top+vh*startLine'];

  if (!forms.includes(numerator)) {
    errors.push(
      `${INDEX}: blend numerator is "${numerator}". getBoundingClientRect().top shrinks as the page scrolls ` +
        `down, so --blend only climbs 0 -> 1 when top is subtracted: "vh * startLine - top". ` +
        `Any other sign clamps --blend at 1 over Services and the wave-to-galaxy crossfade never plays.`
    );
  }
}

for (const attr of ['data-section-blend', 'data-blend-start', 'data-blend-distance']) {
  if (!index.includes(attr)) errors.push(`${INDEX}: ${attr} is missing.`);
}

/* 4. section integrity ------------------------------------------------------- */
for (const name of ['Hero', 'Services', 'Process']) {
  if (!new RegExp(`<${name}[\\s/>]`).test(index)) errors.push(`${INDEX}: <${name} /> is no longer rendered.`);
}

if (!index.includes('data-blend-target') && !components.some((f) => readFileSync(f, 'utf8').includes('data-blend-target'))) {
  errors.push('No component carries data-blend-target, so the scrub has nothing to measure.');
}

/* A section with an ink/lilac/verm *tone* class but no rule giving it that
   background is the collapse signature: light text on the paper page. */
const TONE_CLASSES = new Set(['on-ink', 'on-lilac', 'on-verm']);

for (const file of sources) {
  const text = readFileSync(file, 'utf8');
  for (const open of text.match(/<section[\s\S]*?>/g) ?? []) {
    const className = open.match(/class=(?:"([^"]*)"|\{([^}]*)\})/)?.[1] ?? open.match(/class=(?:"([^"]*)"|\{([^}]*)\})/)?.[2] ?? '';
    const classes = className.split(/\s+/).filter(Boolean);
    const tones = classes.filter((c) => TONE_CLASSES.has(c));
    if (!tones.length) continue;

    const hasBackground =
      classes.some((c) => backgrounded.has(`.${c}`)) ||
      /style="[^"]*background/i.test(open) ||
      classes.includes('section-blend') ||
      classes.includes('section--galaxy') ||
      /data-blend-target/.test(open);

    if (!hasBackground) {
      warnings.push(
        `${file}: <section class="${classes.join(' ')}"> declares ${tones.join(', ')} but nothing gives it that ` +
          `background. Check the wrapper, or add section--ink / section--lilac / section--verm.`
      );
    }
  }
}

/* --- report ----------------------------------------------------------------- */
if (errors.length) {
  console.error(`\ndesign-guard: ${errors.length} problem(s) — build blocked.\n`);
  errors.forEach((e, i) => console.error(`  ${i + 1}. ${e}`));
  if (warnings.length) {
    console.error('');
    warnings.forEach((w) => console.error(`  warn: ${w}`));
  }
  process.exit(1);
}

if (warnings.length) {
  console.warn(`design-guard: ${warnings.length} warning(s).`);
  warnings.forEach((w) => console.warn(`  warn: ${w}`));
}

console.log('design-guard: clean. Blend sign correct, no cascade collisions, Hero/Services/Process present.');

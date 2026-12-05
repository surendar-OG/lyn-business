/**
 * Renders public/og-image.jpg (1200x630) from the same tokens and typefaces the
 * site uses, so the social card can never drift from the design system.
 *
 *   node scripts/og.mjs
 */
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url)).replace(/\\/g, '/');
const display = `${root}node_modules/@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2`;
const sans = `${root}node_modules/@fontsource/familjen-grotesk/files/familjen-grotesk-latin-500-normal.woff2`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'Unbounded';
    src: url('file://${display}') format('woff2-variations');
    font-weight: 200 900;
  }
  @font-face {
    font-family: 'Familjen';
    src: url('file://${sans}') format('woff2');
    font-weight: 500;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 1200px;
    height: 630px;
    background: #0d0f1a;
    color: #fafaf7;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 56px 64px 48px;
    font-family: 'Familjen', sans-serif;
    overflow: hidden;
    position: relative;
  }
  .brand {
    font-family: 'Unbounded', sans-serif;
    font-weight: 800;
    font-size: 26px;
    letter-spacing: -0.02em;
    display: flex;
    align-items: baseline;
    gap: 12px;
  }
  .brand span {
    font-family: 'Familjen', sans-serif;
    font-weight: 500;
    font-size: 15px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #a8e0d2;
  }
  h1 {
    font-family: 'Unbounded', sans-serif;
    font-weight: 800;
    font-size: 104px;
    line-height: 0.96;
    letter-spacing: -0.045em;
  }
  h1 em { font-style: normal; color: #f0412d; }
  .foot {
    display: flex;
    align-items: end;
    justify-content: space-between;
    gap: 24px;
    border-top: 1px solid rgba(250, 250, 247, 0.2);
    padding-top: 22px;
    font-size: 17px;
    color: #d9d3ff;
    letter-spacing: 0.02em;
  }
  .foot b { font-weight: 500; color: #fafaf7; }
  .bar {
    position: absolute;
    inset: auto 0 0;
    height: 10px;
    background: #d9d3ff;
  }
</style>
</head>
<body>
  <div class="brand">LYN <span>Business</span></div>
  <h1>Hire the people<br />who <em>move</em> you.</h1>
  <div class="foot">
    <span><b>Manpower consultancy</b> · Chennai · recruitment, training, digital growth</span>
    <span>lynbusiness.com</span>
  </div>
  <div class="bar"></div>
</body>
</html>`;

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
await page.screenshot({ path: 'public/og-image.jpg', type: 'jpeg', quality: 88 });
await browser.close();
console.log('og-image.jpg written (1200x630, 2x)');

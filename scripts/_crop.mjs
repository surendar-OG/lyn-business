/* Temporary crop check. Deleted after the run. */
import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await page.goto('http://localhost:4332/', { waitUntil: 'networkidle' });
await page.waitForTimeout(2200);
const h1 = page.locator('h1').first();
await h1.screenshot({ path: 'scripts/_check-h1.png' });
const info = await h1.evaluate((node) => {
  const em = node.querySelector('em');
  const emRect = em.getBoundingClientRect();
  const line = em.closest('.hv-ln');
  const lineRect = line.getBoundingClientRect();
  return {
    emTop: emRect.top,
    lineTop: lineRect.top,
    lineHeight: getComputedStyle(line).lineHeight,
    fontSize: getComputedStyle(node).fontSize,
    emFont: getComputedStyle(em).fontFamily,
    emFontSize: getComputedStyle(em).fontSize,
  };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();

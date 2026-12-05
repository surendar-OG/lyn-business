/* Temporary visual sanity check. Deleted after the run. */
import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const shots = [
  { name: 'desktop', width: 1440, height: 900, dpr: 1 },
  { name: 'mobile', width: 390, height: 844, dpr: 2 },
];
for (const s of shots) {
  const page = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: s.dpr });
  await page.goto('http://localhost:4332/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `scripts/_check-${s.name}.png` });
  const box = await page.locator('h1').first().boundingBox();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  console.log(s.name, 'h1', JSON.stringify(box), 'horizontal-overflow', overflow);
  await page.close();
}
await browser.close();

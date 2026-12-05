/* Temporary final validation harness. Deleted after the run. */
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const chrome = await chromeLauncher.launch({
  chromePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
});

const options = {
  logLevel: 'error',
  output: 'json',
  port: chrome.port,
  onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo', 'agentic-browsing'],
  formFactor: 'mobile',
  screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 2.625, disabled: false },
  throttling: {
    rttMs: 150,
    throughputKbps: 1638.4,
    cpuSlowdownMultiplier: 4,
    requestLatencyMs: 562.5,
    downloadThroughputKbps: 1474.56,
    uploadThroughputKbps: 675,
  },
  throttlingMethod: 'simulate',
};

const url = 'http://localhost:4332/';
const result = await lighthouse(url, options);
const lhr = result.lhr;

const scores = {};
for (const [key, category] of Object.entries(lhr.categories)) {
  scores[key] = Math.round((category.score ?? 0) * 100);
}
console.log('SCORES', JSON.stringify(scores));

const audit = (id) => lhr.audits[id]?.displayValue ?? lhr.audits[id]?.numericValue ?? 'n/a';
console.log('METRICS', JSON.stringify({
  FCP: audit('first-contentful-paint'),
  LCP: audit('largest-contentful-paint'),
  TBT: audit('total-blocking-time'),
  CLS: audit('cumulative-layout-shift'),
  SI: audit('speed-index'),
}));

for (const key of ['accessibility', 'best-practices', 'seo', 'agentic-browsing']) {
  const fails = lhr.categories[key].auditRefs
    .map((ref) => lhr.audits[ref.id])
    .filter((a) => a && a.score !== null && a.score < 1);
  console.log(key.toUpperCase(), 'fails:', fails.length ? fails.map((a) => `${a.id} (${a.score})`).join(', ') : 'none');
}

const longTasks = lhr.audits['long-tasks']?.details?.items ?? [];
const total = longTasks.reduce((sum, item) => sum + (item.duration || 0), 0);
console.log('LONG-TASKS', longTasks.length, 'items, total', Math.round(total), 'ms');

await chrome.kill();

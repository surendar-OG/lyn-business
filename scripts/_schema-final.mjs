/* Temporary Schema Markup Validator check. Deleted after the run. */
import { readFile } from 'node:fs/promises';

const pages = [
  ['/', 'dist/index.html'],
  ['/about/', 'dist/about/index.html'],
  ['/contact/', 'dist/contact/index.html'],
  ['/current-openings/', 'dist/current-openings/index.html'],
  ['/recruitment-services/', 'dist/recruitment-services/index.html'],
  ['/hr-placement/', 'dist/hr-placement/index.html'],
  ['/digital-marketing/', 'dist/digital-marketing/index.html'],
];

let total = 0;
for (const [label, file] of pages) {
  const html = await readFile(file, 'utf8');
  let res;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    res = await fetch('https://validator.schema.org/validate', {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
      body: new URLSearchParams({ html }).toString(),
    });
    if (res.ok) break;
    await new Promise((r) => setTimeout(r, 1500));
  }
  if (!res.ok) {
    console.log(label.padEnd(24), 'HTTP', res.status);
    total += 1;
    continue;
  }
  const text = await res.text();
  const data = JSON.parse(text.replace(/^\)\]\}'\n?/, ''));
  const groups = data.tripleGroups ?? [];
  const errors = groups.reduce((sum, g) => sum + (g.nodes ?? []).reduce((n, node) => n + (node.errors?.length ?? 0), 0), 0);
  const types = new Set();
  for (const group of groups) {
    for (const node of group.nodes ?? []) {
      for (const t of node.types ?? []) types.add(t.value);
    }
  }
  total += errors;
  console.log(label.padEnd(24), 'errors=' + errors, '|', [...types].join(', '));
  await new Promise((r) => setTimeout(r, 1200));
}
console.log('\nTOTAL SCHEMA.ORG ERRORS:', total);

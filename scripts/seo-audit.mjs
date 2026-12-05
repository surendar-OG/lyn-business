/**
 * Post-build SEO / GEO / AEO audit.
 *
 * Reads every HTML file in dist/ and checks the technical surface that search
 * engines and answer engines actually parse: titles, descriptions, canonical
 * URLs, crawl directives, heading structure, structured data, image alt text
 * and leftover editorial placeholders.
 *
 * Run after `npm run build`: npm run seo
 */

import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const SITE = 'https://www.lynbusiness.com';

if (!existsSync(DIST)) {
  console.error('seo-audit: dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

const errors = [];
const warnings = [];

const walk = async (dir) => {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
};

const text = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const attr = (html, re) => {
  const m = html.match(re);
  return m ? m[1].trim() : '';
};

const decode = (value) =>
  value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

const asArray = (value) => (Array.isArray(value) ? value : value ? [value] : []);
const typeOf = (node) =>
  (Array.isArray(node?.['@type']) ? node['@type'] : [node?.['@type']]).filter(Boolean);
const hasType = (node, type) => typeOf(node).includes(type);

const distTarget = (pathname) => {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return [
    path.join(DIST, clean),
    path.join(DIST, clean, 'index.html'),
    path.join(DIST, `${clean}.html`),
  ].some((candidate) => existsSync(candidate));
};

const files = (await walk(DIST)).sort();
if (files.length === 0) {
  console.error('seo-audit: no HTML files in dist/.');
  process.exit(1);
}

const report = [];

for (const file of files) {
  const rel = path.relative(DIST, file).split(path.sep).join('/');
  const url = rel === 'index.html' ? '/' : '/' + rel.replace(/\.html$/, '');
  const is404 = url === '/404';
  const html = await readFile(file, 'utf8');

  // Astro's redirect stubs are not content pages; they only need noindex.
  if (/http-equiv="refresh"/i.test(html)) {
    const robots = attr(html, /<meta\s+name="robots"\s+content="([^"]*)"/i);
    if (!/noindex/i.test(robots)) errors.push(`${url}: redirect stub is indexable`);
    continue;
  }

  const page = { url, title: '', description: '', types: [], problems: [] };

  const title = decode(attr(html, /<title>([\s\S]*?)<\/title>/i));
  const description = decode(attr(html, /<meta\s+name="description"\s+content="([^"]*)"/i));
  const canonical = attr(html, /<link\s+rel="canonical"\s+href="([^"]*)"/i);
  const robots = attr(html, /<meta\s+name="robots"\s+content="([^"]*)"/i);
  const lang = attr(html, /<html[^>]*\slang="([^"]*)"/i);

  page.title = title;
  page.description = description;

  // Title and description lengths: Google truncates around 60 / 160.
  if (!title) page.problems.push('missing <title>');
  else if (title.length < 15) page.problems.push(`title too short (${title.length})`);
  else if (title.length > 65) warnings.push(`${url}: title ${title.length} chars may truncate`);

  if (!description) page.problems.push('missing meta description');
  else if (description.length < 70) page.problems.push(`description too short (${description.length})`);
  else if (description.length > 165) warnings.push(`${url}: description ${description.length} chars may truncate`);

  if (!lang) page.problems.push('<html> missing lang');

  if (is404) {
    if (!/noindex/i.test(robots)) page.problems.push('404 page should be noindex');
  } else {
    if (!/index/i.test(robots)) page.problems.push('robots meta missing index');
    if (!canonical) page.problems.push('missing canonical');
    else if (!canonical.startsWith(SITE)) page.problems.push(`canonical not on ${SITE}: ${canonical}`);
    else {
      const canonicalPath = new URL(canonical).pathname.replace(/\/+$/, '') || '/';
      const pagePath = url.replace(/\/index$/, '').replace(/\/+$/, '') || '/';
      if (canonicalPath !== pagePath) {
        page.problems.push(`canonical path ${canonicalPath} does not match ${pagePath}`);
      }
    }
  }

  // One h1, and it must carry text.
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  if (h1s.length !== 1) page.problems.push(`expected one h1, found ${h1s.length}`);
  else if (text(h1s[0][1]).length < 3) page.problems.push('h1 has no readable text');

  // Placeholder copy must never reach production.
  if (/\[Add:/.test(html)) page.problems.push('editorial placeholder "[Add:" found');
  if (/Answer pending\./.test(html)) page.problems.push('unanswered FAQ leaked into production');

  // Internal links must resolve to a built page or a redirect stub.
  const internal = [...html.matchAll(/href="(\/[^"#?]*)[^"]*"/g)].map((m) => m[1]);
  for (const href of new Set(internal)) {
    const clean = href.replace(/\/+$/, '') || '/';
    const candidates = [
      path.join(DIST, clean),
      path.join(DIST, clean, 'index.html'),
      path.join(DIST, `${clean}.html`),
    ];
    if (!candidates.some((candidate) => existsSync(candidate))) {
      page.problems.push(`broken internal link: ${href}`);
    }

    /* Canonical URLs end with a slash; internal links must match so crawlers
       never see two addresses for the same page. */
    const bare = href.replace(/\/+$/, '');
    if (['/about', '/contact', '/current-openings', '/recruitment-services', '/hr-placement', '/digital-marketing'].includes(bare) && !href.endsWith('/')) {
      page.problems.push(`internal link should end with a slash: ${href}`);
    }
  }

  // Images need alt text (decorative images use alt="").
  for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\salt=/.test(tag)) page.problems.push(`image without alt: ${tag.slice(0, 80)}`);
  }

  // Structured data: every block must parse, and the page needs a WebPage node.
  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  const nodes = [];
  for (const [, raw] of blocks) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch (error) {
      page.problems.push(`invalid JSON-LD: ${error.message}`);
      continue;
    }
    const graph = data['@graph'] ?? [data];
    for (const node of graph) if (node && node['@type']) nodes.push(node);
  }
  page.types = nodes.map((n) => (Array.isArray(n['@type']) ? n['@type'].join('+') : n['@type']));
  page.nodes = nodes;
  for (const node of nodes) {
    if (typeof node['@type'] === 'string' && !node['@context'] && !('@id' in node) && !('name' in node)) {
      page.problems.push(`${node['@type']} node has no context or identity`);
    }
  }

  if (!is404) {
    if (!page.types.includes('WebPage') && !page.types.some((t) => /Page$/.test(t))) {
      page.problems.push('no WebPage structured data');
    }
    if (url !== '/' && !page.types.includes('BreadcrumbList')) {
      page.problems.push('subpage missing BreadcrumbList');
    }

    // The llms.txt proposal is discoverable through a describedby link.
    const described = html.match(/<link[^>]*rel="describedby"[^>]*>/i)?.[0] ?? '';
    if (!/href="\/llms\.txt"/.test(described)) {
      page.problems.push('missing <link rel="describedby" href="/llms.txt">');
    }

    /* Agent-ready form: WebMCP's declarative attributes let a browser agent
       discover and fill the enquiry form without guessing at labels. */
    if (url === '/contact/') {
      const formTag = html.match(/<form\b[^>]*>/i)?.[0] ?? '';
      if (!/\stoolname="/.test(formTag) || !/\stooldescription="/.test(formTag)) {
        page.problems.push('contact form missing WebMCP toolname/tooldescription');
      }
      const params = [...html.matchAll(/toolparamdescription="/g)].length;
      if (params < 4) {
        page.problems.push(`contact form has only ${params} toolparamdescription attributes`);
      }
    }

    // Organization: the entity facts an answer engine needs, all confirmed.
    const organisation = nodes.find(
      (node) => hasType(node, 'EmploymentAgency') || hasType(node, 'LocalBusiness'),
    );
    if (!organisation) {
      page.problems.push('missing EmploymentAgency node');
    } else {
      for (const key of ['name', 'url', 'telephone', 'areaServed', 'knowsAbout']) {
        if (!organisation[key]) page.problems.push(`EmploymentAgency missing ${key}`);
      }
      if (!Array.isArray(organisation.sameAs) || organisation.sameAs.length === 0) {
        page.problems.push('EmploymentAgency missing sameAs profiles');
      }
      if (!organisation.openingHoursSpecification) {
        page.problems.push('EmploymentAgency missing openingHoursSpecification');
      }
      const logo = organisation.logo;
      if (!logo || !(typeof logo === 'string' ? logo : logo.url)) {
        page.problems.push('EmploymentAgency missing logo.url');
      }
      const address = organisation.address;
      if (!address) page.problems.push('EmploymentAgency missing address');
      else {
        for (const key of [
          'streetAddress',
          'addressLocality',
          'addressRegion',
          'postalCode',
          'addressCountry',
        ]) {
          if (!address[key]) page.problems.push(`EmploymentAgency address missing ${key}`);
        }
      }
    }

    const website = nodes.find((node) => hasType(node, 'WebSite'));
    if (!website) page.problems.push('missing WebSite node');
    else if (!website.name || !website.url) page.problems.push('WebSite missing name/url');

    // FAQPage: Google's eligibility rules plus parity with the visible text.
    const faq = nodes.find((node) => hasType(node, 'FAQPage'));
    if (faq) {
      const questions = asArray(faq.mainEntity);
      if (questions.length === 0) page.problems.push('FAQPage has no mainEntity');
      const seen = new Set();
      for (const question of questions) {
        if (!hasType(question, 'Question')) {
          page.problems.push('FAQPage mainEntity is not a Question');
        }
        if (!question.name) page.problems.push('FAQ Question missing name');
        else if (seen.has(question.name)) {
          page.problems.push(`duplicate FAQ question: ${question.name}`);
        }
        seen.add(question.name);
        const answer = question.acceptedAnswer;
        if (!answer || !hasType(answer, 'Answer') || !answer.text) {
          page.problems.push(`FAQ answer missing for: ${question.name}`);
        }
      }

      const visible = [...html.matchAll(/<details[^>]*>([\s\S]*?)<\/details>/gi)].map(
        ([, inner]) => ({
          q: text(inner.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i)?.[1] ?? ''),
          a: text(inner.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ''),
        }),
      );
      if (visible.length !== questions.length) {
        page.problems.push(
          `FAQ schema has ${questions.length} items but ${visible.length} are visible`,
        );
      }
      for (const question of questions) {
        const match = visible.find(
          (item) => item.q === question.name && item.a === question.acceptedAnswer?.text,
        );
        if (!match) {
          page.problems.push(`FAQ schema does not match visible Q&A: ${question.name}`);
        }
      }
    }

    // BreadcrumbList: sequential positions and absolute item URLs.
    const crumbs = nodes.find((node) => hasType(node, 'BreadcrumbList'));
    if (url !== '/' && crumbs) {
      const items = asArray(crumbs.itemListElement);
      if (items.length < 2) page.problems.push('BreadcrumbList has fewer than 2 items');
      items.forEach((item, index) => {
        if (!item.name || !item.item) {
          page.problems.push(`Breadcrumb item ${index + 1} missing name/item`);
        }
        if (item.position !== index + 1) {
          page.problems.push(`Breadcrumb position ${item.position} should be ${index + 1}`);
        }
        if (item.item && !/^https?:\/\//.test(item.item)) {
          page.problems.push(`Breadcrumb item ${index + 1} is not an absolute URL`);
        }
      });
    }

    const service = nodes.find((node) => hasType(node, 'Service'));
    if (service) {
      if (!service.name) page.problems.push('Service missing name');
      if (!service.provider) page.problems.push('Service missing provider');
      if (!service.url) page.problems.push('Service missing url');
      if (service['@id'] && !/#service$/.test(service['@id'])) {
        page.problems.push(`Service @id should end with #service: ${service['@id']}`);
      }
      const webpageNode = nodes.find((node) => typeof node['@id'] === 'string' && node['@id'].includes('#webpage'));
      if (webpageNode && webpageNode.mainEntity?.['@id'] !== service['@id']) {
        page.problems.push('WebPage mainEntity does not reference the Service node');
      }
    }
  }

  report.push(page);
}

// Site-wide requirements.
const home = report.find((p) => p.url === '/');
if (!home) errors.push('homepage missing from dist');
else {
  for (const type of ['EmploymentAgency', 'WebSite', 'FAQPage']) {
    if (!home.types.includes(type)) errors.push(`homepage missing ${type} schema`);
  }
}

const robots = existsSync(path.join(DIST, 'robots.txt'))
  ? await readFile(path.join(DIST, 'robots.txt'), 'utf8')
  : '';
if (!/Sitemap:\s*https:\/\//i.test(robots)) errors.push('robots.txt has no absolute sitemap');
if (!/GPTBot/i.test(robots) || !/PerplexityBot/i.test(robots)) {
  warnings.push('robots.txt does not name AI crawlers (GPTBot, PerplexityBot)');
}
const llmsPath = path.join(DIST, 'llms.txt');
if (!existsSync(llmsPath)) {
  errors.push('dist/llms.txt missing');
} else {
  const llms = (await readFile(llmsPath, 'utf8')).replace(/^\uFEFF/, '');
  const lines = llms.split(/\r?\n/);
  const filled = lines.filter((line) => line.trim());
  const h1s = filled.filter((line) => /^#\s+\S/.test(line));
  if (h1s.length !== 1) errors.push(`llms.txt must contain exactly one H1 (found ${h1s.length})`);
  if (!/^#\s+\S/.test(filled[0] ?? '')) errors.push('llms.txt must start with an H1');
  if (!/^>\s+\S/.test(filled[1] ?? '')) {
    errors.push('llms.txt must follow the H1 with a blockquote summary');
  }

  const baseLine = filled.find((line) => /^Base URL:/i.test(line));
  if (baseLine && !baseLine.includes(SITE)) {
    errors.push(`llms.txt Base URL does not match ${SITE}`);
  }

  const sections = [];
  let current = null;
  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)/);
    if (h2) {
      current = { name: h2[1].trim(), links: 0 };
      sections.push(current);
      continue;
    }
    if (current && /^\s*[-*]\s+\[[^\]]+\]\([^)]+\)/.test(line)) current.links += 1;
  }
  if (sections.length === 0) errors.push('llms.txt has no H2 link sections');
  for (const section of sections) {
    if (section.links === 0) {
      errors.push(`llms.txt H2 "${section.name}" has no markdown link list`);
    }
  }

  for (const [, href] of llms.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    if (/^(mailto:|tel:)/i.test(href)) continue;
    let resolved;
    try {
      resolved = new URL(href, `${SITE}/`);
    } catch {
      errors.push(`llms.txt has an invalid link: ${href}`);
      continue;
    }
    if (resolved.origin !== new URL(SITE).origin) continue;
    if (!distTarget(resolved.pathname)) {
      errors.push(`llms.txt links to a missing page: ${href}`);
    }
  }

  if (llms.length > 100_000) {
    warnings.push(`llms.txt is ${llms.length} bytes; keep it under 100 KB`);
  }
}

for (const page of report) {
  for (const problem of page.problems) errors.push(`${page.url}: ${problem}`);
}

const pad = (value, width) => String(value).padEnd(width);
console.log('');
console.log(pad('PAGE', 26) + pad('TITLE', 7) + pad('DESC', 6) + 'SCHEMA');
for (const page of report) {
  console.log(
    pad(page.url, 26) +
      pad(page.title.length, 7) +
      pad(page.description.length, 6) +
      (page.types.join(', ') || '—')
  );
}

if (warnings.length) {
  console.log('');
  for (const warning of warnings) console.log('warn: ' + warning);
}

if (errors.length) {
  console.log('');
  for (const error of errors) console.log('error: ' + error);
  console.log(`\nseo-audit: ${errors.length} error(s), ${warnings.length} warning(s).`);
  process.exit(1);
}

console.log(`\nseo-audit: clean. ${report.length} pages, 0 errors, ${warnings.length} warning(s).`);

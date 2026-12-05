# GEO / AEO notes

What was researched, what was applied, and what was deliberately rejected.
Every claim on the site remains a confirmed business fact.

## Sources consulted

- **llms.txt proposal, v2.1** — https://llmstxt.org/
  Required shape: one H1, a blockquote summary, an optional `Base URL:` line,
  then H2 sections whose bodies are markdown link lists. Recommends `.md`
  versions of pages and `rel="describedby"` so agents can find the file.
- **Reddit, r/GEO_optimization — step-by-step GEO guide** (2025)
  https://www.reddit.com/r/GEO_optimization/comments/1n9ycqu/
  Clean HTML, schema, no key content behind JS, answer-first sections,
  question-shaped headings, contextual internal links.
- **Reddit, r/DigitalMarketing — GEO practices that work** (2026)
  https://www.reddit.com/r/DigitalMarketing/comments/1qbxm20/
  Treat each page as a standalone answer; a 2–3 sentence reusable summary.
- **GEO guide 2026 (sanbi.ai)** — https://sanbi.ai/blog/generative-engine-optimization-geo-playbook-2026-reddit
  No separate "GEO schema"; Google's AI features use the same schema.org
  vocabulary. llms.txt is optional, not a confirmed ranking signal.
- **GEO guide 2026 (geocopy.io)** — https://www.geocopy.io/generative-engine-optimization
  Cites an Ahrefs study of 1,885 pages: schema markup had no statistically
  significant effect on AI Overviews or ChatGPT citations. Schema is hygiene.
- **Google Rich Results Test** — https://search.google.com/test/rich-results
  Web-only; no public API, and it requires a public URL. Validation therefore
  used the Schema Markup Validator plus the eligibility rules encoded in
  `scripts/seo-audit.mjs`.

## Applied

1. **Strict llms.txt v2.1 shape.** H1, blockquote, `Base URL:`, details in H3
   blocks, and H2 sections containing only markdown link lists. Lighthouse
   13.6's `llms-txt` audit passes ("llms.txt follows recommendations").
2. **`rel="describedby"`** on every page, pointing at `/llms.txt`.
3. **One canonical FAQ source.** `FAQPage` exists only on the home page, only
   for answered questions, and is diffed against the visible `<details>` text
   on every build.
4. **Entity-first structured data.** `EmploymentAgency` (NAP, hours, area,
   services, socials), `WebSite`, page-typed `WebPage`, `BreadcrumbList`, and
   `Service` nodes on the three service pages. Each service page's `WebPage`
   now carries `mainEntity` pointing at its `Service`; the `Service` carries
   its own canonical `url`. The graph is one `@graph` per page, with stable
   `@id` values.
5. **AI crawler access** for GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot,
   Claude-SearchBot, PerplexityBot, Google-Extended, Applebot-Extended, CCBot.
6. **Answer-first page intros.** The recruitment, HR placement, digital
   marketing and contact intros are now 40–50 word capsules that answer the
   page's core question in the first screen, using only facts already stated
   on the page. No "TL;DR" boxes were added to a design that does not use them.
7. **Mobile main-thread work.** Offscreen sections pause their decorative
   loops; the hero dot canvas runs at 12 fps on coarse pointers, blits a
   cached grid, and caps its backing store at 1.5× on touch screens; the
   marquee runs at 30 fps with time-scaled steps and stops offscreen; the
   spinning ribbon separators were made static; the two status pings animate
   transform/opacity instead of `box-shadow`; the ambient card shuffle no
   longer fires confetti. Clean mobile TBT fell from ~5.5 s to ~0.6–1.3 s.
8. **WebMCP declarative form annotations.** The enquiry form carries
   `toolname`, `tooldescription` and per-field `toolparamdescription`
   attributes, so an agent-capable browser can discover and fill it. No
   `toolautosubmit`: a person still reviews and submits the enquiry.
9. **One address per page.** Internal links, canonicals, sitemap URLs and
   `llms.txt` links all use the trailing-slash form, so crawlers do not see
   `/about` and `/about/` as two pages. `scripts/seo-audit.mjs` enforces this
   on every build.

## Validation

Run against the built `dist/` output, not against intent.

- **Schema Markup Validator** (`https://validator.schema.org/validate`):
  7/7 indexable pages, **0 errors**. The graph resolves as
  `EmploymentAgency`, `WebSite`, page-typed `WebPage`, `BreadcrumbList`,
  `Service`, `FAQPage`, `Question` and `Answer` nodes.
- **Lighthouse 13.6, mobile:** **SEO 100**, **accessibility 100**,
  **best practices 100**, **agentic browsing 100**. Final run: performance
  **79**, TBT **890 ms**, LCP **1.2 s**, CLS **0**. The `llms-txt` audit
  passes. Performance varies with host load (64–85 in repeated runs); the
  cleanest run measured 85 with 560 ms TBT. The machine also runs the user's
  Chrome sessions and a test server, so loaded runs are reported as loaded
  rather than treated as the site's baseline.
- **`npm run seo`:** 8 HTML files (7 indexable + 404), **0 errors,
  0 warnings**. The audit now also enforces trailing-slash internal links,
  the `WebMCP` form attributes, `Service.url`, and `WebPage.mainEntity`.
- **WebMCP / ARD audits:** Chrome reports both as *not applicable* because
  WebMCP is still an origin-trial API and the site publishes no agentic
  resource for ARD. They are not failures, and the declarative attributes are
  present in the server-rendered HTML.

## Rejected on purpose

- **Invented author boxes, credentials, statistics, reviews or ratings.**
  The business has not supplied them; fabricating them would be the exact
  "AI slop" the brief forbids, and Google's guidance treats false entity
  facts as a quality problem.
- **`Article`/`Person` schema on marketing pages.** There is no article and no
  named author; using those types would misrepresent the page.
- **FAQPage duplicated on every page.** One canonical FAQ page avoids
  duplicate markup; other pages do not repeat the same questions.
- **`llms.txt` with invented policies** (candidate fees, timelines). Unknown
  facts are omitted rather than guessed.
- **An ARD manifest.** ARD describes callable agentic resources (MCP servers,
  A2A agents, skills). LYN Business publishes none, so an `ard.json` would be
  a fiction. The honest agent surface is the annotated enquiry form.
- **`toolautosubmit` on the enquiry form.** It would let an agent submit a
  hiring brief without a person reviewing it. The form is filled by the agent
  and submitted by the visitor.
- **Inlining all CSS.** Tested: HTML grew 70 → 190 KB and LCP moved 1.2 → 1.5 s.
  Reverted because it made the real metric worse.

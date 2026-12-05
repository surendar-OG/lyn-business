# LYN Business — website

Static site for LYN Business, a manpower consultancy in Ramapuram, Chennai.
Astro (static output) + Tailwind v4 + React islands, with GSAP ScrollTrigger and
Lenis for the three signature motion scenes.

```
src/
  content/site.ts        all copy and contact data, in one place
  styles/global.css      design tokens and every component style
  components/            Astro sections + three React islands
  pages/                 seven routes
  scripts/motion.ts      Lenis, ScrollTrigger, reveals
  data/jobs.json         live openings (empty = honest empty state)
```

## Run

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # static output in dist/
npm run preview
```

`npm run build` runs `npm run classes` first. That step is not optional: see
"Tailwind" below.

## Environment

Copy `.env.example` to `.env` and fill what you have. Everything is optional and
the site degrades honestly when a value is missing.

| Variable | Effect |
| --- | --- |
| `PUBLIC_FORM_ENDPOINT` | Where the enquiry form POSTs. Empty: the form validates, then says plainly that nothing was sent and offers email and phone instead. |
| `PUBLIC_SHOW_PLACEHOLDERS` | `true` shows unanswered questions labelled "Answer pending". Off in production. |
| `PUBLIC_SHOW_SAMPLE_JOBS` | `true` renders `src/data/jobs.sample.json`, labelled as sample. Off in production. |

### Adding a role

Append to `src/data/jobs.json`:

```json
{ "id": "site-supervisor", "title": "Site supervisor", "location": "Chennai", "type": "Full-time", "salary": null }
```

`salary` is `string | null`. `type` is `Full-time`, `Contract` or `Temporary`.
The filter row and the page intro both react to the list length.

## Tailwind

Tailwind v4 is used through `@tailwindcss/vite`, with tokens declared in
`@theme` at the top of `src/styles/global.css`.

The scanner normally reads class names from source files. On this machine the
native scanner binary is blocked by an Application Control policy and the WASI
fallback scans a virtual filesystem, so it finds nothing and emits an empty
utilities layer — the page renders unstyled with no error. `scripts/scan-classes.mjs`
works around it: plain JavaScript walks the source files, collects every
candidate, and writes `src/styles/_candidates.css` as `@source inline(...)`
rules that the CSS imports. `predev` and `prebuild` run it.

Do not hand-edit `_candidates.css`. If you add a class only inside a `.md` or
JSON file it will not be picked up; add a `.astro`, `.ts` or `.tsx` usage.

`tests/smoke.spec.ts` asserts that a computed grid column actually applies, so a
regression here fails the suite instead of shipping an unstyled page.

## Illustration

Client logos and any photography live in `src/assets/` and go through
`astro:assets`. `public/og-image.jpg` is generated from the design tokens, so it
cannot drift:

```bash
node scripts/og.mjs
```

The coverage section draws a dot-matrix globe on a canvas
(`src/components/RouteGlobe.tsx`). Its land mask is generated once from Natural
Earth 110m land polygons and committed as `src/data/land-mask.ts`, so the build
never touches the network:

```bash
node scripts/land-mask.mjs   # only when the mask resolution changes
```

The globe takes a `theme` object (`ground`, `land`, `arc`, `glow`, `text`,
`muted`) and optional `origin`, `destinations` and `label`. It pauses when
off-screen or when the tab is hidden, and draws a single static frame under
`prefers-reduced-motion`. With JS off, a static SVG poster shows instead.

## Checks

```bash
npm run build
npx playwright test          # 18 tests: layout, change orders, behaviour, JSON-LD
npx lhci autorun             # needs a Chrome/Edge binary; see lighthouserc.json
```

Playwright runs against `dist/` through `tests/serve.mjs`, a small static server,
so it tests the built HTML rather than the dev server.

## Content rules applied here

- Unknown facts are `null` in `src/content/site.ts` and are omitted at render.
  Nothing is invented to fill a gap: no founding year, no destination country
  list, no fee policy, no compliance claims.
- Two phone numbers and two email addresses are live; the split between them is
  a guess and is flagged in the handover notes.
- `SHOW_DIGITAL_HR` in `src/content/site.ts` switches the two out-of-nav services
  in the home services grid and the footer. It does not affect the pages
  themselves, which stay live at `/digital-marketing` and `/hr-placement`.

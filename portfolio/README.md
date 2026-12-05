# Portfolio — playable systems

A scroll-driven 3D portfolio where each career stop is a demo you can play with, not a paragraph to read.

| Stop | What you can do |
|---|---|
| Hero | Particles assemble the name, react to the cursor, scatter into a starfield on scroll |
| Airtel | 3D globe lights up 14 countries · Angular 7 → 15 time machine |
| Apptunix | Live, type-safe Data Grid (search, filter, sort, paginate) |
| Panacea | Offline queue on real IndexedDB · Web Worker vs main-thread race · Bundle-diet treemap · RBAC graph |
| Skills | Constellation; each skill links to the demo that proves it |

The **RBAC graph is a separate Angular app** (signals, zoneless, Shadow DOM) compiled to a custom element with Angular Elements. React lazy-loads it only when the panel scrolls into view.

## Layout

```
apps/host     React 19 + Vite + TS · GSAP/ScrollTrigger · Lenis · Framer Motion · React Three Fiber
apps/ng-lab   Angular 22 → <ng-rbac-lab> custom element (copied into host/public/ng-lab at build)
scripts/      copy-ng-lab.mjs (build glue) · smoke.mjs (Playwright smoke test)
```

All text lives in `apps/host/src/content/career.ts`.

## Commands

```bash
bun install
bun run dev        # builds the Angular element once, then starts Vite
bun run build      # Angular → copy → React; output in apps/host/dist
bun run preview    # serve the production build (port 4173 by default)
node scripts/smoke.mjs http://localhost:4173/ smoke-shots   # desktop, mobile, reduced-motion
```

To run the smoke test with an already-installed Chromium, set `CHROME_PATH` to its executable. Otherwise run `bunx playwright install chromium` first.

## Deploy free on Cloudflare Pages

1. Push this repo to GitHub.
2. In Cloudflare: **Workers & Pages → Create → Pages → Connect to Git**, then pick the repo.
3. Build settings:
   - Build command: `bun install && bun run build`
   - Deploy command (Workers flow): `npx wrangler deploy`. It reads `wrangler.jsonc`, which points at `apps/host/dist`.
   - Build output directory (classic Pages flow): `apps/host/dist`
4. Deploy. Every push to `main` redeploys.

`wrangler.jsonc` is required for `wrangler deploy`. Without it, wrangler tries to auto-detect the app at the workspace root and fails. Its `name` must match the Worker name in the Cloudflare dashboard.
`apps/host/public/_headers` sets long-lived caching for hashed assets.

Vercel and Netlify work with the same build command and output directory.

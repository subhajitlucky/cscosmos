# CSCosmos

CSCosmos is an interactive computer science learning platform that combines a curated topic catalog with natively absorbed visualizers, guided lessons, and practice engines.

- Live: https://cscosmos.vercel.app
- Repo: https://github.com/subhajitlucky/cscosmos
- Creator: https://subhajitpradhan.vercel.app
- Portfolio case study: https://subhajitpradhan.vercel.app/projects/cscosmos
- Architecture: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- Naming: [docs/NAMING.md](./docs/NAMING.md)
- Theme registry: [docs/TOPIC_THEME_REGISTRY.md](./docs/TOPIC_THEME_REGISTRY.md)
- Status: Live platform

## Proof

- **252 catalog topics** across 8 core domains: **57 live** (54 natively absorbed interactive engines + 3 registered curriculum modules) and **195 coming-soon**.
- **Web Protocols** flagship: 23 guided modules, 135-question practice bank, interactive playground, mastery-review sync.
- **HTML & Accessibility** guided engine: 55 concept lessons, 50 practice challenges, 6 starter accessibility checks, interactive box-model visualizer.
- **CSS Visualizer** guided engine: 41 concept lessons across 9 tracks, editable HTML/CSS sandbox on every lesson, 100 practice challenges, and 9 interactive Tinker Lab presets.
- **JavaScript Visualizer** guided engine: 100 concepts across 10 modules, unified guided reader with live JS sandbox, deterministic 10-question knowledge checks, legacy progress migration, 50 coding challenges, and event-loop/V8 simulators.
- **4,851 URLs** in the generated sitemap and 244 statically pre-rendered pages at last production build.
- **Interview Prep:** 25 deep-dive questions across 5 categories with step-by-step animated walkthroughs.
- **Learning OS:** adaptive calibration (`/calibrate`), Skill Atlas (`/atlas`), zero-key Guided Tutor (`/tutor`), path composer/roadmap (`/roadmap`), revision sheets (`/revision`), mastery review, notes, bookmarks, and progress tracking.
- **Lumen design system:** dark-first theme with full light support, flat surfaces, solid accents, no gradients, WCAG AA contrast targets, and responsive layouts down to 390px. Each guided engine keeps its own identity within that system: Web Protocols (protocol field guide), HTMLCosmos (editorial element specimen), CSS Visualizer (colour-coded bento playground), and JSViz (terminal/runtime inspector) — see `docs/audits/2026-12-18-guided-engine-identities.md`.
- **All 57 live topics pass axe serious/critical checks in dark and light, render a single `<main>` and `<h1>`, and have no horizontal overflow at 390px** — see `docs/audits/2026-12-18-live-topic-scorecard.md` and `docs/audits/2026-12-18-legacy-shell-remediation.md`.
- **Free:** no paywalls or required account. Progress, notes, and bookmarks are local-first; optional Google or passwordless email accounts can sync progress across devices.

## Why This Exists

Computer science topics are usually scattered across articles, demos, videos, and one-off visualizers. CSCosmos organizes them into one navigable map so learners can move from fundamentals to advanced systems without losing context.

The goal is not to publish a static list. Each live topic is an interactive learning module with explanations, examples, hands-on labs, and checks for understanding. Topics still in development get an honest blueprint page describing what is planned.

## Current Domains

| Domain | Catalog topics | Live | Coming soon | Example live topics |
| :--- | ---: | ---: | ---: | :--- |
| **Full Stack Development** | 24 | 19 | 5 | `/fullstack/webprotocols`, `/fullstack/html-cosmos`, `/fullstack/reactcosmos` |
| **Data Structures & Algorithms** | 40 | 2 | 38 | `/dsa/arrayviz`, `/dsa/stringalgoviz` |
| **Web3 & Blockchain** | 22 | 8 | 14 | `/web3/blockchainviz`, `/web3/cryptviz`, `/web3/solidityviz` |
| **Cybersecurity & Ethical Hacking** | 13 | 2 | 11 | `/security/websecurity`, `/security/authviz` |
| **Artificial Intelligence** | 101 | 4 | 97 | `/ai/aimathviz`, `/ai/ai-engineering-foundations`, `/ai/python-for-ai-engineering` |
| **Core Computer Science** | 18 | 9 | 9 | `/corecs/program-cosmos`, `/corecs/operating-systems`, `/corecs/dbms`, `/corecs/computer-networks-internals-tcpip` |
| **DevOps, Cloud & Engineering** | 16 | 5 | 11 | `/devops/gitcosmos`, `/devops/k8scosmos`, `/devops/cloudcosmos`, `/devops/loadbalancing` |
| **Advanced Engineering & Systems** | 18 | 8 | 10 | `/advanced/wasmcosmos`, `/advanced/xrcosmos`, `/advanced/systemdesignviz` |

The authoritative topic catalog is `src/data/topics.ts`. Engine-backed topics are registered in `src/data/engine-routes.ts`, and the three curriculum modules (`ai-engineering-foundations`, `python-for-ai-engineering`, `computer-networks-internals-tcpip`) are registered in `src/lib/module-registry.ts`.

### Catalog cleanup and redirects

The fullstack catalog was consolidated from 30 to 24 topics. Six retired fullstack topics redirect permanently (308) to their closest replacements: `state-management-data-fetching`, `forms-validation`, `background-jobs`, `fullstack-architecture`, `ai-integration`, and `product-integrations`. Remaining catalog cleanup proposals for other domains are documented in [docs/audits/2026-12-17-topic-catalog-audit.md](./docs/audits/2026-12-17-topic-catalog-audit.md).

## Guided Topic Page Standard

Every rebuilt live topic follows the same learning flow, documented in [docs/audits/2026-12-17-webprotocols-audit.md](./docs/audits/2026-12-17-webprotocols-audit.md):

1. **The big idea** — plain-English explanation before jargon.
2. **What you will learn** — concrete objectives.
3. **Simple analogy** — an everyday mental model.
4. **Try it yourself** — a topic-specific interactive lab or sandbox.
5. **Syntax and worked examples** — copyable code with explanations.
6. **Concept sections** — deeper detail with headings and examples.
7. **Check your understanding** — quick questions with instant feedback that gate completion.
8. **Key terms** — vocabulary in plain words.
9. **Common mistakes and go deeper** — pitfalls plus primary specs/docs.
10. **Notes, related topics, discussion, and prev/next navigation** — sticky table of contents on desktop, single-column reading on mobile.

Rebuilt flagship engines:

- **Web Protocols** (`/fullstack/webprotocols`): 23 modules, lesson-specific labs, 135 practice questions, protocol playground, mastery sync.
- **HTML & Accessibility** (`/fullstack/html-cosmos`): 55 concepts, per-lesson live sandbox, box-model visualizer, 50 challenges, and six starter accessibility checks in the playground.
- **CSS Visualizer** (`/fullstack/css-cosmos`): 41 concepts across 9 tracks (selectors, layout, values, visual styling, typography, responsive, motion, engine internals), per-lesson HTML/CSS sandbox, quick-check completion tracking, 100 challenges, and the CSS Tinker Lab with lesson-draft handoff.
- **JavaScript Visualizer** (`/fullstack/jsviz`): 100 concepts across 10 modules on a unified guided reader, live JavaScript sandbox with console output, 10-question knowledge checks per concept, migrated `jsviz:concepts:v1` progress, and 50 practice challenges.

## Product Features

- Browse and search the full 252-topic catalog by domain, status, and keyword.
- Open canonical topic pages at `/[domain]/[topicSlug]`.
- Distinguish live engines from `coming-soon` topics with blueprint pages.
- Choose light or dark theme; preference persists locally and defaults to dark.
- Track completion, bookmarks, notes, and visited topics locally in the browser.
- Use the learning OS: calibration, Skill Atlas, Guided Tutor, revision, mastery review, and roadmap tools.
- Practice with interactive labs, inline quick checks, and topic practice arenas.
- Optional Google OAuth or passwordless email accounts sync learning state across devices.

## Architecture

```text
src/app/
  Next.js App Router pages, engine catch-all routes, API routes, sitemap

src/data/
  domains.ts        Domain metadata
  topics.ts         252-topic catalog (status, slug, canonicalPath, metadata)
  engine-routes.ts  54 topicSlug -> engineDir mappings used by next.config.ts
  topic-meta.ts     difficulty, minutes, tags, prerequisites, related topics

src/lib/
  module-registry.ts  Registered multi-view curriculum modules
  local-learning.ts   Local-first completion, bookmarks, notes, visits
  mastery.ts          Spaced-repetition review queue

src/components/
  Navbar, Footer, GlobalSearch, EngineWayfinder, TutorDock

src/components/learning/
  Shared learning UI: LessonToc, LessonCodeBlock, LessonStudyPanel,
  TopicActionBar, TopicNotes, RelatedTopics, TopicComments, and more

src/components/visualizers/
  Native visualizer engines (webprotocolsviz, htmlviz, jsviz, reactcosmos, etc.)

db/
  auth.sql            Optional Google OAuth + passwordless account and progress sync schema

public/
  robots.txt, llms.txt, static assets (sitemap is generated by src/app/sitemap.ts)
```

### Data model

Each topic is modeled with:

```ts
type Topic = {
  catalogId: number;          // internal catalog id; never used in URLs
  name: string;
  domain: DomainKey;
  crossListedDomains?: DomainKey[];
  shortDescription: string;
  slug: string;               // stable public topicSlug
  status: 'coming-soon' | 'active';
  canonicalPath: string;      // /<domain>/<slug>
  difficulty: TopicDifficulty;
  estimatedMinutes: number;
  tags: string[];
  prerequisites: string[];
  related: string[];
};
```

To publish a new live topic:

1. Add or update the topic in `src/data/topics.ts`.
2. Set `status: 'active'`; `canonicalPath` is derived automatically.
3. For an absorbed engine, add its mapping to `src/data/engine-routes.ts`.
4. The home page, domain page, counts, badges, search, sitemap, and launch links update from the same data source.

To absorb an engine natively:

1. Place source components in `src/components/visualizers/<engineDir>/`.
2. Create the engine route at `src/app/<enginePath>/[[...slug]]/page.tsx` and mount it through `Layout`.
3. Provide `generateStaticParams()` returning all sub-routes for SSG.
4. Add `{ domain, topicSlug, engineDir }` to `src/data/engine-routes.ts`; the canonical URL and rewrites are generated automatically.
5. Write an audit doc and add Vitest + Playwright + axe coverage, including 390px mobile checks.

## Routing And Deployment

CSCosmos uses the Next.js App Router. The public URL is always the canonical topic URL `/[domain]/[topicSlug]`. Each engine-backed canonical URL is rewritten to its engine implementation at `/<enginePath>/[[...slug]]` (54 engine paths today); module-backed topics are served directly by the universal route.

- `/` — Home page
- `/topics` — Full topic catalog
- `/about` — About page
- `/fullstack`, `/ai`, `/dsa`, etc. — Domain-specific topic lists
- `/[domain]/[topicSlug]` — Canonical topic URL
- `/[domain]/[topicSlug]/[[...segments]]` — Module lessons/labs/problems or coming-soon blueprint
- `/fullstack/webprotocols` — Web Protocols engine (lessons at `/topics/[id]`, `/playground`, `/problems`)
- `/fullstack/html-cosmos` — HTML & Accessibility engine (lessons at `/learn/[id]`, `/playground`, `/problems`)
- `/fullstack/css-cosmos` — CSS Visualizer engine (lessons at `/topics/[slug]`, `/concepts`, `/lab`, `/problems`)
- `/fullstack/jsviz` — JavaScript Visualizer engine (lessons at `/topic/[id]`, `/learn`, `/playground`, `/practice`, `/problem/[id]`)
- `/atlas`, `/calibrate`, `/tutor`, `/revision`, `/roadmap`, `/mastery`, `/review`, `/progress`, `/notes`, `/bookmarks` — Learning OS
- `/interview`, `/interview/[category]`, `/interview/[category]/[questionSlug]` — Interview Prep
- `/learn/[topicSlug]` — Permanent redirect alias to the canonical topic URL
- `/embed/topic/[topicSlug]` — Chrome-free visualizer embed
- `/<enginePath>/[[...slug]]` — Engine implementation route

Most routes are statically pre-rendered at build time via `generateStaticParams()`; catalog topic landings and module views render on demand and are cached by the platform.

## SEO And AI Discovery

- Server-rendered HTML for all pages via Next.js App Router/SSG.
- Per-page title, description, canonical URL, robots metadata, OpenGraph, and Twitter metadata.
- `public/robots.txt` and `public/llms.txt`.
- A generated sitemap at `src/app/sitemap.ts` (served as `/sitemap.xml`; there is no static file). Last build generated 4,851 URLs via `scripts/generate-sitemap.mjs`.

## Accounts And Sync

Progress, bookmarks, notes, and streaks are local-first. Optional Google or passwordless email accounts sync them across devices.

1. Use any Postgres free tier (for example Neon Free) and set `DATABASE_URL` (and `DATABASE_SSL=disable` locally if needed).
2. Run [`db/auth.sql`](./db/auth.sql) — includes `cscosmos_users.google_sub` for Google account linking.
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to enable **Continue with Google**. In Google Auth Platform, add the authorized redirect URI `https://cscosmos.vercel.app/api/auth/google/callback` (and `http://localhost:3000/api/auth/google/callback` for local development). `GOOGLE_REDIRECT_URI` optionally overrides the derived callback URL.
4. Optional email magic links additionally need `RESEND_API_KEY`, `ALERT_FROM_EMAIL`, and `NEXT_PUBLIC_SITE_URL`.
5. Sign in at `/login`; push or pull state from `/progress`.

Google sign-in uses OAuth 2.0 Authorization Code + PKCE + state cookie and requires a verified Google email. If these variables are missing, the rest of the site works and the login page states that account sign-in is not configured yet.

## Tech Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS
- Radix UI
- Framer Motion
- Lucide React
- Monaco Editor
- Anime.js / D3.js
- Vitest + Playwright + axe-core
- Vercel

## Getting Started

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` when you need local environment overrides. Google Analytics is opt-in and only initializes in production when `NEXT_PUBLIC_GA_MEASUREMENT_ID` contains a valid GA4 measurement ID.

Visit `http://localhost:3000`.

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm test
npm run bundle:check
npm run test:e2e
npm run test:e2e:ci
npm run deploy:prune
npm run deploy:prune:team
npm run storage:check
```

- `npm test` runs the Vitest suite (1,113 tests across 82 files).
- `npm run test:e2e` builds the app and runs Playwright against the production server on its configured test port; `npm run test:e2e:ci` runs the same suite without rebuilding.
- `npm run bundle:check` verifies the gzipped JS chunk budgets after a build.
- `npm run deploy:prune` keeps the 3 newest CSCosmos deployments and removes older ones that do not hold an active alias. `npm run deploy:prune:team` prunes across team projects.
- `npm run storage:check` compares current Deployment Storage and Functions Storage with the peak recorded during the current usage window.

## Tradeoffs

- Next.js App Router provides SSG and SEO out of the box but adds build complexity compared with a plain SPA.
- The topic catalog lives in TypeScript for simplicity; a larger catalog could move to MDX, JSON, a CMS, or a database.
- Absorbing engines natively keeps the user experience seamless but enlarges the repository.
- All absorbed engines share one deployment pipeline and one SEO surface.
- Local-first progress works without accounts; cross-device sync requires optional Postgres and email configuration.

## Roadmap

- Port the guided lesson standard to the next live fullstack topics: React Visualizer, Node.js Runtime, and SQL Visualizer.
- Polish remaining JSViz playground/problem contrast, add curated content overrides for a few loosely mapped JS concepts, and review generated quiz wording.
- Continue catalog cleanup and metadata repair for planned topics in AI, DSA, Web3, DevOps, Security, and Advanced Systems (proposal documented in the catalog audit).
- Complete the topic-catalog audit follow-ups and refresh legacy engine shells to Lumen tokens.
- Connect optional Neon-backed progress sync once account usage justifies it.
- Measure production Core Web Vitals on flagship topic pages.

## Contributing

PRs and issues are welcome.

To add or update an engine:

1. Edit `src/data/topics.ts`.
2. Set `status: 'active'` for live topics.
3. Add the topic-to-engine mapping in `src/data/engine-routes.ts`.
4. Add tests (Vitest, Playwright, axe) and run `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`, and `npm run bundle:check` before submitting.

# AGENTS.md — Instructions for AI Coding Assistants

Welcome agent! This file defines the guidelines, architecture conventions, and verification steps for working on the **CSCosmos** codebase.

---

## 📌 Project Overview
- **Repository**: CSCosmos (Computer Science Learning & Visualizer Hub)
- **Tech Stack**: Next.js 16 (App Router), TypeScript, React 19, Tailwind CSS, Radix UI, Lucide Icons, Framer Motion, Monaco Editor, Anime.js, D3.js.
- **Main Goal**: Maintain 53 live computer science topics (50 absorbed engines + 3 curriculum modules) as native Next.js routes within CSCosmos, with full dark/light theme support, SSG pre-rendering, and seamless client-side routing. Another 205 catalog topics are `coming-soon`; 21 of those are retired engines awaiting a from-scratch rebuild.

---

## 🎨 Admin & Design Preferences
- **"Admin" means the human owner of this repository (the user)** — not a user role, account type, or dashboard.
- Admin explicitly loves the current dark/night theme UI/UX and called it their favourite night theme. Preserve the current Lumen dark-first design and keep building on it; do not replace or regress it unless Admin explicitly asks.
- Keep the light theme supported, and keep the solid-accent, no-color-gradient visual direction.
- **Never use color gradients anywhere in the site.** Do not add CSS gradient fills, gradient text, gradient overlays, mesh gradients, gradient borders/buttons/cards, or SVG gradients (`linear-gradient()`, `radial-gradient()`, `conic-gradient()`, `bg-gradient-*`, `<linearGradient>`, `<radialGradient>`, etc.). Use solid theme tokens, flat surfaces, borders, and — when a pattern is needed — plain SVG line/dot patterns instead. If you are editing a component that already contains a gradient, replace it with a solid/pattern treatment rather than adding another one.
- For future database-backed work, Admin has authorized using their Neon database connected to this Vercel project (via `DATABASE_URL` / `DATABASE_SSL`). Prefer the existing `src/lib/db.ts` pool; local-first features should still degrade gracefully when the database is not configured.

---

## 📂 Key File Locations

| Path | Purpose |
| :--- | :--- |
| [`src/data/topics.ts`](file:///home/subhajit/project/cscosmos/src/data/topics.ts) | Authoritative topic list (id, name, domain, slug, status, canonicalPath) |
| [`src/data/engine-routes.ts`](file:///home/subhajit/project/cscosmos/src/data/engine-routes.ts) | Authoritative topicSlug ↔ engineDir ↔ engine path mapping |
| [`src/lib/module-registry.ts`](file:///home/subhajit/project/cscosmos/src/lib/module-registry.ts) | Registered multi-view curriculum modules |
| [`src/data/domains.ts`](file:///home/subhajit/project/cscosmos/src/data/domains.ts) | 8 CS domain definitions, routes, icons & color accents |
| [`src/app/`](file:///home/subhajit/project/cscosmos/src/app) | App Router pages & catch-all routes for absorbed visualizers |
| [`src/components/visualizers/`](file:///home/subhajit/project/cscosmos/src/components/visualizers) | Native visualizer engine implementations (`jsviz`, `cssviz`, etc.) |
| [`PROJECT_CONTEXT.md`](file:///home/subhajit/project/cscosmos/PROJECT_CONTEXT.md) | Progress blueprint of absorbed sites & upcoming roadmap |

---

## 🛠️ Architecture Rules & Conventions

### 1. SSR & SSG Pre-Rendering Safety
- Next.js pre-renders routes on the server during build.
- **NEVER** reference `window`, `document`, or browser animation APIs (`anime.js`, `canvas`, `Monaco`) directly in module top-level scope.
- Wrap browser-only side effects in `useEffect` or check `if (typeof window === 'undefined') return;`.

### 2. Layout & Theme Consistency
- All pages and visualizers MUST support both **Light Mode** and **Dark Mode**.
- Use Tailwind dark variants (`dark:bg-slate-900`, `dark:text-slate-100`) or theme CSS variables (`bg-background text-foreground`).
- Ensure high text contrast ratio in both themes.

### 3. Absorbing Engines
When integrating a new standalone visualizer engine:
1. Place source components in `src/components/visualizers/<engineDir>/`.
2. Create the engine route in `src/app/<enginePath>/[[...slug]]/page.tsx`, mounting it through `EngineMount.tsx`.
3. Provide `generateStaticParams()` returning all sub-routes to enable static pre-rendering.
4. Add `{ domain, topicSlug, engineDir }` to `src/data/engine-routes.ts`.
5. In `src/data/topics.ts`, set the matching `topicSlug` to `status: 'active'`.

### 4. Visual Identity & Original Layout Preservation
- When absorbing an external engine, preserve its original layout structure, color branding, typography, interactive components, and content to maintain exact experience and design parity with the independent standalone engine.
- Seamlessly integrate the site's styling with CSCosmos theme controls (supporting both Light and Dark modes).

### 5. Naming Conventions — Use These Terms Exactly

| Term | Meaning |
| :--- | :--- |
| `topicSlug` / `slug` | Stable public topic identifier; used in URLs, storage, analytics, API |
| `engineDir` | Folder under `src/components/visualizers/` |
| `enginePath` | Top-level engine route segment (currently equal to `topicSlug`) |
| `canonicalPath` | Public topic URL: `/[domain]/[topicSlug]` |
| `module` | Multi-view curriculum package registered in `src/lib/module-registry.ts` |
| `subtopicSlug` | Section slug inside a curriculum module |
| `crossListedDomains` | Extra domains a topic appears under (not URL aliases) |
| `EngineMount` | The thin client component that mounts an engine for a route |

Rules:

- Never call a string slug `id`. Reserve `id` for numeric catalog identifiers.
- Never call `TopicModule.topicSlug` an id.
- Use `EngineRoute` in `src/data/engine-routes.ts` as the only topic↔engine mapping.
- Route wrappers are named `EngineMount.tsx`, not `RouteClientShell` or `*ClientPage`.
- Keep public URLs canonical: `/[domain]/[topicSlug]`; engine paths are implementation details.
- If an engine directory must differ from its topic slug, update `engineDir` in `engine-routes.ts` and add the route in `src/app/<enginePath>/[[...slug]]/`.

### 6. Topic Uniqueness — Never Standardize
- **Every topic MUST have its own unique page set, learning method, interactions, and tools. Sameness across topics is a bug, not a virtue.**
- Do NOT force a shared template onto every topic (no mandatory `/path`, `/playground`, `/exercises`, `/about` for all). A `programviz`-style linear lesson path, an `htmlviz`-style editor + auto-graded problems, a `cssviz`-style slider-lab arena, and a `websecureviz`-style attack simulation are all correct — *because they differ*.
- Each CS subject has a native way of being understood: CPU cycles want step-through animations, CSS wants tweakable labs, security wants live attack simulations, HTTP wants request/response playgrounds. Let the subject dictate the pages and the pedagogy.
- The only thing every topic shares is the **core goal**: explaining its core subject better than a wall of text. Every page, tool, and interaction a topic ships must earn its place by serving that explanation — never by matching another topic's sitemap.
- Reuse infrastructure only where it is invisible (routing pattern, theming, SSG safety, progress persistence). Keep every visible experience distinct to its subject.
- When adding a new topic: study what the *subject* needs, then invent pages/tools for it freely. When improving an existing topic: deepen its own approach — do not copy features from sibling topics unless the subject itself calls for it.

---

## 🧪 Verification Commands

Before ending any task or declaring completion, ALWAYS run:

```bash
# 1. Check for TypeScript or ESLint errors
npm run lint

# 2. Verify static build and SSG pre-rendering
npm run build

# 3. Run the focused Playwright smoke suite
npm run test:e2e
```

---

## 🔗 Related Documentation
- [`docs/NAMING.md`](file:///home/subhajit/project/cscosmos/docs/NAMING.md)
- [`README.md`](file:///home/subhajit/project/cscosmos/README.md)
- [`PROJECT_CONTEXT.md`](file:///home/subhajit/project/cscosmos/PROJECT_CONTEXT.md)
- [`goal.json`](file:///home/subhajit/project/cscosmos/goal.json)

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

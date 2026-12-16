# CSCosmos — Full Stack Domain Audit

**Date:** 2026-12-02
**Target:** `/home/subhajit/project/cscosmos`
**Commit audited:** `6b724ba` (`fix(itviz): replace generated essays with compact exam notes`, 2026-11-27)
**Mode:** read-only — no application code, database, or deployment was changed.

**Scope:** the 35 topics visible in the Full Stack domain — 30 owned topics (18 active, 12 coming-soon) plus 5 cross-listed topics (4 active, 1 coming-soon). The 22 active engines produce **1,747 pre-rendered pages**.

This is a fresh audit, not a re-statement of [the 2026-10-18 full-stack audit](./2026-10-18-fullstack-topics-audit.md). Where the earlier findings were fixed, that is recorded; where a previously closed class has reappeared, it is called out.

---

## 1. Bottom line

The catalog and routing layer is healthy. The **content-discovery and route-hygiene layer is not**:

- **22/22 active canonical homes return 200 and have an `<h1>`.**
- A crawl of ~1,800 same-origin URLs from those homes found **0 broken links**.
- `npm run lint` = 0 errors / 92 warnings; `npm test` = 34 files / 215 tests; `npm run build` = exit 0 / 4,758 pages; `npm run test:e2e:ci` = 75 tests.
- **18 of 22 active engines** — **1,590 of 1,747 pages** — have the generic `CSCosmos - Computer Science Learning Hub` title and **no canonical URL**. Even the `/fullstack` hub and `/topics` have the same gap.
- **1,590 pages** is 91% of the active fullstack surface.
- Two engines throw a production React hydration error (`#418`): `jsviz` and `apiviz`.
- **138 duplicate pages** beyond the retained originals (CSS 41, Git 95, AuthViz 2), most with no canonical.
- Four engines return **200 soft 404s** for unknown subroutes (`gitcosmos`, `html-cosmos`, `jsviz`, `tsviz`).
- Content overclaims remain in `html-cosmos`, `rustviz`, and the coming-soon template.

**Verdict:** the fullstack domain is **broad, mostly executable, and structurally sound**, but its **public metadata and route hygiene are below the quality of its engines**. Fix the metadata/canonical layer first; it is the cheapest change with the largest surface.

| Severity | Count | What it means here |
|:--|:--|:--|
| **High** | 1 | Missing titles/canonical across 91% of the surface, including the domain hub |
| **Medium** | 6 | Duplicate aliases, hydration errors, soft 404s, false WCAG/compiler claims, generic Vue topic bodies, forgiving completion on planned topics |
| **Low** | 6 | Internal 308 links, generated JS filler, template descriptions/docs drift, unnamed controls, simulated benchmark label, test coverage |
| **Info** | 1 | Positive verification and intentional code-execution sandboxes |

---

## 2. Verification evidence

| Check | Result |
|:--|:--|
| `npm run lint` | **0 errors**, 92 warnings (all `no-explicit-any`) |
| `npm test` | **34 files, 215 tests passed** |
| `npm run build` | **exit 0**, **4,758** static pages generated |
| `npm run test:e2e:ci` | **75 tests passed** (10 spec files) |
| Active fullstack homes | **22/22 HTTP 200**, all have an `<h1>` |
| Fullstack engine pages | **1,747** across 22 active engines |
| Internal-link crawl | **~1,800 URLs**, **0 broken links** (capped per engine) |
| Generic title / no canonical | **1,590 pages** across **18 engines**; only 4 engines are complete |
| Duplicate content | CSS **41 pairs**, Git **95 duplicate pages**, AuthViz **3 aliases** |
| Hydration errors | `jsviz` (`#418` args[]=HTML), `apiviz` (`#418` args[]=text) |
| Soft 404s | `gitcosmos`, `html-cosmos`, `jsviz`, `tsviz` return 200 for unknown subroutes |
| Fullstack hub | 35/35 topic links resolve; hub itself has generic title and no canonical |
| Coming-soon pages | 13/13 render honest in-development pages; all 13 expose “Mark complete”; all 13 carry the 4-view overclaim |
| Existing E2E coverage | 4 of 22 active fullstack engines (CSS, SQL, Mongo, Web Protocols) |
| Unit-test coverage | 6 of 22 active engines have a test file; 16 do not |

The runtime checks used the production build on `127.0.0.1:3100`; no production data or deployment was touched.

---

## 3. Findings

### F-01 — 91% of the fullstack surface has a generic title and no canonical (High)

**Evidence**

- Only **4 of 22** active engines have both a page-specific title and a canonical URL:
  - `webprotocols` (21 pages)
  - `sqlcosmos` (58 pages)
  - `mongocosmos` (59 pages)
  - `websecurity` (19 pages)
- The other **18 engines** — `html-cosmos`, `css-cosmos`, `jsviz`, `tsviz`, `browseruniverse`, `reactcosmos`, `nextjscosmos`, `nodecosmos`, `apiviz`, `vuecosmos`, `sveltecosmos`, `tailwindcosmos`, `golangviz`, `rustviz`, `fastapicosmos`, `authviz`, `dockercosmos`, `gitcosmos` — emit the root title `CSCosmos - Computer Science Learning Hub` on **every** page and no `<link rel="canonical">`.
- This is **1,590 of 1,747** active fullstack engine pages.
- The **`/fullstack` domain hub** itself has the same generic title and no canonical, as do the other seven `/[domain]` hubs and `/topics`.
- Coming-soon topics have a specific `<title>` but still no canonical.
- [`README.md`](../../README.md) line 161 claims “Proper title, description, canonical URL, robots metadata, OpenGraph, and Twitter metadata.” That is true for the four engines above and not for the rest.

**Why it matters**

This is a content platform whose discovery depends on search and AI crawlers. A canonical topic URL that renders a generic title gives search engines no subject signal, and the absence of a canonical leaves every engine alias and subroute to compete with itself. It is also the first thing a user sees in a browser tab or search result.

**Fix**

1. Add `generateMetadata` to `src/app/[domain]/page.tsx` and a metadata-capable wrapper for `/topics` (move the interactive page into a client child).
2. Add a shared engine-metadata helper and call it from each engine route’s `generateMetadata`:
   - title: the topic/concept/problem title + engine name;
   - description: the authored summary or first sentence;
   - `alternates.canonical`: the canonical `/[domain]/[topicSlug]` path (and the specific concept/problem path where one exists);
   - OpenGraph/Twitter mirrors.
3. Add a route test that asserts a non-generic `<title>` and a canonical on every active fullstack canonical page.

The four complete engines are the pattern to copy. `webprotocols`, `sqlcosmos`, and `mongocosmos` already derive metadata from their data; `websecurity` does the same through `pageMetadata()`.

**Confidence:** verified in the built HTML and in live responses.

---

### F-02 — Duplicate route aliases with no canonical (Medium)

**Evidence**

| Engine | Duplicate routes | Page count | Canonical? |
|:--|:--|:--|:--|
| `css-cosmos` | `/<topic>` and `/topics/<topic>` | 41 pairs (82 pages) | No |
| `gitcosmos` | `/<concept>`, `/concepts/<concept>`, `/learn/<concept>`, `/topic/<concept>` | 31 concepts × 4 aliases + base routes = 128 pages; **95 duplicate pages** | No |
| `authviz` | `/lab`, `/playground`, `/simulation` | 3 copies; **2 duplicate pages** | No |

- [`src/app/css-cosmos/[[...slug]]/page.tsx`](../../src/app/css-cosmos/%5B%5B...slug%5D%5D/page.tsx) lines 14–24 generate both `topics/<path>` and `<path>` for every topic.
- [`src/app/gitcosmos/[[...slug]]/page.tsx`](../../src/app/gitcosmos/%5B%5B...slug%5D%5D/page.tsx) lines 21–26 push four params per concept.
- [`src/app/authviz/[[...slug]]/page.tsx`](../../src/app/authviz/%5B%5B...slug%5D%5D/page.tsx) lines 23–25 generate `lab`, `playground`, and `simulation`; line 60 renders the same `Lab` component for all three.
- `websecurity` does this correctly: its `/exercises` and `/simulations` aliases carry canonical URLs (13 unique canonicals across 19 pages).

**Why it matters**

Duplicate pages with no canonical split search signals and inflate the static build. Git’s four-way alias is the largest offender: 31 concepts become 124 URLs.

**Fix**

- Keep one canonical subroute per engine (`/topics/<slug>` for CSS, `/concepts/<id>` for Git), and 308 the others to it; or add a canonical link to every alias.
- Remove the alias `generateStaticParams()` entries once redirects exist.
- Add a test that every prerendered engine page has a unique canonical and no duplicate visible-text hash.

---

### F-03 — React hydration errors on `jsviz` and `apiviz` (Medium)

**Evidence**

Playwright against the production build reports:

```
/fullstack/jsviz   Error: Minified React error #418 (args[]=HTML)
/fullstack/apiviz  Error: Minified React error #418 (args[]=text)
```

The root cause is visible in the server HTML:

- On `/fullstack/jsviz`, the server-rendered navbar marks **HOME active** and includes the `<span>` underline; after hydration the client path is `/fullstack/jsviz`, so `isActive('/jsviz')` is false and the underline is removed. See [`jsviz/components/Navbar.jsx`](../../src/components/visualizers/jsviz/components/Navbar.jsx) lines 11, 22–25.
- On `/fullstack/apiviz`, the server breadcrumb says **`OVERVIEW`**; after hydration it says **`fullstack`**. See [`apiviz/components/Layout.tsx`](../../src/components/visualizers/apiviz/components/Layout.tsx) lines 17, 114.

`usePathname()` returns the rewritten engine path (`/jsviz`, `/apiviz`) during the server render, but the browser path (`/fullstack/jsviz`, `/fullstack/apiviz`) on the client. The canonical rewrite is the trigger. Other engines mostly change only a class name when this happens, which React can patch; these two change structure/text, which forces a full hydration recovery.

**Fix**

- Pass the canonical path into the nav/layout from the server page, or normalize both values before comparing.
- A minimal normalization for fullstack is `pathname.replace(/^\/fullstack(?=\/|$)/, '')`, but cross-listed engines need their canonical domain (`/security`, `/devops`) too; a `basePath` prop is safer.
- Add a Playwright smoke assertion that `/fullstack/jsviz` and `/fullstack/apiviz` produce no `pageerror` and no hydration warning.

---

### F-04 — Unknown subroutes return 200 soft 404s (Medium)

**Evidence**

| URL | Status | Result |
|:--|:--|:--|
| `/fullstack/gitcosmos/not-a-concept` | 200 | “Concept not found” |
| `/fullstack/html-cosmos/learn/not-a-tag` | 200 | falls back to the `<html>` topic |
| `/fullstack/jsviz/topic/not-a-topic` | 200 | “TOPIC NOT FOUND” UI |
| `/fullstack/tsviz/concepts/not-a-topic` | 200 | “Topic not found” UI |
| `/fullstack/css-cosmos/not-a-topic` | 404 | correct |
| `/fullstack/authviz/not-a-topic` | 404 | correct |

- Git: [`EngineMount.tsx`](../../src/app/gitcosmos/%5B%5B...slug%5D%5D/EngineMount.tsx) lines 35–36 fall back to `TopicPage` for any first segment; [`ConceptPage.jsx`](../../src/components/visualizers/gitcosmos/pages/ConceptPage.jsx) line 24 renders “Concept not found” instead of calling `notFound()`.
- HTML: [`TopicPage.jsx`](../../src/components/visualizers/htmlviz/features/concepts/TopicPage.jsx) line 19 falls back to the `html` tag.
- JS: [`Topic.jsx`](../../src/components/visualizers/jsviz/pages/Topic.jsx) lines 48–55 render the not-found UI without a 404.
- TS: [`Topic.tsx`](../../src/components/visualizers/tsviz/pages/Topic.tsx) lines 22–25 do the same.

**Why it matters**

Soft 404s create infinite indexable URL space, waste crawl budget, and tell users a page exists when it does not. The HTML fallback is particularly misleading: an unknown lesson silently shows a different lesson.

**Fix**

- In each route, validate the slug against the data and call `notFound()` before rendering.
- Remove the `|| htmlTags.find(t => t.id === 'html')` fallback.
- Add route tests for one unknown slug per engine.

---

### F-05 — HTML engine’s WCAG scanner and problem grader overclaim correctness (Medium)

**Evidence**

- [`htmlviz/features/compiler/A11yScanner.jsx`](../../src/components/visualizers/htmlviz/features/compiler/A11yScanner.jsx) lines 12–70 check five substrings: a doctype, `<html lang=`, `alt=` on `<img>`, the presence of **any** `<label>` in the document, and an `<h1>`. If none fail, line 104 says: “Your HTML code follows standard accessibility best practices (WCAG 2.2 compliant).”
- The label check is document-wide: one `<label>` satisfies every `<input>` in the document. `alt=""` is accepted as present. Attribute quoting, ARIA validity, heading order, focus order, contrast, and keyboard behavior are not checked.
- [`htmlviz/features/problems/ProblemSolver.jsx`](../../src/components/visualizers/htmlviz/features/problems/ProblemSolver.jsx) lines 33–45 grade with `code.includes(...)` or a regex, then say “Great job! Solution is correct.”
- The engine’s home page calls this an “automated WCAG accessibility scanner” and “auto-evaluated problems with real-time test assertions” ([`Home.jsx`](../../src/components/visualizers/htmlviz/features/home/Home.jsx) lines 72, 202, 280).

**Why it matters**

Accessibility is the subject of the engine. A tool that certifies WCAG 2.2 from five substring checks teaches a false standard. The problem grader can be passed with a comment containing the required string.

**Fix**

- Parse the editor HTML with `DOMParser` and check each input’s actual label association, each image’s alt semantics, heading order, etc.; or embed `axe-core` and run it against the preview document.
- Relabel the current scanner as a “quick heuristic” and remove the WCAG-compliance sentence until it is real.
- For problems, assert DOM structure and semantics, not raw source substrings; or label the check “contains the required markup” rather than “correct”.

---

### F-06 — Vuecosmos: 49 of 52 topic pages are generic fallbacks (Medium)

**Evidence**

- [`vuecosmos/data/topics.ts`](../../src/components/visualizers/vuecosmos/data/topics.ts) defines 52 topics but only **3** entries in `topicDetails`: `dependency-tracking`, `computed-properties`, and `virtual-dom`.
- [`vuecosmos/pages/Topic.tsx`](../../src/components/visualizers/vuecosmos/pages/Topic.tsx) line 10 falls back to `makeDetail(topic)` for the other 49.
- The fallback (lines ~96–105) gives every topic the same shape: “`{title}` is one piece of the larger Vue system…”, “works like a well-organized studio…”, and the same five generic steps.
- The built page for `slots` confirms the fallback copy; `dependency-tracking` shows the bespoke version.

**Why it matters**

The engine advertises 52 topics; 94% share the same explanatory body and analogy. The interactive visualizer changes, but the teaching text does not.

**Fix**

- Author `topicDetails` for the remaining 49 topics, or reduce the marketed topic count until they are written.
- Add a data test that every topic has a bespoke `definition`/`analogy`/`steps` entry (or explicitly marks itself as an overview).

---

### F-07 — RustViz claims live Rust compilation but the compiler is “Coming Soon” (Medium)

**Evidence**

- [`rustviz/pages/Lab.tsx`](../../src/components/visualizers/rustviz/pages/Lab.tsx) line 96: “Experiment with compiled Rust code live.”
- The `Code Sandbox` tab is explicitly “Coming Soon” (lines 70–75), and its panel (lines ~282–310) describes a **planned** WebAssembly compiler: “You will be able to write arbitrary Rust code…”. No compiler is present.
- The other lab tabs are simulations (ownership, borrow checker, lifetimes, smart pointers, channels), which are honest.

**Fix**

- Change the header to “Explore Rust’s memory model through simulations. A live compiler sandbox is planned.” Keep the future-tense roadmap text in the sandbox tab.

---

### F-08 — RustViz has 23 dead opacity utilities — the class the prior audit marked closed (Low/Medium)

**Evidence**

- A code scan finds **23 real class usages** of the form `bg-[var(--rust-*)]/NN`, `border-[var(--rust-*)]/NN`, and `text-[var(--rust-*)]/NN` in:
  - [`ConceptDetail.tsx`](../../src/components/visualizers/rustviz/pages/ConceptDetail.tsx) lines 140, 176, 234
  - [`Concepts.tsx`](../../src/components/visualizers/rustviz/pages/Concepts.tsx) lines 151, 184
  - [`Lab.tsx`](../../src/components/visualizers/rustviz/pages/Lab.tsx) lines 128, 144
  - [`VariablesAndMutabilityLesson.tsx`](../../src/components/visualizers/rustviz/components/lessons/VariablesAndMutabilityLesson.tsx) many sites
- A grep of the generated CSS for those utilities returns **0 rules** (Tailwind 3.4 does not emit opacity modifiers on bare `var()` colors).
- [`rustviz/styles.css`](../../src/components/visualizers/rustviz/styles.css) line 39 already documents the exact failure mode: “`border-[var(--rust-cyan)]/40` is not a valid v3 utility and emits no CSS at all.”
- The most visible consequence is the sticky lesson nav at `bg-[var(--rust-surface)]/90`, which has no background and relies on `backdrop-blur`.

**Why it matters**

The prior full-stack audit closed FS-03 (“dead CSS class family”) repo-wide. RustViz reintroduced the class in its own theme, so cards, borders, and the sticky nav lose their tint.

**Fix**

- Add pre-mixed tokens (`--rust-surface-2-40`, `--rust-border-60`, etc.) and drop the `/NN` suffix, as the earlier `xrcosmos` fix did.
- Or define the Tailwind colors with `hsl(var(--x) / <alpha-value>)` where the variables are HSL triples.
- Add a scripted check that every arbitrary `var()` opacity class used in `src/` emits at least one rule.

---

### F-09 — Coming-soon pages let users “Mark complete” and claim a 4-view pedagogy (Medium)

**Evidence**

- All 13 planned fullstack-visible topics render `TopicInDevelopment` through the universal route; the route still renders `TopicActionBar` ([`src/app/[domain]/[topicSlug]/[[...segments]]/page.tsx`](../../src/app/%5Bdomain%5D/%5BtopicSlug%5D/%5B%5B...segments%5D%5D/page.tsx) line 193).
- `TopicActionBar` exposes “Mark complete” with no status check ([`TopicActionBar.tsx`](../../src/components/learning/TopicActionBar.tsx) lines 98–106).
- The same page says “Every topic on CSCosmos is engineered from scratch using a dedicated 4-layer interactive pedagogy” ([`TopicInDevelopment.tsx`](../../src/components/TopicInDevelopment.tsx) line 82) and “Explore fully live topics equipped with the complete 4-view interactive experience” (lines ~170–172). Many live engines do not have four views; the statement is false for the current catalog.
- Because completion is stored as an arbitrary slug array and certificates count `completed.length`, ten planned topics can unlock a certificate without a lesson.

**Fix**

- Hide or relabel “Mark complete” on `coming-soon` topics (e.g. “Bookmark” / “Notify me”).
- Reword the blueprint as an **intended** architecture, not a current property of every topic.
- Server-validate completions against active catalog slugs before counting certificates (see the platform audit).

---

### F-10 — 18 of 22 active engines link to engine paths that 308-redirect (Low)

**Evidence**

The canonical URL is `/[domain]/[topicSlug]`; direct engine paths are 308-redirected by `next.config.ts` lines 113–126. Yet internal links still use the engine path on most engines:

| Engine | Engine-path links in built HTML | Canonical links |
|:--|--:|--:|
| `rustviz` | 5,839 | 0 |
| `nodecosmos` | 3,707 | 0 |
| `jsviz` | 1,378 | 0 |
| `golangviz` | 1,337 | 0 |
| `mongocosmos` | 945 | 0 |
| `vuecosmos` | 756 | 0 |
| `sqlcosmos` | 720 | 0 |
| `gitcosmos` | 426 | 0 |
| `tsviz` | 438 | 0 |
| `reactcosmos` | 450 | 0 |
| `nextjscosmos` | 409 | 0 |
| `dockercosmos` | 231 | 0 |
| `sveltecosmos` | 184 | 0 |
| `tailwindcosmos` | 163 | 0 |
| `browseruniverse` | 158 | 0 |
| `apiviz` | 120 | 0 |
| `fastapicosmos` | 107 | 0 |
| `html-cosmos` | 0 | 1,900 |
| `css-cosmos` | 0 | 3,565 |
| `websecurity` | 1 | 370 |
| `authviz` | 0 | 527 |
| `webprotocols` | 0 | 304 |

Each engine-path link costs a 308 before the canonical page renders. `webprotocols`, `html-cosmos`, `css-cosmos`, `websecurity`, and `authviz` show the correct pattern.

**Fix**

- Replace internal engine-path links with canonical `/[domain]/[topicSlug]` paths, or derive them from a server-provided `basePath`.
- This also removes a source of `usePathname()` mismatch (F-03).

---

### F-11 — JSViz’s 100 concepts carry 90 copies of the same generated filler (Low)

**Evidence**

- [`jsviz/data/topics/curriculum100Bank.js`](../../src/components/visualizers/jsviz/data/topics/curriculum100Bank.js) contains 90 entries with the same generated titles: “1. Core Usage: …”, “2. Defensive Handling & Edge Case”, “3. Production-grade pattern…”, “4. …”.
- The phrases `Core syntax and usage`, `Production-grade pattern for`, `Illustrates the fundamental invocation`, and `Shows how to write defensive` each occur **90 times**.
- `getTopicContent()` merges `CURRICULUM_EXTRA_EXAMPLES` into each topic ([`contents/index.js`](../../src/components/visualizers/jsviz/data/topics/contents/index.js) lines 116–150). The rendered concept pages for `numbers-ieee754…`, `bigint…`, and `truthy-falsy…` all contain the generic filler alongside their specialized content.

**Fix**

- Delete the generic bank or keep it only as a last-resort fallback; authored examples should win.
- Add a test that every one of the 100 concepts has at least one topic-specific example whose code contains the concept’s own identifier, not just `console.log('Concept N')`.

---

### F-12 — Generic descriptions and stale project metadata (Low)

**Evidence**

- [`src/data/topics.ts`](../../src/data/topics.ts) line 54 gives every topic `Interactive visualization and learning module for ${name}.` The fullstack hub and every topic card show this same template.
- [`IMPROVEMENTS.md`](../../IMPROVEMENTS.md) line 7 still lists replacing this as a P0 item.
- [`goal.json`](../../goal.json) line 28 says `fullstack.activeTopics: 32`; current is **18**. The file also still says 245 topics / 72 live / 70 engines / 2 modules, while the catalog has 258 / 53 / 50 / 3.
- [`public/llms.txt`](../../public/llms.txt) lines 10–12 still say 245 / 72.
- [`README.md`](../../README.md) line 161 claims full metadata for all pages; F-01 shows otherwise.

**Fix**

- Author one-line descriptions for the 22 active fullstack topics (and then the rest).
- Generate `goal.json`/`llms.txt` counts from `topics.ts`/`engine-routes.ts`, or assert them in a test.
- Reconcile the metadata claim with the current implementation.

---

### F-13 — Accessibility: unnamed icon-only controls and placeholder links (Low)

Playwright’s accessible-name scan on the 22 active home pages found:

- `html-cosmos` mobile menu button has no accessible name ([`htmlviz/components/layout/Navbar.jsx`](../../src/components/visualizers/htmlviz/components/layout/Navbar.jsx) lines 95–99).
- `jsviz` mobile menu button has no accessible name ([`jsviz/components/Navbar.jsx`](../../src/components/visualizers/jsviz/components/Navbar.jsx) lines 92–97); its footer social links are `href="#"` with icon-only content ([`Footer.jsx`](../../src/components/visualizers/jsviz/components/Footer.jsx) lines 32–38).
- `apiviz` sidebar toggle has no accessible name ([`apiviz/components/Layout.tsx`](../../src/components/visualizers/apiviz/components/Layout.tsx) lines 105–108).
- `reactcosmos` footer GitHub/Twitter links are icon-only; the Twitter link is `href="#"` ([`reactcosmos/components/layout/Footer.tsx`](../../src/components/visualizers/reactcosmos/components/layout/Footer.tsx) lines 22–26).

All 22 homes have an `<h1>`, the global skip link is present, and theme toggles worked in the sample. No full axe/Lighthouse audit was run.

**Fix**

- Add `aria-label` to icon-only buttons and links; replace `href="#"` with real destinations or remove the icons.
- Add an axe smoke test for the 22 homes.

---

### F-14 — FastAPI’s “Execute” benchmark is a timer simulation (Low)

**Evidence**

- [`fastapicosmos/pages/AsyncLab.tsx`](../../src/components/visualizers/fastapicosmos/pages/AsyncLab.tsx) lines 13–59 implement `runBenchmark` entirely with `setTimeout`/`setInterval`; there is no fetch or server call.
- The button at lines 171–177 says “Execute {taskCount} Concurrent Requests” / “Running Benchmark…”.
- The intro copy says “Simulate 20 concurrent I/O-bound requests,” which is honest; the control label is not.
- The home hero says “50,000+ Req/Sec.” with no measurement or citation ([`Home.tsx`](../../src/components/visualizers/fastapicosmos/pages/Home.tsx) lines 60–62).

**Fix**

- Rename the control to “Run simulation” and the badge to “AsyncIO timing model”; keep the educational timing behavior.
- Either cite the throughput claim or soften it to “designed for high-concurrency workloads.”

---

### F-15 — Test coverage is concentrated in data/algorithms, not fullstack routes (Low)

**Evidence**

- E2E covers only 4 of 22 active fullstack engines: `css-cosmos`, `sqlcosmos`, `mongocosmos`, `webprotocols`.
- 16 of 22 active engines have no unit test file at all (`html`, `js`, `ts`, `browser`, `react`, `next`, `node`, `api`, `vue`, `svelte`, `tailwind`, `go`, `fastapi`, `websecurity`, `docker`, `git`).
- There is no test for titles, canonicals, duplicate aliases, soft 404s, or the HTML A11y scanner’s claims.
- `npm test` currently passes 215 tests; `npm run test:e2e:ci` passes 75 tests. The bugs in F-01–F-04 are invisible to both.

**Fix**

- Add a route/metadata test that walks every active topic and asserts: 200, unique title, canonical, `<h1>`, no duplicate visible-text hash.
- Add one E2E smoke per engine (home + primary interaction) or a parametrized shell test.
- Add a DOM-based test for the HTML problem grader and A11y scanner once they are real.

---

## 4. Per-engine matrix

### Active engines (22)

| Engine | Pages | Metadata | Route hygiene | Content / interaction | Verdict |
|:--|--:|:--|:--|:--|:--|
| `webprotocols` | 21 | ✅ title + canonical | clean | 18 authored lessons; real protocol visualizers | **Solid** |
| `html-cosmos` | 109 | ❌ generic / no canonical | soft 404 on unknown learn id | real iframe playground; WCAG scanner overclaims; substring grader | **Needs work** |
| `css-cosmos` | 185 | ❌ generic / no canonical | 41 duplicate alias pairs | real editor; specificity tests; 100 problems | **Needs work** |
| `jsviz` | 154 | ❌ generic / no canonical | soft 404; hydration #418 | real JS execution; 90/100 generic extra examples | **Needs work** |
| `tsviz` | 74 | ❌ generic / no canonical | soft 404 | real TS transpile + JS execution | **Needs work** |
| `browseruniverse` | 18 | ❌ generic / no canonical | clean | real sandboxed iframe; deliberate `allow-same-origin` toggle | **Needs work** |
| `reactcosmos` | 38 | ❌ generic / no canonical | clean | honest “Animate Update”; per-topic takeaways | **Needs work** |
| `nextjscosmos` | 38 | ❌ generic / no canonical | clean | honest “Replay Walkthrough”; 35 concepts | **Needs work** |
| `nodecosmos` | 290 | ❌ generic / no canonical | clean | honest “Show Preset Trace”; 280 concepts | **Needs work** |
| `apiviz` | 18 | ❌ generic / no canonical | hydration #418 | mock API engine; locked topics handled honestly | **Needs work** |
| `sqlcosmos` | 58 | ✅ title + canonical | clean | real subset SQL evaluator; tests | **Solid** |
| `mongocosmos` | 59 | ✅ title + canonical | clean | real subset MQL evaluator; per-topic visualizers | **Solid** |
| `vuecosmos` | 55 | ❌ generic / no canonical | clean | 49/52 topic bodies are generic fallbacks | **Needs work** |
| `sveltecosmos` | 15 | ❌ generic / no canonical | clean | fixed read-only compiler walkthrough, honestly labeled | **Needs work** |
| `tailwindcosmos` | 13 | ❌ generic / no canonical | clean | build-time CSS limitation disclosed | **Needs work** |
| `golangviz` | 76 | ❌ generic / no canonical | clean | preset walkthrough, honestly labeled | **Needs work** |
| `rustviz` | 312 | ❌ generic / no canonical | clean | false live-compiler claim; 23 dead opacity utilities | **Needs work** |
| `fastapicosmos` | 9 | ❌ generic / no canonical | clean | timer simulation labeled “Execute”; 50k claim | **Needs work** |
| `websecurity` | 19 | ✅ title + canonical | aliases canonicalized | real security labs; intentional XSS sandbox | **Solid** |
| `authviz` | 42 | ❌ generic / no canonical | 3 lab aliases | strong content; duplicate lab routes | **Needs work** |
| `dockercosmos` | 16 | ❌ generic / no canonical | clean | counts derive from data; engine-path links | **Needs work** |
| `gitcosmos` | 128 | ❌ generic / no canonical | 4 aliases/concept, soft 404 | 31 concepts; 95 duplicate pages | **Needs work** |

### Coming-soon engines (13)

All 13 render a specific title but **no canonical**: `state-management-data-fetching`, `forms-validation`, `web-performance`, `build-tools-monorepos`, `testing`, `redisviz`, `orm-migrations`, `background-jobs`, `real-time-web`, `fullstack-architecture`, `product-integrations`, `ai-integration`, and cross-listed `web-encryption`.

They are honest about being “IN ACTIVE DEVELOPMENT”, but all expose “Mark complete” and carry the 4-view overclaim (F-09). No broken links or crashes were found.

---

## 5. What is actually healthy

- **Catalog integrity:** 35 visible fullstack topics; 30 owned + 5 cross-listed; 18 active owned + 4 active cross-listed; no duplicate slugs or missing engine directories.
- **Routing:** all 22 active canonical homes return 200; all have an `<h1>`; the 35 topic links on `/fullstack` all resolve; engine-direct-to-canonical redirects are 308.
- **No broken links:** ~1,800 same-origin URLs crawled from the 22 homes, 0 non-200.
- **Real execution where claimed:** JS, TS, SQL, Mongo, HTML preview, and the browser sandbox all execute the learner’s input or a real subset evaluator. Go, Node, React, Next, Svelte, and Tailwind now label their walkthroughs honestly; the prior “fake compiler” findings are fixed.
- **CSS correctness:** the specificity calculator and challenge grader have permanent tests and are no longer the broken teaching surface from the prior audit.
- **Platform gates:** lint 0 errors, 215 unit tests, 4,758-page build, 75 Playwright tests.

---

## 6. Coverage limits

- **No authenticated flows:** comments, notes sync, progress push/pull, leaderboard opt-in, and certificate claiming were not exercised.
- **No full visual regression or contrast audit:** theme toggles were exercised on the 22 homes, but WCAG contrast was not measured across every engine.
- **Crawl cap:** the crawler visited up to ~220 URLs per engine, not every one of the 1,747 pages; all discovered links returned 200.
- **No axe/Lighthouse run:** the accessible-name scan is a heuristic, not a WCAG audit.
- **No mobile sweep beyond the existing E2E specs.**
- **No production database or deployment changes.**

---

## 7. Recommended order

1. **F-01 metadata + canonical** — add a shared `generateMetadata` helper; fix the 18 engines, `/fullstack`, `/topics`, and the coming-soon pages. Add the route test.
2. **F-02 duplicate aliases** — keep one canonical subroute per engine; redirect the rest; remove duplicate `generateStaticParams`.
3. **F-03 hydration** — normalize the canonical path for `usePathname` consumers; verify `jsviz`/`apiviz` have no `#418`.
4. **F-04 soft 404s** — validate slugs and call `notFound()` in Git, HTML, JS, and TS.
5. **F-05 HTML claims** — make the A11y scanner real (DOMParser/axe) or relabel it; make the grader DOM-based or relabel it.
6. **F-06 Vue content** — author the 49 missing topic details or reduce the marketed count.
7. **F-07/F-08 Rust** — remove the live-compiler claim; fix the 23 dead opacity utilities.
8. **F-09 coming-soon** — hide “Mark complete”, reword the 4-view claim.
9. **F-10–F-15** — canonical internal links, JS filler, descriptions/docs, accessible names, FastAPI labels, route/E2E tests.

---

## Appendix A — Commands used

```bash
cd /home/subhajit/project/cscosmos

npm run lint
npm test
npm run build
npm run test:e2e:ci

# Structural audit of the built output
node --input-type=module   # imported topics.ts / engine-routes.ts through Vite
python3                    # parsed .next/server/app/**/*.html for title/canonical/h1/text

# Runtime audit
npm run start -- -p 3100
python3                    # crawled ~1,800 internal URLs
node /tmp/fs-console-check.mjs   # Playwright console/pageerror on 22 homes
node /tmp/subpage-hydration.mjs  # Playwright on 21 subpages

# Supporting scans
rg -n "\[var\(--[a-zA-Z0-9-]+\)\]/[0-9]+" src/components/visualizers
rg -n "Core syntax and usage|Production-grade pattern" src/components/visualizers/jsviz
```

## Appendix B — Severity definitions

| Severity | Meaning |
|:--|:--|
| **High** | A defect that affects most of the domain’s public surface or undermines its core discovery/trust story. |
| **Medium** | A real correctness, content, or UX defect with a plausible user impact. |
| **Low** | Hygiene, accessibility, documentation, or coverage issue. |
| **Info** | Positive verification or intentional tradeoff. |

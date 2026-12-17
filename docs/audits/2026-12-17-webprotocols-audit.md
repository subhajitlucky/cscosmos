# CSCosmos — Fullstack Topic Audit #1: HTTP & Web Protocols (`/fullstack/webprotocols`)

**Date:** 2026-12-17  
**Scope:** the first Fullstack topic (`webprotocols`) — 18 lesson modules, 10 visualizer variants, Protocol Playground, 100-question Practice Arena, progress integration, navigation, metadata, accessibility, and tests.  

> **Implementation status (2026-12-17, all phases + re-audit applied):** 135 shuffled/scenario questions (balanced answer positions 35/34/33/33), at least 5 per module, explicit reference link per module, versioned solved-answer storage (`webprotocols:solved:v2`) with legacy cleanup, and Mastery review sync (correct → good/queue, miss → immediate flag). 23 lesson modules (+5 new); every lesson has syntax, analogy, worked example, objectives, pitfalls, RFC references, inline checks, and a topic-specific interactive lab; inline checks now unlock module completion; duplicate manual topic completion removed from lessons. Playground rule engine supports 18 statuses, If-None-Match → 304, Range → 206, Authorization, CORS, cookie-aware cache scope, 101/HTTP3/CORS/ETag presets, waterfall timing, and labelled controls. Duration synced to 72 min; scrollable code blocks keyboard-focusable; Lumen cyan dark-theme shell; axe checks on engine routes light/dark (28 tests) plus full 23-lesson scan; Playwright suite passing.
**Method:** direct source audit of `src/components/visualizers/webprotocolsviz/**`, route/metadata/JSDoc audit in `src/app/webprotocols/[[...slug]]/page.tsx`, runtime axe-core scans on 7 routes × light/dark, Playwright screenshots at 1440/390px, and data-statistics checks via Vitest.

---

## 1. Baseline inventory

| Asset | Count / state |
| :--- | :--- |
| Lesson modules | **18** across all 18 practice categories |
| Published duration | Page/Path says ~**54 min**; catalog `topic-meta.ts` says **40 min** (mismatch) |
| Lesson content fields | 18/18 definitions + detailed sections; **12/18** worked examples; **7/18** analogies; **5/18** syntax blocks |
| Visualizer variants | 10 declared types across 18 lessons; `topicId` prop is accepted but **never used** |
| Practice questions | **100** (Beginner 33 / Intermediate 52 / Advanced 15), 4 options each, 18 categories |
| **Answer key placement** | **100/100 correct answers are stored at index 0 (option A)** |
| Playground | Request composer + presets + headers/cookies + latency slider + 3 response tabs |
| Progress storage | Separate local keys: `webprotocols:modules:v1` and `webprotocols_solved_problems` |
| Automated E2E | 6 Playwright smoke tests (none run axe; question test clicks option A) |

**Verdict:** a strong skeleton and a good information architecture, but not yet at flagship quality. The biggest problems are **trust** (all answers are A), **misleading interactivity** (many lessons show the wrong/generic animation), and **accessibility failures** in the playground and light theme. Fix correctness and mapping before adding more content.

---

## 2. Critical findings (P0 — fix first)

### C1. All 100 practice answers are option A
- `src/components/visualizers/webprotocolsviz/data/problems.ts`: `correctIndex: 0` for all 100 questions.
- `Problems.tsx` renders options in source order — no shuffle.
- `problems.test.ts` checks bounds `0 <= correctIndex < 4` but never checks distribution or duplicates.
- Effect: a learner can score 100% by always clicking A; assessment validity is zero and the flagship "100-question arena" is not credible.
- **Fix:** deterministic per-question option shuffle (seeded by question id) in the renderer or rebalance stored indices; add a test asserting each position is used roughly 20–30% and no duplicate question/options; update E2E to pick by text.

### C2. Lesson visualizers do not match their lessons
`FlowVisualizer` chooses only by a coarse `type` and ignores `topicId`:

| Lessons | Assigned type | What actually renders | Problem |
| :--- | :--- | :--- | :--- |
| `headers-intro`, `request-headers`, `response-headers`, `cookies`, `cors-security` (5 lessons) | `headers` | Same 4 request-header cards (User-Agent, Accept, Host, Cookie) | Response headers, cookies, and CORS get the wrong model; **Next/Previous step changes the counter but not the visual** because `renderHeaders` ignores `step` |
| `request-response`, `websockets-sse` | `flow` | Same DNS→TCP→TLS→GET→CACHE→200 trace | WebSockets/SSE lesson shows a plain HTTP request, not upgrade/SSE streaming |
| `http2-http3`, `performance` | `performance` | Same "Unoptimized 1.2s vs optimized 0.1s caching" bars | HTTP/2 multiplexing and HTTP/3 QUIC are not visualized at all |
| `dns-connection-lifecycle`, `https` | `tls` | Same 4-step TLS handshake | Lifecycle lesson omits DNS/TCP handshake steps it teaches |
| `caching-basics`, `cache-control` | `caching` | Same 2-step cache icon; step 2 only dims "Cache Hit" | Never shows a cache miss or `Cache-Control` directives |
| `http-intro` | `cycle` | Request dot animation | Acceptable overview |
| `methods`, `status-codes`, `etag-last-modified`, `browser-vs-cdn` | own types | Function-specific basics | Acceptable but still passive |

- `renderStatus` copy for 304 says **"Redirecting: You already have this file, use your cache!"** — 304 is not a redirect; fix copy to "Not Modified — reuse cached copy".
- `FlowVisualizer` is mostly **watch-only animation**; only step/play buttons are interactive. For an "interactive visualizer" topic, lessons lack manipulable controls (change `max-age`, toggle `no-store`, trigger preflight, add packet loss, etc.).

### C3. Protocol Playground has correctness and claim gaps
- `WEBSOCKET_UPGRADE` preset sets status `101`, but the Status `<select>` has only `200/304/404/500`; `statusText` has no `101` branch → displays "Unknown" and red error tone, select shows no matching option.
- `HTTP3_QUIC` preset only adds `Alt-Svc`/`Protocol` headers; the request log still prints `HTTP/1.1`, and the simulation behaves like HTTP/1.1.
- Request headers/cookies are display-only: `Accept`, `Authorization`, `Cookie`, `If-None-Match`, `Origin` do not change status/body/cache behavior. "Cache hit" only happens if the user manually picks status 304 while cache is enabled.
- Everything returns `Content-Type: application/json` (even 304/404/500) and fixed body; `Cache-Control: public, max-age=3600` is added for every status when cache is on.
- "Server Connected" status and "ultimate sandbox / hands-on labs" copy overstate what is a deterministic client-side mock; either implement a small rule engine or label clearly as a simulated lab.
- **Fix:** define an explicit request→response rule pipeline (method + headers + cache state → status/headers/body), add 101/301/307/308/400/401/403/429/502/504 options, show DNS/TCP/TLS/TTFB waterfall timing segments, make presets actually change the wire protocol/log, and add tests per preset.

### C4. Progress and catalog state are inconsistent
- Catalog says **40 min**, path/UI says **54 min** (sum of `MODULE_META`).
- Module progress lives in `webprotocols:modules:v1`; topic completion lives in CSCosmos `cscosmos:learning:v1`. `TopicActionBar` can mark the topic complete with 0/18 modules; unchecking one module resets the catalog topic even if 17/18 remain checked.
- Module completion is manual only — no quiz/check gating; 100-problem results never feed module/topic mastery or the review queue.
- **Fix:** single source of truth for duration (54 min), auto-derive topic completion from module completion, sync module progress into Mastery/review, and add resume/continue state.

### C5. Accessibility criticals and contrast failures (axe-core)
Runtime scan (WCAG 2.1 AA tags) found serious/critical violations:
- **Playground:** critical **missing labels** — latency `<input type="range">` has a visual label not associated (`label` rule) and Method/Status `<select>` elements have no accessible name (`select-name`); serious contrast: 3 nodes dark / 18 nodes light.
- **Home:** serious contrast 9 nodes dark / 12 nodes light (slate-500/slate-400 text on near-black code card and trace labels).
- **Lessons:** light-mode contrast failures — `http-intro` 2 (`Browser/Server` slate-400 labels), `caching-basics` 1 (green HIT badge), `cors-security` 4 (8px slate-400 tags).
- **Problems:** light-mode contrast 1 (`bg-emerald-500/10` Beginner badge).
- **Reduced motion gap:** `prefersReducedMotion` stops the auto-step timer, but infinite Framer Motion loops (methods "SIMULATING NETWORK", performance "90% FASTER", CDN ping, etc.) still animate; gate them too.
- **Fix:** associate labels/aria-labels, fix contrast tokens (and dark-theme design tokens), add axe checks for home/path/lesson/playground/problems in both themes to CI.

---

## 3. Content & curriculum gaps (what to add)

The 18 lessons are a good beginner/intermediate spine but leave out several high-value professional topics and some modern corrections:

**Must-add/expand**
1. **HTTP semantics & RFC 9110/9111:** safe vs idempotent methods matrix (full: GET, HEAD, OPTIONS, POST, PUT, PATCH, DELETE), `PATCH` vs `PUT`, `201/204`, redirects (`301/302/303/307/308` and PRG), `Range`/`206`, content negotiation + `Vary`, `103 Early Hints`.
2. **Caching depth (RFC 9111):** `s-maxage`, `stale-while-revalidate`, `stale-if-error`, `immutable`, `Expires`, `Age`, private vs shared cache keys, cache invalidation, CDN purge, strong vs weak ETags, `If-Match`/`If-Unmodified-Since`.
3. **Cookies & session security:** `SameSite=Lax/Strict/None`, `Secure`, `HttpOnly`, `Domain/Path`, `Max-Age/Expires`, cookie size/limits, third-party cookie changes, CSRF relationship.
4. **CORS depth:** credentials (`Access-Control-Allow-Credentials` cannot pair with `*`), `Expose-Headers`, `Vary: Origin`, preflight caching, simple-request conditions, why server still receives blocked responses.
5. **Security headers:** HSTS preload, CSP nonce/hash/strict-dynamic, `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP/COEP/CORP, SRI.
6. **TLS 1.3 modern reality:** 1-RTT flow, 0-RTT replay risk, ALPN/SNI, certificate chain validation, OCSP/CRL, session resumption; rename/avoid "SSL" as the primary term.
7. **HTTP/2 & HTTP/3 deep lab:** binary frames/streams/HPACK vs QPACK, head-of-line blocking comparison, server push deprecation, connection migration, prioritization; 0-RTT caveat.
8. **Real-time web:** WebSocket upgrade (`101`), subprotocols, close codes, `wss`, HTTP/2 extended CONNECT, SSE `Last-Event-ID`/auto-reconnect, when to use WebTransport.
9. **Compression & performance:** gzip/Brotli, image formats, TTFB/LCP/INP, resource hints (`preconnect`, `preload`), CDN edge caching, HTTP/3 connection migration in practice.
10. **DNS lifecycle:** DoH/DoT, HTTPS/SVCB records, TTL caching, IPv4/IPv6 dual-stack, TCP Fast Open.

**Fix current inaccuracies**
- "What is HTTP?": HTTP/1.1 persistent connections are the default (not only "modern versions").
- "Headers (Overview)": drop legacy "General/Entity" framing for representation/content headers.
- "Methods": note GET has no defined body semantics (not a strict ban); add HEAD/OPTIONS/PATCH.
- "HTTPS & SSL/TLS": use TLS terminology, clarify certificates/ALPN.
- "Performance" is mostly caching copy; either rename to "Caching Strategy & Performance" or add compression/Core Web Vitals labs.
- Problem wording "100 Line-by-Line..." overclaims: these are MCQs; rename to "100 scenario & protocol questions" or add actual request/header line-by-line parsing questions.

**Lesson template consistency**
- Only 5/18 have syntax, 7/18 analogies, 12/18 worked examples. Standardize every lesson: learning objectives (3 bullets), mental model/analogy, syntax/grammar, worked request/response, lesson-specific interactive lab, 2 inline checks, pitfalls, 3 takeaways + RFC links, and prev/next.

**Assessment quality**
- Beyond fixing answer positions: add scenario questions (given headers/response, what happens?), header-building, troubleshooting a 304/CORS/preflight/cache bug, and DevTools/curl tasks. Cite RFC/section in explanations. Add retry-missed-only, bookmark/flag, timed mode, missed-question review, and difficulty paths. Integrate into CSCosmos Mastery/review queue instead of a silo.

---

## 4. UX / visual / IA improvements

1. **Remove duplicate chrome:** screenshots show two stacked navbars — global CSCosmos bar + WebProtocols bar with a second "CSCosmos" link. Keep one global navigation and make the engine nav a lightweight sub-bar (or merge tabs into the global sub-header); on mobile save ~64px.
2. **Align with the current Lumen night theme** (without breaking engine identity): replace legacy purple/slate-only surfaces with shared theme tokens (`--csc-*`), keep solid accents (no gradients), fix dark/light contrast, and use the site's display serif/heading rhythm where appropriate. The engine currently feels like a separate 2024 app.
3. **Home:** make the "Request trace" card interactive (click each row to jump to its lesson/playground preset); replace static purple hero CTA emphasis with primary/continue state; add "Continue module X" when progress exists; update "hands-on labs" to accurate count; show actual estimated 54 min.
4. **Learning Path:** definitions are cut by `line-clamp-1` (show 2 lines); add per-module completion state, resume CTA, and section grouping (Foundations / Caching / Security / Modern transport / Performance); remove duplicate breadcrumb links.
5. **Lesson page:** add breadcrumb accordion for "Study kit" instead of always-open huge panel; add inline knowledge checks; make step visualizer explain what changed; add per-module notes anchors; adjust `TopicActionBar` duplication (Topic-level complete vs module complete).
6. **Practice Arena:** auto-select first result when filters change; highlight filtered navigator; show filtered active state; stop using mono font for prose explanations; fix confetti/sound accessibility; add keyboard shortcuts and focus management on next/prev.
7. **Playground:** labelled controls, proper tab semantics (`aria-labelledby`), response headers copy/download, raw request preview line numbers, preset docs, latency waterfall (DNS/TCP/TLS/TTFB), "simulation" disclosure, and fixed 101/QUIC presets.
8. **Mobile:** no overflow currently (good); reduce nav height, stack table/response controls safely, and add long-press/tap step accessibility for the visualizer.

---

## 5. Engineering / SEO / QA

- Add `axe` checks for `/fullstack/webprotocols`, `/path`, a lesson, `/playground`, `/problems` in both themes.
- `generateMetadata`/JSON-LD: `educationalLevel: 'Beginner'` is hardcoded for every lesson resource; use module difficulty and add `timeRequired`, `teaches`, `isPartOf`.
- Fix e2e blind spots: current "interacts with 100 practice problems" test clicks the first option (A) and checks the answer — it passes because all answers are A. Update to test shuffled answer mapping, wrong-answer explanation, filter/auto-select, progress persistence.
- Move non-critical `canvas-confetti` to dynamic import when milestone fires; consider static-rendering more of Home/Path around framer motion.
- Add unit tests for lesson→visualizer mapping, each visualizer step behavior, progress reducer (module ↔ topic consistency), and problems answer-distribution quality.

---

## 6. Prioritized professional plan

### Phase 0 — Trust & accessibility (1–2 days)
- Shuffle/rebalance 100 answers + test distribution; add duplicate/quality test.
- Fix FlowVisualizer mapping: use topic-specific visuals (at minimum 10 distinct renderers that match their 18 lessons; eliminate no-op step controls; fix 304 copy and generic flow/perf/TLS misuse).
- Fix Playground critical labels, 101 status handling, accurate preset behavior, and label as simulated lab.
- Fix axe critical/serious contrast issues in both themes; gate all infinite motion by reduced-motion.
- Reconcile 54 min duration, unify progress state model.
- **Exit criteria:** axe 0 serious/critical on all engine routes; problems answer index distribution roughly 20–30% each; no lesson renders wrong visualizer; Playwright tests pass.

### Phase 1 — Curriculum quality (3–5 days)
- Standardize all 18 lessons to the template; add missing RFC citations and fix inaccuracies.
- Add 4–6 new modules: HTTP Semantics & Conditional/Range Requests; Cookie & Session Security; Advanced Caching (RFC 9111); TLS 1.3 & Certificate Validation; HTTP/2 vs HTTP/3 Deep Lab; WebSockets/SSE/WebTransport.
- Upgrade 100 questions: scenario-based, shuffle, RFC references, retry-missed-only; add inline lesson checks.
- **Exit criteria:** every lesson has objectives, example, syntax/grammar, interactive lab, 2 checks; all 100 questions have balanced answers and non-trivial scenarios; content reviewed against RFC 9110/9111/9113/9114.

### Phase 2 — Real interactivity (3–5 days)
- Build bespoke manipulatives: cache freshness timeline (max-age/no-store/stale-while-revalidate), ETag validation toggle, CORS preflight builder (Origin/method/headers → allow/deny), cookie attribute builder (SameSite/Secure/HttpOnly), HTTP/1.1 vs H2 vs H3 packet-loss simulator, TLS/TCP/DNS sequence sorter, header editor with live response consequences.
- Connect lesson completion to inline checks + quiz results; resume state; Mastery/review sync; link each module to the corresponding Practice questions and Playground preset.
- **Exit criteria:** each lesson has at least one user-controlled input that changes the model; completion cannot be gamed by pure reading; progress syncs to catalog + review queue.

### Phase 3 — UX polish & dark-theme alignment (2–3 days)
- Single nav system; sub-nav tabs; mobile simplification.
- Apply Lumen dark tokens/surfaces/typography to engine shell; keep solid accents and engine identity; validate both themes visually.
- Redesign Practice Arena explanation/readability and Home trace interactivity; improve Learning Path hierarchy/resume.
- **Exit criteria:** screenshots review sign-off desktop/mobile light/dark; no duplicate navbars; typography/contrast AA.

### Phase 4 — QA & launch hardening (1–2 days)
- Expand unit/E2E/axe tests; add JSON-LD fields; lazy-load confetti; check sitemap/canonical/redirects; measure LCP/INP on the engine.
- **Exit criteria:** CI green with new tests; Lighthouse performance/accessibility ≥ 90 on engine routes.

### What not to do
- Do not add more modules or questions until C1 (answer bias), C2 (visualizer mismatch), C3 (playground correctness), and C5 (accessibility) are fixed.
- Do not replace the engine with generic AI text pages; its strongest asset is the visual + practice model.
- Do not duplicate the global CSCosmos Arena/Revision/Tutor features — integrate with them.
- Do not break the engine's own identity while aligning it to the Lumen dark theme.

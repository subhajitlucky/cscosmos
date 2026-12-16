# CSCosmos — Cybersecurity Audit (2026-12-16)

**Target:** `/home/subhajit/project/cscosmos` · **Commit:** `1a5f766` (`fix(audit): harden security, metadata, and route hygiene`)
**Mode:** active security review (read-only; no application code changed; reports only)
**Skills applied:** `security-best-practices` (Next.js 16 / TypeScript server spec, vanilla JS frontend spec, React frontend spec), `rls-doctor` (offline schema check), `review-verification-protocol`.

---

## Executive summary

No Critical or High remotely-exploitable vulnerability (auth bypass, SQL injection, arbitrary server code execution) was found in the current tree. The previous hardening (RLS/revokes, verified DB TLS, rate-limited login, server-validated learning/certificates, sessionStorage tutor key, CSP, metadata/404 fixes) is present.

Two **Medium** issues remain, both rooted in browser-side execution and the BYO-key model:

1. **The Web Security XSS lab executes user-supplied HTML/event handlers in the main app origin** while claiming a "Safe In-Memory Sandbox"; its regex sanitizer is bypassable and can read the tutor API key from `sessionStorage` / act with the user's cookies.
2. **The CSP is weak by design** (`unsafe-inline`, `unsafe-eval`, arbitrary `https:`/`http:`/`ws:` connect, CDN scripts without SRI) and the app loads Monaco, solc and Google Fonts from third-party origins at runtime.

Four Low / Info items: missing same-origin check on logout, global login throttle that enables a cheap sign-in DoS, masked-email leakage + unvalidated comment topic slugs, missing `frame-ancestors`, and the expected RLS-without-policies posture.

| ID | Sev | Finding | Rule IDs |
|---|---|---|---|
| CS-SEC-01 | Medium | XSS lab renders payloads in main origin; bypassable sanitizer; key/cookies exposed | REACT-XSS-001, JS-XSS-001, NEXT-XSS-001 |
| CS-SEC-02 | Medium | Weak CSP + third-party runtime assets without SRI + `unsafe-eval` labs | NEXT-CSP-001, JS-SUPPLY-001, JS-SRI-001, JS-STORAGE-001 |
| CS-SEC-03 | Low | `POST /api/auth/logout` lacks origin check | NEXT-CSRF-001 |
| CS-SEC-04 | Low | Global login limit can deny all sign-in; `unknown` IP fallback pools clients | NEXT-DOS-001 |
| CS-SEC-05 | Low | Public comments leak masked emails; arbitrary topic slugs accepted | NEXT-INPUT-001, privacy |
| CS-SEC-06 | Low | CSP lacks `frame-ancestors`; most pages frameable | NEXT-HEADERS-001 |
| CS-SEC-07 | Info | RLS enabled without policies / FORCE off (accepted server-role model) | rls-doctor |

---

## Baseline verification

| Check | Result |
|---|---|
| `git rev-parse HEAD` | `1a5f766` |
| `npm audit` | **0 vulnerabilities** |
| `npm run lint` | **0 errors**, 92 existing warnings |
| `npx vitest run` | **268/268 tests passed** (38 files) |
| Tracked env files | only `.env.example`; `.env*` and `.secrets/` ignored |
| Current-tree secret-pattern scan | no private-key/API-token/postgres-credential matches (paths checked only) |
| `rls-doctor check --schema-file db/auth.sql --json` | 7 tables, RLS enabled, **7 medium** (`rls-enabled-no-policies`), **7 info** (`force-rls-disabled`), score 62/100 yellow; note: offline parser did not evaluate the `DO` revoke block |
| Node probe of lab sanitizers | exact `naive`/`purify` regexes retain unquoted `onerror=` payload (`true` / `true`) |

---

## Findings

### CS-SEC-01 — XSS lab runs untrusted payloads in the main origin (Medium)

**Rule IDs:** REACT-XSS-001, JS-XSS-001, NEXT-XSS-001
**Location:** `src/components/visualizers/websecureviz/pages/Lab.tsx:139-186`, `:633-640`; `src/lib/tutor.ts:33,84`

**Evidence (fresh read):**

```tsx
// Lab.tsx:150-158 — "naive" strategy only strips <script>
const sanitized = xssPayload.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
...
return { output: sanitized, escaped: false, dangerous: stillHasPayload, ... };

// Lab.tsx:176-185 — "purify" only removes quoted on* attributes
const purified = xssPayload
  .replace(/on\w+="[^"]*"/gi, '')
  .replace(/on\w+='[^']*'/gi, '')
  .replace(/href="javascript:[^"]*"/gi, 'href="#"');
return { output: purified, escaped: false, dangerous: false, ... };

// Lab.tsx:633-640
{xssResult.escaped ? (
  <span className="font-mono">{xssResult.output}</span>
) : (
  <div dangerouslySetInnerHTML={{
    __html: xssDefenseMode === 'raw' ? '[Script Execution Blocked in Sandbox]' : xssResult.output,
  }} />
)}
```

The UI calls this "Safe In-Memory Sandbox" (`Lab.tsx:563-564`), but any event handler that survives the regexes runs in the app's origin. CSP allows inline handlers (`next.config.ts:174` has `'unsafe-inline'`), and `connect-src` permits arbitrary HTTP(S)/WS exfiltration (`next.config.ts:178`). The tutor API key is stored in `sessionStorage` (`src/lib/tutor.ts:33,84`), readable by any same-origin script; HttpOnly session cookies are also usable for same-origin `fetch` calls.

**Impact:** A user who pastes an untrusted payload (the lab's stated purpose) into `naive`/`purify` mode can execute script in the CSCosmos origin: steal `cscosmos:tutor:v1`, act as the signed-in user against the app API, and exfiltrate data. Not remotely triggered without user paste, but the feature invites exactly this input.

**Fix:** Render lab output inside a sandboxed `<iframe>` without `allow-same-origin`/`allow-scripts` (or in a `iframe srcdoc` sandbox), never into the app DOM via `dangerouslySetInnerHTML`. For a real sanitizer demo, bundle DOMPurify and pass the real sanitized string to a sandboxed preview. Do not apply user payloads with `dangerouslySetInnerHTML` in the main document.

**Mitigation / false-positive notes:** Self-XSS only (no URL/localStorage source feeds `xssPayload` in code reviewed); severity is Medium, not High, because it needs a user to paste a payload, but the secret-bearing sessionStorage key makes the payoff real.

---

### CS-SEC-02 — Weak CSP and unverified third-party runtime code (Medium)

**Rule IDs:** NEXT-CSP-001, JS-SUPPLY-001, JS-SRI-001, JS-STORAGE-001
**Location:** `next.config.ts:170-184`; `src/components/visualizers/solidityviz/workers/simulation.worker.ts:44`; `src/components/visualizers/solidityviz/lib/solc-loader.ts:9`; `src/index.css:1` (plus ~17 engine CSS files); Monaco imports e.g. `src/components/visualizers/browseruniverse/components/MonacoEditorPanel.tsx:4`

**Evidence (fresh read):**

```ts
// next.config.ts:173-180
"default-src 'self'",
"script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://binaries.soliditylang.org https://va.vercel-scripts.com https://vitals.vercel-insights.com",
"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
"img-src 'self' data: blob: https:",
"font-src 'self' data: https://fonts.gstatic.com",
"connect-src 'self' https: http: ws: wss:",
...
```

```ts
// solidityviz/workers/simulation.worker.ts:44
const url = `https://binaries.soliditylang.org/bin/soljson-${version}.js`;
// solidityviz/lib/solc-loader.ts:9
const url = `https://binaries.soliditylang.org/bin/soljson-${version}.js`
```

`@monaco-editor/react` loads Monaco from jsDelivr at runtime; solc is fetched and executed in a worker; Google Fonts are imported from Google in `src/index.css:1` and many engine stylesheets. No SRI/pinned integrity is attached. `script-src` still permits inline and eval execution (needed by SSG hydration/teaching labs), so CSP provides little XSS containment.

**Impact:** Any XSS (including CS-SEC-01) or compromised CDN/npm dependency executes arbitrary JS in the origin and can exfiltrate to any host due to `connect-src https: http: ws: wss:`. The sessionStorage tutor key is bearer-equivalent.

**Fix:** Self-host/pin Monaco, solc and fonts with integrity checks; move code-running labs into sandboxed frames/workers on a separate origin; use a nonce/hash `script-src` for the main app and keep `unsafe-eval` only inside the sandbox; narrow `connect-src` to required hosts (or explicitly document the BYO-tutor endpoint allowlist); keep tutor keys in memory or clearly warn they are script-readable.

**False-positive notes:** `'unsafe-inline'` is currently relied on by static Next hydration and the theme script; removing it requires nonce/dynamic rendering or hashes. This is a defense-in-depth finding, not proof of an exploit by itself.

---

### CS-SEC-03 — Logout POST lacks an origin check (Low)

**Rule ID:** NEXT-CSRF-001
**Location:** `src/app/api/auth/logout/route.ts:6-8`

**Evidence (fresh read):**

```ts
export async function POST(request: NextRequest) {
  await destroySession();
  return NextResponse.redirect(new URL("/", request.url), 303);
}
```

Every other mutating route (`auth/request`, `comments` POST, `certificates`, `learning`, `leaderboard`) checks `isSameOriginRequest`; logout does not. SameSite=Lax cookie blocks the cross-site cookie in most browsers, but a cross-site POST can still trigger the response's cookie deletion in some contexts.

**Fix:** Import `isSameOriginRequest` from `@/lib/rate-limit` and return `403` on mismatch, consistent with the other mutations. Also remove the unused `NextRequest` import if refactoring.

---

### CS-SEC-04 — Login throttle can be weaponized / `unknown` IPs share a bucket (Low)

**Rule ID:** NEXT-DOS-001
**Location:** `src/app/api/auth/request/route.ts:13-16, 70-78`; `src/lib/rate-limit.ts:149-162`

**Evidence (fresh read):**

```ts
// auth/request/route.ts
const IP_LIMIT = 10;
const GLOBAL_LIMIT = 300;
...
const [ipResult, globalResult] = await Promise.all([
  checkRateLimit(`auth:request:ip:${ip}`, IP_LIMIT, IP_WINDOW_SECONDS),
  checkRateLimit("auth:request:global", GLOBAL_LIMIT, GLOBAL_WINDOW_SECONDS),
]);
if (!ipResult.allowed) return tooManyRequests(ipResult);
if (!globalResult.allowed) return tooManyRequests(globalResult);
```

```ts
// rate-limit.ts:149-162
export function getClientIp(request: Request): string {
  const realIp = normalizeIp(request.headers.get("x-real-ip"));
  if (realIp) return realIp.slice(0, 100);
  ...
  return "unknown";
}
```

Any client that can send `x-real-ip` (depends on proxy overwrite behavior) or use rotating IPs can consume the shared `auth:request:global` 300/hour budget, after which all users receive 429 until the window resets. If a deployment lacks both IP headers, every client maps to `auth:request:ip:unknown` and shares the 10/10-minute bucket — a trivial sign-in blackout.

**Fix:** Do not let a small global cap gate all sign-ins (raise/monitor it separately, or apply it only after/email), ensure the proxy overwrites `x-real-ip`/`x-forwarded-for`, and avoid a shared `unknown` bucket (or make the `unknown` bucket fail closed for abuse without blocking other users). 

---

### CS-SEC-05 — Comments expose masked emails and accept arbitrary topic slugs (Low)

**Rule ID:** NEXT-INPUT-001 / privacy
**Location:** `src/app/api/topics/[topicSlug]/comments/route.ts:9-12, 29-45, 69-105`

**Evidence (fresh read):**

```ts
function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 2)}***@${domain}`;
}
...
`SELECT c.id, c.body, u.email, c.created_at
 FROM cscosmos_comments c JOIN cscosmos_users u ON u.id = c.user_id
 WHERE c.topic_slug = $1 AND c.hidden = FALSE ...`
...
const { topicSlug } = await params;
...
"INSERT INTO cscosmos_comments (id, topic_slug, user_id, body) VALUES ($1, $2, $3, $4)"
```

The public GET endpoint reveals the email domain and first two local-part characters; short local parts (1–2 chars) are fully disclosed. `topicSlug` is accepted verbatim without validating against the topic/module registry, and the public GET has no rate limit.

**Fix:** Avoid exposing email fragments publicly (use a stable display name or fully redact the domain), validate `topicSlug` against registry slugs before reading/writing, bound slug length, and rate-limit GET comments.

---

### CS-SEC-06 — Missing `frame-ancestors`; only three routes set `X-Frame-Options` (Low)

**Rule ID:** NEXT-HEADERS-001
**Location:** `next.config.ts:162-200`

**Evidence (fresh read):** The global headers array sets CSP without `frame-ancestors` (`:170-184`); `X-Frame-Options: DENY` is only set for `/login`, `/progress` and `/certificate/:id*` (`:188-199`). Other pages, including `/tutor` (which renders a provider-key form), can be framed by another site.

**Fix:** Add `frame-ancestors 'self'` globally in CSP, with a narrowly scoped override only for the `/embed/*` routes that intentionally allow framing. If header merging complicates path scoping, use a route-aware middleware/header generator.

---

### CS-SEC-07 — RLS posture (Info; accepted server-role model)

**Location:** `db/auth.sql:81-114`

`ALTER TABLE ... ENABLE ROW LEVEL SECURITY` is applied to all seven app tables and privileges are revoked from `anon`/`authenticated` when those roles exist. The tables have **no policies** and `FORCE ROW LEVEL SECURITY` is off, so the owning app role bypasses RLS by design (and `rls-doctor` offline reports `rls-enabled-no-policies` medium ×7, `force-rls-disabled` info ×7, score 62 yellow). That is acceptable **only** while the database is reachable solely through the server-side owner/trusted connection and no Supabase/PostgREST client uses those roles.

**Action:** Confirm production `DATABASE_URL` uses a trusted owner role and the DB is not exposed with an anon key; keep new tables in the RLS/revoke list; consider `FORCE RLS` plus explicit policies if direct client DB access is ever introduced. The offline parser limitation (DO block not evaluated) is noted; verify with a migrated disposable DB if this changes.

---

## Checked and found sound

- All SQL queries use placeholders/bound parameters (no string-concatenated SQL in app routes reviewed).
- Magic-link tokens are random 256-bit values stored only as SHA-256 hashes, consumed atomically in a transaction, 15-minute expiry; session cookies are `HttpOnly`, `Secure` in production, `SameSite=Lax`.
- All user-data mutations require `getSessionUser()` server-side; certificates count distinct registry-valid slugs from sanitized `completed` lists.
- Origin checks exist on `auth/request`, `comments` POST, `certificates`, `learning`, and `leaderboard`; only logout is missing (CS-SEC-03).
- Logout deletes the DB session row and clears the cookie; `auth/me` returns `Cache-Control: no-store`.
- No `.env` tracked (only `.env.example`), no secret-shaped current-tree matches, dependency audit clean.

---

## Resolution (2026-12-16, post-audit fixes)

- **CS-SEC-01 fixed:** `websecureviz/Lab.tsx` no longer uses `dangerouslySetInnerHTML`; non-escaped previews render inside `<iframe sandbox="" srcDoc={...}>` (opaque origin, no scripts/same-origin). The regex "DOMPurify" mode was replaced with an attribute-free `<b>/<i>` allowlist sanitizer; labels explain the inert sandbox.
- **CS-SEC-02 fixed (self-hosting; residual `unsafe-inline`/`unsafe-eval` documented):** Monaco 0.57.0 self-hosted under `public/monaco/vs` with `src/lib/monaco-loader.ts` configured for all 9 editor users; solc `v0.8.26+commit.8a97fa7a` self-hosted under `public/solc` with embedded SHA-256 verified via Web Crypto before `eval`; Google Fonts removed from 15 CSS files and self-hosted via `public/fonts` + `src/fonts.css`; CSP no longer allows `cdn.jsdelivr.net`, `binaries.soliditylang.org`, or Google Fonts; production `connect-src` is `'self' https:` + Vercel Analytics only. Residual: `'unsafe-inline'` remains required for static SSG hydration, and `'unsafe-eval'` for the Solidity worker/teaching labs; arbitrary `https:` connect remains for the BYO tutor endpoint.
- **CS-SEC-03 fixed:** `/api/auth/logout` now enforces `isSameOriginRequest` (403) before destroying the session.
- **CS-SEC-04 fixed:** `getClientIp` falls back to a deterministic header fingerprint before `unknown`; the shared global sign-in breaker was raised from 300/hour to 3000/hour (per-IP 10/10 min + per-email 3/10 min remain primary controls).
- **CS-SEC-05 fixed:** comments now return a stable `Member-xxxx` alias derived from user id (no email fragments), validate `topicSlug` against known topic/module slugs (400 otherwise, max 160 chars), and rate-limit GET by IP (60/min).
- **CS-SEC-06 fixed:** CSP moved to `src/proxy.ts` (Next 16 proxy convention) with response-only headers (SSG stays static): `frame-ancestors 'self'` globally, `frame-ancestors *` only for `/embed` and `/embed/*`; `next.config.ts` no longer emits a competing CSP.
- **CS-SEC-07 accepted/informational:** RLS remains default-deny with no policies/FORCE off for the trusted server owner role; no change (documented residual).

Verification: ESLint **0 errors** (91 existing warnings; static `public/**` assets ignored in `eslint.config.js`), `tsc --noEmit` clean, **279/279** unit tests (41 files), production `next build` exit 0, local `next start` probes confirmed CSP `frame-ancestors` per path, local `/solc`, `/monaco/vs/loader.js` and `/fonts` assets HTTP 200, and 404/200 route behavior intact; `npm audit` 0.

Residuals: `unsafe-inline`/`unsafe-eval`/broad `https:` connect directives remain as documented tradeoffs for static SSG + code labs + BYO tutor; fingerprint fallback can still group identical-header clients when no IP headers exist; 4-hex `Member-xxxx` aliases can rarely collide; RLS remains owner-bypass by design.

---

## Notes / limitations

- This was a code/config review plus offline/SQL checks; no live production database was queried (no `DATABASE_URL` used). Supabase live exposure was not tested.
- `rls-doctor`'s offline evaluator does not execute `DO` blocks; its schema-file score is a static approximation.
- No fixes were applied in this pass; the working tree is unchanged except for this report.

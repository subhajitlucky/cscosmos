export type EdgeIncidentCategory =
  | 'Server/Client Boundary'
  | 'Caching & Revalidation'
  | 'Routing'
  | 'Streaming'
  | 'Server Actions'
  | 'Diagnostics';

export interface EdgeIncident {
  id: string;
  title: string;
  category: EdgeIncidentCategory;
  severity: 'P2' | 'P1' | 'P0';
  symptom: string;
  telemetry: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  playbook: string;
}

export const EDGE_INCIDENT_CATEGORIES: EdgeIncidentCategory[] = [
  'Server/Client Boundary',
  'Caching & Revalidation',
  'Routing',
  'Streaming',
  'Server Actions',
  'Diagnostics',
];

export const EDGE_INCIDENTS: EdgeIncident[] = [
  {
    id: 'edge-1',
    title: 'Browser API crashes the server render',
    category: 'Server/Client Boundary',
    severity: 'P1',
    symptom:
      'After moving a widget into the App Router page tree, `window` is undefined during the request render.',
    telemetry:
      'Error: window is not defined\n  at Dashboard (app/dashboard/page.tsx:12)\n  route: /dashboard',
    prompt: 'What is the right boundary change?',
    options: [
      'Add `"use server"` to Dashboard so it runs in the browser.',
      'Extract the browser-dependent part into a Client Component marked `"use client"` and render it inside the Server Component page.',
      'Read `globalThis.window`; the server runtime provides a shim in production only.',
      'Turn off static generation; Server Components run in the browser during hydration.',
    ],
    answer: 1,
    explanation:
      'Server Components never execute in the browser. Browser APIs, state, and event handlers belong in a Client Component. The `"use client"` directive marks that boundary and the server page can compose the component as a child.',
    playbook:
      'Keep the page a Server Component, move the measurement into `<ViewportProbe />` with `"use client"`, and read `window` in an effect or event handler.',
  },
  {
    id: 'edge-2',
    title: 'The cached dashboard never updates',
    category: 'Caching & Revalidation',
    severity: 'P1',
    symptom:
      'A dashboard fetches orders with `fetch` and keeps showing yesterday’s totals after an order is created.',
    telemetry:
      'fetch("https://api.example.com/orders") // default cache\nDashboard rendered 23h ago · no revalidation signal',
    prompt: 'Which change makes the dashboard refresh after new orders?',
    options: [
      'Wrap the fetch in useMemo inside the Server Component.',
      'Choose an explicit caching/revalidation policy such as `cache: "no-store"` for live data, or `next: { revalidate: 60 }` / `revalidatePath` after mutations.',
      'Add `force-dynamic` only to the Client Component that displays the table.',
      'Replace fetch with XMLHttpRequest so Next.js cannot cache it.',
    ],
    answer: 1,
    explanation:
      'Next.js extends `fetch` with caching semantics tied to the route segment and deployment platform. If the data is read in a statically cached route without a revalidation signal, the fetched response can stay in the Data Cache. Pick caching explicitly instead of inheriting it by accident.',
    playbook:
      'Use `cache: "no-store"` for per-request reads, tag/time-based revalidation for shared reads, and call `revalidatePath` or `revalidateTag` after the mutation succeeds.',
  },
  {
    id: 'edge-3',
    title: 'A page with cookies crashes the static build',
    category: 'Diagnostics',
    severity: 'P2',
    symptom:
      'Adding `cookies()` inside a page during build fails with a dynamic server usage error while prerendering.',
    telemetry:
      'Route /account couldn\'t be rendered statically because it used `cookies`.\nSee export const dynamic = "error".',
    prompt: 'What is the intended fix?',
    options: [
      'Mark the route dynamic (or read cookies in a request-time path) so it renders per request, or avoid the cookie read during prerender.',
      'Import cookies from client-side next/navigation so it runs in the browser.',
      'Add `"use client"` to the page; client components can render cookies during static build.',
      'Disable the App Router and put the page under pages/api.',
    ],
    answer: 0,
    explanation:
      '`cookies()`, `headers()`, and `searchParams` opt a route into dynamic rendering because their values are only known per request. A static export cannot read request-scoped cookies at build time.',
    playbook:
      'Confirm the route should be `force-dynamic` or a dynamic segment; otherwise move the personalized shell into a client/server component that fetches at request time.',
  },
  {
    id: 'edge-4',
    title: 'Streaming shell waits for the entire page',
    category: 'Streaming',
    severity: 'P1',
    symptom:
      'A slow product review query holds up the header and product title for five seconds even though they do not depend on it.',
    telemetry:
      'TTFB 5.4s · LCP blocked\nProductPage awaits getReviews() before returning any JSX',
    prompt: 'How should the slow section be composed?',
    options: [
      'Await all data in layout.tsx so the page renders once.',
      'Render the fast shell immediately and wrap the slow section in a Suspense boundary (with a useful fallback) fed by an async child component.',
      'Move the whole page into useEffect so the server sends only an empty div.',
      'Add `loading.tsx` to every nested segment and never await data.',
    ],
    answer: 1,
    explanation:
      'Streaming lets the server flush the ready shell first and stream slower async subtrees as they resolve. A Suspense boundary around the slow async component isolates the delay instead of blocking the whole page.',
    playbook:
      'Keep critical above-the-fold content outside Suspense, push slow queries into small async components below dedicated Suspense boundaries, and give each fallback the same layout dimensions.',
  },
  {
    id: 'edge-5',
    title: 'Server Action returns an unserializable value',
    category: 'Server/Client Boundary',
    severity: 'P1',
    symptom:
      'Calling a Server Action from a client form logs a serialization error after the action succeeds.',
    telemetry:
      'Error: Only plain objects can be passed to Client Components from Server Components.\nreturned: Map { ... }',
    prompt: 'Why did returning the result fail?',
    options: [
      'Server Actions can only return HTML strings.',
      'Values crossing the Server/Client boundary must be serializable RSC payload values; Map, class instances, and functions are not.',
      'The client component must call the action inside useEffect.',
      'The action must be defined in a route handler instead of a server file.',
    ],
    answer: 1,
    explanation:
      'Arguments and return values crossing the network boundary are encoded in the RSC/action protocol. Plain objects, arrays, strings, numbers, dates, and supported binary values serialize; `Map`, `Set`, class instances, and functions do not.',
    playbook:
      'Return a plain DTO such as `{ ok: true, data: { items: [...] } }` and rebuild richer data structures on the receiving side.',
  },
  {
    id: 'edge-6',
    title: 'Client component imported a server-only secret',
    category: 'Server/Client Boundary',
    severity: 'P0',
    symptom:
      'A dashboard component imported a database helper by accident; the bundler tried to include server code in the browser bundle.',
    telemetry:
      'Module not found: Can\'t resolve \'fs\' in client bundle\nimport { db } from "@/lib/db"',
    prompt: 'Which protection and boundary fix should you apply?',
    options: [
      'Add `server-only` to the database module and fetch data in a Server Component, passing serialized props to the Client Component.',
      'Polyfill fs in the client bundle with a CDN script.',
      'Add `"use server"` to the Client Component so Next.js ignores the import.',
      'Move all database code into a useEffect hook so it runs after hydration.',
    ],
    answer: 0,
    explanation:
      'The `server-only` package turns accidental imports into a clear build error, preventing server code and credentials from leaking into client bundles. Data fetching stays on the server; interactive UI receives serializable props or calls Server Actions.',
    playbook:
      'Import `"server-only"` at the top of DB modules, fetch in Server Components or Route Handlers, and pass only the minimum serializable fields to Client Components.',
  },
  {
    id: 'edge-7',
    title: 'Middle of a route tree needs two layouts',
    category: 'Routing',
    severity: 'P2',
    symptom:
      'A settings section needs a sidebar, but the shared parent layout must not include that sidebar for unrelated routes.',
    telemetry:
      'app/(app)/layout.tsx renders global chrome\napp/settings needs its own nested sidebar',
    prompt: 'Which App Router structure models this cleanly?',
    options: [
      'Duplicate the global layout inside every settings page.',
      'Create a nested folder with its own layout.tsx under the relevant segment (or route group) so only that subtree renders the extra sidebar.',
      'Add a sidebar prop to the root layout and hide it with document.getElementById on the client.',
      'Rename the pages folder to routes and configure a custom wildcard.',
    ],
    answer: 1,
    explanation:
      'Layouts compose with the folder hierarchy: a nested `layout.tsx` wraps only its segment and shares its state across child navigation. Route groups let you organize shared chrome without changing the URL.',
    playbook:
      'Place `app/settings/layout.tsx` with the settings sidebar and let it render `{children}` for its nested pages, keeping the global layout focused on app-wide chrome.',
  },
  {
    id: 'edge-8',
    title: 'A dynamic route param arrives as a Promise',
    category: 'Routing',
    severity: 'P2',
    symptom:
      'TypeScript warns that `params.id` does not exist, and runtime logs show a Promise when destructuring params in Next.js 15+.',
    telemetry:
      'export default async function Page({ params }) {\n  const { id } = params; // Promise warning\n}',
    prompt: 'What is the correct signature?',
    options: [
      'Use `getServerSideProps` to receive params.',
      'Type `params` as `Promise<{ id: string }>` and await it before use.',
      'Destructure params directly in a non-async Server Component; it is always synchronous.',
      'Pass params through `window.location` inside a useEffect.',
    ],
    answer: 1,
    explanation:
      'In Next.js 15+, dynamic APIs such as `params`, `searchParams`, `cookies()`, and `headers()` are asynchronous so they can be streamed and typed cleanly. Await them before reading values; metadata and page components both receive promises.',
    playbook:
      'Declare `params: Promise<{ id: string }>`, `const { id } = await params;`, and avoid awaiting params inside client components unless using the `use()` hook with a passed promise.',
  },
  {
    id: 'edge-9',
    title: 'Optimistic badge reverts after rapid click',
    category: 'Server Actions',
    severity: 'P2',
    symptom:
      'Clicking a like button rapidly shows the optimistic increment, then snaps back for a moment before the final count.',
    telemetry:
      'useOptimistic(initialLikes) updated via action\nUI flashes previous count during server round-trip',
    prompt: 'What is the likely implementation gap?',
    options: [
      'React does not support optimistic UI for buttons.',
      'The optimistic update is applied inside the same transition as the action, and the action/revalidation triggers a fresh render; use `useOptimistic` within the transition and keep the action idempotent.',
      'Wrap the count in useState and ignore the server response entirely.',
      'Use setTimeout in the client after the action returns; optimistic updates cannot use Server Actions.',
    ],
    answer: 1,
    explanation:
      '`useOptimistic` layers a temporary state over the committed value during an async action/transition. When the action finishes or the route revalidates, React replaces it with the server result. Rapid clicks require the action to be idempotent and the optimistic calculation to derive from the queued updates.',
    playbook:
      'Start the mutation in `startTransition` (or the action form flow), call `addOptimistic`, make the Server Action idempotent, and let revalidation reconcile the final value.',
  },
  {
    id: 'edge-10',
    title: 'Hydration mismatch on a relative timestamp',
    category: 'Diagnostics',
    severity: 'P2',
    symptom:
      'A timestamp renders differently on the server and client, producing a hydration warning and a client re-render.',
    telemetry:
      'Hydration failed because the initial UI does not match what was rendered on the server.\n<time>{new Date().toLocaleTimeString()}</time>',
    prompt: 'What is the clean fix?',
    options: [
      'Render the timestamp only after mounting on the client (or format it deterministically on the server and pass the string), optionally suppressing the warning only for that node.',
      'Disable hydration by adding `"use server"` to the page.',
      'Store the time in a global variable at module scope; module scope runs identically on server and client.',
      'Add `suppressHydrationWarning` to the root html element and ignore the mismatch.',
    ],
    answer: 0,
    explanation:
      'Time, locale, random values, and browser-only APIs differ between the server pre-render and the browser. Either compute deterministic output on the server and pass it to the client, or move the client-only reading into an effect/hydration-aware component.',
    playbook:
      'Compute the ISO timestamp on the server and format with a shared formatter, or render a client child that updates after mount. Use `suppressHydrationWarning` only on a known leaf difference.',
  },
  {
    id: 'edge-11',
    title: 'Route handler POST returns 405 in staging',
    category: 'Routing',
    severity: 'P1',
    symptom:
      'A client fetch to `/api/orders` works locally with GET but returns 405 Method Not Allowed for POST in staging.',
    telemetry:
      'POST /api/orders → 405\napp/api/orders/route.ts exports GET only',
    prompt: 'Why is POST rejected?',
    options: [
      'Route Handlers cannot accept POST requests in the App Router.',
      'The Route Handler module only exported a GET function; each supported HTTP method needs its own exported handler (`export async function POST`).',
      'The client must add a custom X-HTTP-Method-Override header.',
      'A page.tsx at the same route overrides POST automatically.',
    ],
    answer: 1,
    explanation:
      'Route Handlers use named exports matching HTTP methods: GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS. If POST is not exported, Next.js returns 405 for that method while still allowing other exported verbs.',
    playbook:
      'Export `POST(request: Request)` alongside any existing GET, validate the body, return `Response.json(...)` with explicit status and cache headers.',
  },
  {
    id: 'edge-12',
    title: 'Prefetched link floods the API',
    category: 'Caching & Revalidation',
    severity: 'P2',
    symptom:
      'A navigation menu with many links triggers dozens of API requests as soon as it renders.',
    telemetry:
      'Link prefetch triggered 24 requests\nmenu renders 24 <Link> cards above the fold',
    prompt: 'Which mechanism explains this?',
    options: [
      'Next.js preloads every stylesheet for every link.',
      'Links prefetch when they enter the viewport; prefetching dynamic routes can hit server/API work unless disabled or constrained with `prefetch={false}` / route strategies.',
      'The App Router eagerly renders all linked pages on the server on every request.',
      'Server Components always fetch all sibling route data.',
    ],
    answer: 1,
    explanation:
      'The App Router prefetches links as they enter the viewport to make navigation instant. For dynamic or expensive routes, this can trigger extra server work and data fetches. Control it with `prefetch={false}` or by keeping heavy work behind Suspense/cached loaders.',
    playbook:
      'Avoid prefetching long lists of dynamic links, use `prefetch={false}` for expensive routes, and cache shared loaders/tags so prefetch requests stay cheap.',
  },
];

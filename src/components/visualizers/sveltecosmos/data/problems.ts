export type SvelteForgeCategory =
  | 'Runes'
  | 'Reactivity'
  | 'Compiler'
  | 'Templates'
  | 'SvelteKit'
  | 'Hydration';

export interface SvelteForgeTrial {
  id: string;
  title: string;
  category: SvelteForgeCategory;
  difficulty: 'Apprentice' | 'Journeyman' | 'Master';
  symptom: string;
  source: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  forged: string;
}

export const SVELTE_FORGE_CATEGORIES: SvelteForgeCategory[] = [
  'Runes',
  'Reactivity',
  'Compiler',
  'Templates',
  'SvelteKit',
  'Hydration',
];

export const SVELTE_FORGE_TRIALS: SvelteForgeTrial[] = [
  {
    id: 'forge-1',
    title: 'Reassigned value keeps stale derived total',
    category: 'Runes',
    difficulty: 'Apprentice',
    symptom: 'The derived total never updates when quantity changes even though both runes look correct.',
    source: `let price = $state(10)\nlet qty = $state(2)\nlet total = price * qty\n\n// total never changes after qty++`,
    prompt: 'Which fix makes total reactive?',
    options: [
      'Wrap the expression in `$derived(price * qty)` so the compiler tracks both signal reads.',
      'Replace `$state` with `writable` from svelte/store; stores are required for arithmetic.',
      'Move `let total` inside an `$effect` and call `$invalidate(total)`.',
      'Use `export let total` so Svelte exports the computed value.',
    ],
    answer: 0,
    explanation:
      'In runes mode, a plain `let total = price * qty` runs once during component initialization. `$derived(...)` creates a reactive derived signal that recomputes lazily when `price` or `qty` changes.',
    forged: 'let total = $derived(price * qty)',
  },
  {
    id: 'forge-2',
    title: 'Mutating $state.raw array does not re-render',
    category: 'Reactivity',
    difficulty: 'Apprentice',
    symptom: 'A list built with `$state.raw` for performance stays at its initial length after the add button pushes a value.',
    source: `let items = $state.raw(['a', 'b'])\n\nfunction add() {\n  items.push('c') // UI unchanged\n}`,
    prompt: 'Why does `push` not trigger an update?',
    options: [
      '$state.raw disables reactivity permanently and cannot be used in templates.',
      '$state.raw is intentionally shallow: in-place mutation of the array is not tracked, so reassign the value (`items = [...items, "c"]`) to notify readers.',
      'Svelte forbids arrays inside $state; only objects are supported.',
      'The template must use `{#key items}` before arrays can update.',
    ],
    answer: 1,
    explanation:
      'Normal `$state` deep-proxies arrays and objects, but `$state.raw` opts out of deep reactivity for performance (useful for large immutable structures). With raw state, the binding only notices a new assignment, not a `.push()` on the same array.',
    forged: 'items = [...items, "c"] // reassign raw state, or use $state(...) when deep mutation is needed',
  },
  {
    id: 'forge-3',
    title: 'Effect runs forever',
    category: 'Runes',
    difficulty: 'Journeyman',
    symptom: 'A component locks the browser because an `$effect` keeps scheduling itself.',
    source: `let count = $state(0)\n$effect(() => {\n  count = count + 1\n  console.log(count)\n})`,
    prompt: 'What caused the infinite effect loop?',
    options: [
      '$effect cannot contain console.log in Svelte 5.',
      'The effect reads and writes `count`; writing a dependency marks the effect dirty again, so it re-runs endlessly. Keep effects for external synchronization and derive state instead.',
      'The compiler treats `$effect` as a render loop unless placed in onMount.',
      'count must be declared with `$derived` to be read inside an effect.',
    ],
    answer: 1,
    explanation:
      'Effects track signals read synchronously during execution. Writing back to a tracked signal re-triggers the same effect. Derived values should use `$derived`; effects should synchronize with external systems (DOM APIs, subscriptions) and clean up.',
    forged: 'let count = $state(0)\nconst doubled = $derived(count * 2)\n$effect(() => { console.log(doubled); return () => cleanup() })',
  },
  {
    id: 'forge-4',
    title: 'Props destructured and mutated',
    category: 'Runes',
    difficulty: 'Journeyman',
    symptom: 'A child input component edits its `value` prop directly and the parent never learns about the change.',
    source: `let { value } = $props()\n\nfunction update(next) {\n  value = next // parent state not updated\n}`,
    prompt: 'What is the correct Svelte 5 binding pattern?',
    options: [
      'Declare the prop with `$bindable()` and dispatch an `update:value` event as in Vue.',
      'Keep normal props readonly and use a callback prop for explicit updates, or declare `let { value = $bindable() } = $props()` when the parent uses `bind:value`.',
      'Import `createEventDispatcher` and dispatch an `update:value` event; two-way binding is required.',
      'Mutate the prop directly; Svelte syncs parent automatically via two-way binding by default.',
    ],
    answer: 1,
    explanation:
      'Props are owned by the parent and are readonly unless explicitly declared with `$bindable()` (which only works when the parent opts in with `bind:`). For explicit data flow, accept a callback prop like `onchange`; use `$bindable` intentionally for form controls.',
    forged: 'let { value = $bindable() } = $props(); // parent: <Input bind:value={name} />',
  },
  {
    id: 'forge-5',
    title: 'Each block reorders inputs with wrong values',
    category: 'Templates',
    difficulty: 'Apprentice',
    symptom: 'Sorting a list of todo rows moves typed input values to the wrong items.',
    source: `{#each todos as todo, index (index)}\n  <input bind:value={todo.text} />\n{/each}`,
    prompt: 'How should the each block be keyed?',
    options: [
      'Remove the key expression; each blocks always diff by object identity.',
      'Use the stable id: `{#each todos as todo (todo.id)}` so DOM and bindings travel with the item.',
      'Use the item text as the key; text never changes in inputs.',
      'Wrap each input in `{#key index}` to force remounts.',
    ],
    answer: 1,
    explanation:
      'Keyed each blocks use the key expression to decide which DOM nodes and component instances survive reordering. Index keys bind identity to position; sorting then places stale input state on the new row data.',
    forged: '{#each todos as todo (todo.id)} <input bind:value={todo.text} /> {/each}',
  },
  {
    id: 'forge-6',
    title: 'Template expression runs on every state change',
    category: 'Compiler',
    difficulty: 'Journeyman',
    symptom: 'A template calls a helper `computeRows()` that runs on every update, even updates to unrelated state.',
    source: `<script>\n  let filter = $state('all')\n  function computeRows() {\n    return rows.filter(r => filter === 'all' || r.kind === filter)\n  }\n</script>\n{#each computeRows() as row}...{/each}`,
    prompt: 'Which change lets the compiler memoize the derived list?',
    options: [
      'Mark the helper `async` so Svelte schedules it once.',
      'Compute rows with `$derived(...)` (or a derived/`$derived.by` value) so dependency tracking only recomputes when rows/filter change.',
      'Wrap the each block in `$effect` and assign to a regular variable.',
      'Use `$state.raw` for the rows array; helper calls still run every time.',
    ],
    answer: 1,
    explanation:
      'Template function calls are re-evaluated whenever the component updates. `$derived` creates a tracked graph node with dependency-based invalidation and avoids needless work on unrelated updates.',
    forged: 'const visibleRows = $derived.by(() => rows.filter(r => filter === "all" || r.kind === filter))',
  },
  {
    id: 'forge-7',
    title: 'Bindable prop warning in child',
    category: 'Runes',
    difficulty: 'Journeyman',
    symptom: 'The child declares a `$bindable` prop, but the parent still renders a one-way value and the binding never updates back.',
    source: `<!-- Parent -->\n<Slider value={volume} />\n<!-- Child -->\nlet { value = $bindable(0) } = $props()`,
    prompt: 'Why is the child unable to update the parent?',
    options: [
      '`$bindable` only works in SvelteKit server components.',
      'A bindable prop only syncs when the parent uses `bind:value={volume}`; passing `value={volume}` remains one-way.',
      'Bindable props can only hold strings, not numbers.',
      'The child must call `$commit()` after every assignment.',
    ],
    answer: 1,
    explanation:
      '`$bindable()` marks the child side of a two-way contract, but the parent still has to opt in with `bind:`. Without it, the prop behaves like a normal one-way value and child writes do not propagate.',
    forged: '<Slider bind:value={volume} />',
  },
  {
    id: 'forge-8',
    title: 'SSR crash reading localStorage in module scope',
    category: 'SvelteKit',
    difficulty: 'Journeyman',
    symptom: 'A route throws “localStorage is not defined” during server-side rendering even though browser navigation works.',
    source: `<script>\n  const savedTheme = localStorage.getItem('theme')\n  let theme = $state(savedTheme ?? 'dark')\n</script>`,
    prompt: 'Which pattern is SSR-safe?',
    options: [
      'Wrap the read in `if (typeof localStorage !== "undefined")` during init and update in `onMount` / `$effect` on the client; or read it inside a browser-only data loader.',
      'Move localStorage to the module top-level of +layout.server.js so it is shared.',
      'Add `export const ssr = false` to every component.',
      'Use sessionStorage; it is available in Node.js server runtimes.',
    ],
    answer: 0,
    explanation:
      'SvelteKit renders components on the server where browser globals do not exist. Guard browser reads with `browser` from `$app/environment` or initialize in `onMount`/`$effect` so the SSR output matches the client before hydration.',
    forged: 'let theme = $state("dark")\nonMount(() => { theme = localStorage.getItem("theme") ?? "dark" })',
  },
  {
    id: 'forge-9',
    title: 'Hydration mismatch on Date.now',
    category: 'Hydration',
    difficulty: 'Master',
    symptom: 'A chat timestamp differs between server HTML and client hydration, triggering a mismatch warning.',
    source: `<p>Sent {new Date().toLocaleTimeString()}</p>`,
    prompt: 'What is the cleanest fix?',
    options: [
      'Disable SSR for the whole app.',
      'Render a deterministic server value (e.g., ISO from the server loader) or defer the relative/local time to an `onMount` effect so the initial client markup matches the server.',
      'Add `{#key Date.now()}` around the paragraph.',
      'Store Date.now() in a module-level constant; modules evaluate identically in both runtimes.',
    ],
    answer: 1,
    explanation:
      'Hydration expects the first client render to match server HTML. Time, locale, and random values differ across runtimes. Either compute the formatted date on the server and pass it down, or render a stable placeholder and update after mount.',
    forged: '<script>let time = $state(""); onMount(() => time = new Date().toLocaleTimeString())</script>\n<p>Sent {time || "—"}</p>',
  },
  {
    id: 'forge-10',
    title: 'Store subscription leaks on navigation',
    category: 'Reactivity',
    difficulty: 'Master',
    symptom: 'Each visit to a page adds another interval that updates the same store, so updates speed up over time.',
    source: `$effect(() => {\n  const id = setInterval(() => tick.update(n => n + 1), 1000)\n  // no cleanup returned\n})`,
    prompt: 'How should the effect clean up?',
    options: [
      'Return a teardown function that calls `clearInterval(id)`; Svelte runs cleanup before the next effect execution and on destroy.',
      'Wrap `setInterval` in try/catch so failed timers are ignored.',
      'Call `$effect.stop()` at the end of the effect body.',
      'Store the interval id on window and clear it in a setTimeout.',
    ],
    answer: 0,
    explanation:
      'Effects can return a cleanup function, just like React effects. Svelte invokes it when dependencies change and when the component is destroyed, preventing intervals, listeners, and subscriptions from leaking.',
    forged: '$effect(() => {\n  const id = setInterval(() => tick.update(n => n + 1), 1000)\n  return () => clearInterval(id)\n})',
  },
  {
    id: 'forge-11',
    title: 'Transition never plays on keyed list item',
    category: 'Templates',
    difficulty: 'Journeyman',
    symptom: 'Removing an item from a keyed each block disappears instantly without a transition.',
    source: `{#each items as item (item.id)}\n  <li>{item.name}</li>\n{/each}`,
    prompt: 'What is missing for Svelte transitions to run on removal?',
    options: [
      'Transitions only work on elements inside components, not in each blocks.',
      'Add a transition directive and make sure the block is keyed and the item stays in the DOM until the out transition finishes (use `{#each}` with keys and import the transition from `svelte/transition`).',
      'Wrap the list in `{#await}` so removal is asynchronous.',
      'Mark the item as `$state.raw` before removing it.',
    ],
    answer: 1,
    explanation:
      'Svelte keyed each blocks keep the removed DOM node alive for out transitions. Import the transition (`fade`, `fly`, etc.), apply it with `transition:` or `in:`/`out:`, and ensure the element is keyed so Svelte knows which node is leaving.',
    forged: '<script>import { fade } from "svelte/transition"</script>\n{#each items as item (item.id)}\n  <li transition:fade>{item.name}</li>\n{/each}',
  },
  {
    id: 'forge-12',
    title: 'Snippet rendered as component in template',
    category: 'Templates',
    difficulty: 'Master',
    symptom: 'A reusable markup snippet fails to render because the render tag never invokes it.',
    source: `{#snippet badge(label)}\n  <span class="badge">{label}</span>\n{/snippet}\n\n{@render badge}`,
    prompt: 'How do you invoke a snippet correctly?',
    options: [
      'Call it like a component: `<Badge label="New" />`.',
      'Use the render tag with parentheses: `{@render badge("New")}`.',
      'Pass the snippet into `$effect` as a callback.',
      'Snippets are automatically rendered once per file; no invocation is needed.',
    ],
    answer: 1,
    explanation:
      'Snippets are reusable chunks of template declared with `{#snippet name(params)}` and rendered with `{@render name(args)}`. Without invoking it, the render tag receives the snippet function rather than its rendered output.',
    forged: '{@render badge("New")}',
  },
];

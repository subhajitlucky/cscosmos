export type VueClinicCategory =
  | 'Reactivity'
  | 'Components'
  | 'Templates'
  | 'Composition'
  | 'Performance'
  | 'Ecosystem';

export interface VueClinicCase {
  id: string;
  title: string;
  category: VueClinicCategory;
  difficulty: 'Starter' | 'Intermediate' | 'Advanced';
  observation: string;
  code: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  patch: string;
}

export const VUE_CLINIC_CATEGORIES: VueClinicCategory[] = [
  'Reactivity',
  'Components',
  'Templates',
  'Composition',
  'Performance',
  'Ecosystem',
];

export const VUE_CLINIC_CASES: VueClinicCase[] = [
  {
    id: 'vue-1',
    title: 'Destructured reactive object went cold',
    category: 'Reactivity',
    difficulty: 'Starter',
    observation: 'Template stops updating after pulling `count` out of a reactive object.',
    code: `const state = reactive({ count: 0 })\nconst { count } = state\n\nfunction inc() {\n  count++ // UI never updates\n}`,
    prompt: 'Why does `count++` not trigger a render?',
    options: [
      'Reactive objects cannot be destructured in `<script setup>`.',
      'Destructuring reads a plain number value and loses the proxy property link; use `toRefs` / `toRef` or keep `state.count`.',
      'The function must be async before Vue tracks the write.',
      '`reactive` only tracks DOM events, not function calls.',
    ],
    answer: 1,
    explanation:
      'A Proxy tracks gets and sets on properties accessed through the proxy. `const { count } = state` copies the current number into a local binding, so incrementing the local variable never touches the proxy.',
    patch: 'const state = reactive({ count: 0 }); or const { count } = toRefs(state) and mutate count.value.',
  },
  {
    id: 'vue-2',
    title: 'Computed value never recalculates',
    category: 'Reactivity',
    difficulty: 'Starter',
    observation: 'A derived total stays at its first value even as the quantity input changes.',
    code: `const price = ref(10)\nconst qty = ref(2)\nlet total = price.value * qty.value\n\nfunction add() { qty.value++ }`,
    prompt: 'What should replace `let total = ...`?',
    options: [
      'Wrap total in `watchEffect` and mutate a local variable.',
      'Use `computed(() => price.value * qty.value)` so Vue tracks dependencies and caches the derived value.',
      'Make total a `reactive` object with one property.',
      'Add `v-once` to the template binding.',
    ],
    answer: 1,
    explanation:
      'A plain expression runs once during setup. `computed` tracks the reactive reads inside its getter and re-evaluates lazily whenever price or qty changes.',
    patch: 'const total = computed(() => price.value * qty.value); render total.value in the template.',
  },
  {
    id: 'vue-3',
    title: 'Prop mutated directly in child',
    category: 'Components',
    difficulty: 'Starter',
    observation: 'Vue warns about a readonly prop and the parent value drifts out of sync.',
    code: `const props = defineProps<{ open: boolean }>()\nfunction close() {\n  props.open = false // warning\n}`,
    prompt: 'What is the idiomatic Vue data flow fix?',
    options: [
      'Cast props to any so Vue stops tracking the mutation.',
      'Emit an `update:open` event (or use `defineModel()` for v-model) and let the parent own the state change.',
      'Copy props into a module-level variable and mutate that.',
      'Disable Vue devtools warnings in vite.config.',
    ],
    answer: 1,
    explanation:
      'Props form a one-way down binding. Mutating a prop breaks the single source of truth and Vue warns in development. Emit an event or use `v-model`/`defineModel` to request the change from the owner.',
    patch: 'const emit = defineEmits<{ close: [] }>(); function handleClose() { emit("close") } — or `const open = defineModel<boolean>()`.',
  },
  {
    id: 'vue-4',
    title: 'v-for without a stable key',
    category: 'Templates',
    difficulty: 'Starter',
    observation: 'Reordering rows shuffles local input values and checkbox state.',
    code: `<li v-for="(row, index) in rows" :key="index">\n  <input :value="row.label" />\n</li>`,
    prompt: 'Why does state jump to the wrong row after sorting?',
    options: [
      '`:key` must always be the `index` for DOM reuse.',
      'The index keys positions, not rows; after sorting, Vue patches the old row instance with new data and keeps stale DOM state.',
      'Inputs cannot live inside `v-for` unless wrapped in a form.',
      'Vue requires keys to include the component name prefix.',
    ],
    answer: 1,
    explanation:
      'Keys are identities. Index keys make Vue treat the row at position 0 as the same instance before and after sorting, so local DOM state and component state stay attached to the position instead of the record.',
    patch: '<li v-for="row in rows" :key="row.id"> so the key follows the record wherever it moves.',
  },
  {
    id: 'vue-5',
    title: 'Watch missing nested changes',
    category: 'Reactivity',
    difficulty: 'Intermediate',
    observation: 'A watcher fires when the object reference changes but not when an inner property changes.',
    code: `const filters = reactive({ status: 'open', page: 1 })\nwatch(filters, () => load(filters))`,
    prompt: 'How do you observe deep property changes?',
    options: [
      'Use `watch(filters, ..., { deep: true })` or watch a getter that returns the specific reactive fields.',
      'Call `Object.freeze(filters)` before passing it to watch.',
      'Watch a copy created with `{ ...filters }`; it stays linked.',
      'Nested properties are never reactive in Vue 3.',
    ],
    answer: 0,
    explanation:
      'By default, `watch` compares the source identity. Reactive property writes inside the same object do not change that identity. `deep: true` traverses nested properties, or watch a getter such as `() => filters.status` for a narrower, cheaper dependency.',
    patch: 'watch(() => ({ ...filters }), () => load(filters), { deep: true }) — or watch specific fields individually.',
  },
  {
    id: 'vue-6',
    title: 'Ref lost across function calls',
    category: 'Composition',
    difficulty: 'Intermediate',
    observation: 'Template ref for an input is always null when a helper function tries to focus it on mount.',
    code: `const inputEl = ref<HTMLInputElement | null>(null)\nonMounted(() => focusLater())\nfunction focusLater() {\n  inputEl.value?.focus()\n}`,
    prompt: 'What is the most likely template/setup mismatch?',
    options: [
      'Template refs only work in Options API.',
      'The ref name in `<template ref="...">` must match the setup ref; also the element is only populated after mount, and `v-if` delays it until rendered.',
      '`onMounted` runs before the DOM exists in Vue.',
      'Template refs must be declared with `shallowRef` and `reactive`.',
    ],
    answer: 1,
    explanation:
      'Vue wires template refs by matching the `ref="inputEl"` attribute with a setup variable of the same name. After mount the populated element can be focused; if the element is behind `v-if`, wait for `nextTick` after the condition becomes true.',
    patch: 'Add `ref="inputEl"` to the input and await `nextTick()` if the element is rendered conditionally.',
  },
  {
    id: 'vue-7',
    title: 'Provide/inject arrives undefined',
    category: 'Composition',
    difficulty: 'Intermediate',
    observation: 'A deeply nested component injects a theme key and gets `undefined` at runtime.',
    code: `// Parent setup\nprovide('theme', 'midnight')\n// Deep child setup\nconst theme = inject('theme')`,
    prompt: 'Which scenario causes the injection to fail?',
    options: [
      'Provide/inject only works for reactive objects, never strings.',
      'The child is not actually a descendant of the providing component (or the key string differs); provide must run in an ancestor setup.',
      'The child must call inject inside onMounted.',
      'Keys must be Symbols registered in app.config.',
    ],
    answer: 1,
    explanation:
      'Provide writes into the current component instance’s provides map; inject walks the parent chain. Siblings, portal-like teleports outside the subtree, or mismatched keys/timing return the default (undefined). Use a Symbol key and a default value to make failures obvious.',
    patch: 'Ensure the provider wraps the child tree, use a shared injection key Symbol, and supply a fallback: inject(THEME_KEY, "light").',
  },
  {
    id: 'vue-8',
    title: 'v-model listener name mismatch',
    category: 'Components',
    difficulty: 'Intermediate',
    observation: 'A custom input with `v-model` updates the parent once but subsequent edits are ignored.',
    code: `<!-- Parent -->\n<BaseInput v-model="email" />\n<!-- Child -->\nconst props = defineProps<{ value: string }>()\nconst emit = defineEmits<{ input: [value: string] }>()`,
    prompt: 'Why does Vue 3 custom v-model not subscribe correctly?',
    options: [
      '`v-model` on components compiles to `modelValue` prop + `update:modelValue` event in Vue 3.',
      'The child must emit both `input` and `change` events.',
      '`v-model` requires a watcher in the parent.',
      'Custom components cannot use v-model without Vuelidate.',
    ],
    answer: 0,
    explanation:
      'Vue 3 standardizes custom v-model on the `modelValue` prop and `update:modelValue` listener (and optional `v-model:name` arguments). The child’s `input` event is not wired to the parent binding.',
    patch: 'defineProps<{ modelValue: string }>(); emit("update:modelValue", value) — or use `const model = defineModel<string>()`.',
  },
  {
    id: 'vue-9',
    title: 'Watcher fires before DOM updates',
    category: 'Reactivity',
    difficulty: 'Intermediate',
    observation: 'After changing `visible = true`, code reads an element height and gets 0.',
    code: `watch(visible, () => {\n  console.log(panel.value?.offsetHeight) // 0\n})`,
    prompt: 'What is the correct timing hook for DOM reads after a reactive change?',
    options: [
      'Use `{ flush: "post" }` or `nextTick()` so the callback runs after Vue flushes the DOM update.',
      'Use `{ immediate: true }`; it runs after paint.',
      'Set `visible` inside onMounted instead.',
      'Reactive updates and DOM patches always happen synchronously.',
    ],
    answer: 0,
    explanation:
      'By default watchers run in the pre-flush phase before the component re-renders. DOM measurements need the post-flush queue: `{ flush: "post" }` or await `nextTick()` inside the watcher/handler.',
    patch: 'watch(visible, async () => { await nextTick(); measure() }) or watch(visible, measure, { flush: "post" }).',
  },
  {
    id: 'vue-10',
    title: 'v-html rendered unsafe markup',
    category: 'Templates',
    difficulty: 'Advanced',
    observation: 'User-written comments rendered with `v-html` execute an event handler in other users’ browsers.',
    code: `<div v-html="comment.body" />`,
    prompt: 'What is the safe rendering strategy?',
    options: [
      'Use `v-html` but strip only `<script>` tags with a regex.',
      'Render comment text as text interpolation (escaped) or sanitize with a maintained sanitizer like DOMPurify before allowing limited HTML; never trust raw user HTML.',
      'Base64 encode the comment before v-html.',
      'Add `rel="noopener"` to the container.',
    ],
    answer: 1,
    explanation:
      '`v-html` injects raw HTML, so `onerror`, `onclick`, SVG, and javascript URLs can execute in the page origin. Text interpolation escapes automatically; when rich HTML is required, sanitize server-side/client-side with a vetted library and a strict allowlist.',
    patch: 'Use `{{ comment.body }}` for plain text, or `v-html="sanitize(comment.body)"` with DOMPurify configured to allow only safe tags.',
  },
  {
    id: 'vue-11',
    title: 'Large list freezes typing',
    category: 'Performance',
    difficulty: 'Advanced',
    observation: 'A 5,000-row table makes every filter keystroke lag for hundreds of milliseconds.',
    code: `<input v-model="query" />\n<tr v-for="row in filteredRows" :key="row.id">`,
    prompt: 'Which combination addresses the bottleneck?',
    options: [
      'Use `shallowRef` for rows, compute filtered rows with `computed`, debounce input or use `useDeferredValue`-style deferred updates, and virtualize the visible rows.',
      'Remove `:key` so Vue reuses fewer DOM nodes.',
      'Wrap every cell text in a separate component.',
      'Replace v-model with keyup and ignore the list size.',
    ],
    answer: 0,
    explanation:
      'Thousands of DOM nodes and re-rendering every row per keystroke dominate. Virtualization caps DOM nodes, computed/memoized filtering avoids redundant work, and deferring or debouncing input lets urgent typing render first.',
    patch: 'Use a virtual scroller (vue-virtual-scroller/TanStack Virtual) and `useDeferredValue` / debounce for query updates; mark big immutable arrays with shallowRef.',
  },
  {
    id: 'vue-12',
    title: 'Store state mutated outside an action',
    category: 'Ecosystem',
    difficulty: 'Advanced',
    observation: 'A component writes directly to a Pinia store state property and debugging tools lose the mutation trace.',
    code: `// component\nstore.cart.items.push(newItem)\nstore.total = store.total + price`,
    prompt: 'What is the recommended Pinia pattern?',
    options: [
      'Direct mutation is always preferred because Pinia has no devtools integration.',
      'Define mutations as actions in the store and call them from components; getters stay derived instead of duplicated mutable totals.',
      'Replace the store with a global reactive object imported everywhere.',
      'Freeze the store state before reading it in components.',
    ],
    answer: 1,
    explanation:
      'Pinia intentionally allows direct state mutation, but encapsulating changes in named actions makes devtools timelines, tests, persistence, and side effects predictable. Derived values belong in getters/computed rather than manually mirrored `total` fields.',
    patch: 'Add store actions like addToCart(item) and derive total through a getter; components commit intent through the action.',
  },
];

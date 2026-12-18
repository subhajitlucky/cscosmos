export type ReactClinicCategory =
  | 'Hooks'
  | 'Rendering'
  | 'State & Data'
  | 'Performance'
  | 'Concurrent'
  | 'Server Components';

export interface ReactClinicCase {
  id: string;
  title: string;
  category: ReactClinicCategory;
  difficulty: 'Foundation' | 'Intermediate' | 'Advanced';
  symptom: string;
  code: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  fix: string;
}

export const REACT_CLINIC_CATEGORIES: ReactClinicCategory[] = [
  'Hooks',
  'Rendering',
  'State & Data',
  'Performance',
  'Concurrent',
  'Server Components',
];

export const REACT_CLINIC_CASES: ReactClinicCase[] = [
  {
    id: 'clinic-1',
    title: 'The interval that keeps the first count',
    category: 'Hooks',
    difficulty: 'Foundation',
    symptom:
      'A timer logs `count = 0` forever even after the button increments state several times.',
    code: `useEffect(() => {\n  const id = setInterval(() => {\n    console.log(count);\n  }, 1000);\n  return () => clearInterval(id);\n}, []);`,
    prompt: 'Why is the logged value frozen at the first render?',
    options: [
      'setInterval cannot read React state inside effects.',
      'The effect captured the first render’s `count` value in a closure; the empty dependency array never re-subscribes.',
      'React pauses intervals when state changes unless startTransition is used.',
      'console.log is memoized by the browser until the page reloads.',
    ],
    answer: 1,
    explanation:
      'Each render creates fresh variables and callbacks. The effect only ran once, so its callback still points at the first render’s `count` binding. After the first render the timer keeps reading that stale closure.',
    fix: 'Use the functional updater `setCount(c => c + 1)` inside the timer, or include `count` in dependencies and re-create the interval, or mirror the latest value in a ref.',
  },
  {
    id: 'clinic-2',
    title: 'The effect that resets the form on every keystroke',
    category: 'Hooks',
    difficulty: 'Foundation',
    symptom:
      'Typing one character resets a draft object and re-fetches data, even though only a local input changed.',
    code: `useEffect(() => {\n  loadProfile({ name, email });\n}, [profile]);`,
    prompt: 'What is the dependency bug?',
    options: [
      'Effects cannot depend on objects, only primitive strings.',
      'The effect depends on the whole `profile` object, which is recreated each render, instead of the stable primitive fields it actually reads.',
      'loadProfile always resets the form and cannot be fixed in the effect.',
      'React ignores effect cleanup functions inside form components.',
    ],
    answer: 1,
    explanation:
      'Object identity changes every time a component re-renders if the object is created inline. Depending on a brand-new object makes the effect run after every render unless the data is stable or only primitive fields are listed.',
    fix: 'Depend on the specific primitive fields (`[name, email]`), memoize the object with `useMemo`, or lift the fetch out of the render-time object creation.',
  },
  {
    id: 'clinic-3',
    title: 'The list that keeps old focus',
    category: 'Rendering',
    difficulty: 'Foundation',
    symptom:
      'Reordering a list of inputs moves the wrong typed values and focus jumps to a different row.',
    code: `items.map((item, index) => (\n  <TodoRow key={index} item={item} />\n));`,
    prompt: 'Why does React associate the wrong DOM node with each todo?',
    options: [
      'React forbids rendering inputs inside arrays.',
      'The array index is not a stable identity; after reorder it maps different item data onto the same keyed component instance.',
      'The key prop must be placed on the wrapper div instead of the child component.',
      'React only reuses DOM nodes when the key is a number.',
    ],
    answer: 1,
    explanation:
      'Keys tell the reconciler which component instance owns which element across renders. Using array index means a reordered todo gets the previous instance at that position, carrying over uncontrolled input state and focus.',
    fix: 'Use a stable id from the data as `key={item.id}` so identity travels with the item, not the position.',
  },
  {
    id: 'clinic-4',
    title: 'The handler that reads yesterday’s state',
    category: 'State & Data',
    difficulty: 'Intermediate',
    symptom:
      'Two rapid clicks on a counter button only add one, even though each handler calls setCount(count + 1).',
    code: `function handleClick() {\n  setCount(count + 1);\n  setCount(count + 1);\n}`,
    prompt: 'Why do two updates collapse into one increment?',
    options: [
      'React deduplicates calls that happen in the same millisecond.',
      'Both calls read the same render’s `count` and queue the same next value; use functional updaters to compute from the previous queued state.',
      'setCount only accepts a number once per event handler.',
      'React batches clicks and only runs the last handler in the event.',
    ],
    answer: 1,
    explanation:
      'Within one render, `count` is a fixed constant. Both updates queue `count + 1` using that same value, so React applies the identical result twice. Functional updaters receive the pending state from the queue.',
    fix: 'Call `setCount(c => c + 1)` twice (or once with `c => c + 2`) so each updater receives the latest queued value.',
  },
  {
    id: 'clinic-5',
    title: 'The effect loop with a new array',
    category: 'Hooks',
    difficulty: 'Intermediate',
    symptom:
      'A component fetches in an endless loop: every response triggers another request immediately.',
    code: `const filters = options.filter(Boolean);\nuseEffect(() => {\n  fetchResults(filters);\n}, [filters]);`,
    prompt: 'What causes the repeated effect runs?',
    options: [
      'fetchResults mutates global state that restarts the effect.',
      '`options.filter(Boolean)` creates a new array identity on every render, so the dependency changes each time.',
      'Effects rerun whenever their callback returns a promise.',
      'The `Boolean` constructor is not allowed inside render.',
    ],
    answer: 1,
    explanation:
      'Even if the array has identical contents, `.filter` allocates a new reference every render. React compares dependencies with `Object.is`, so `filters !== previousFilters` and the effect runs again.',
    fix: 'Compute filters with `useMemo` keyed on the stable options, list the primitive options in the effect dependency array, or move the derivation inside the effect.',
  },
  {
    id: 'clinic-6',
    title: 'The context value that rerenders the world',
    category: 'Performance',
    difficulty: 'Intermediate',
    symptom:
      'Typing in a search box rerenders every consumer of a theme context even though the theme never changed.',
    code: `<ThemeContext.Provider value={{ theme, toggle }}>\n  <SearchBox />\n  <DeepTree />\n</ThemeContext.Provider>`,
    prompt: 'Why do consumers receive a new value on every keystroke?',
    options: [
      'Context always bypasses memoization and rerenders all children.',
      'The provider’s `value` object is recreated inline every render, so its identity changes for all consumers.',
      'SearchBox updates the theme when its input changes.',
      'useContext forces the provider to remount its children.',
    ],
    answer: 1,
    explanation:
      'Context compares the value prop identity. A fresh `{ theme, toggle }` object on each parent render causes every `useContext(ThemeContext)` consumer to re-render, even if the theme string is unchanged.',
    fix: 'Memoize the context value with `useMemo(() => ({ theme, toggle }), [theme])`, split stable actions from changing state, or move the provider so unrelated state updates do not recreate it.',
  },
  {
    id: 'clinic-7',
    title: 'Memoized child still rerenders',
    category: 'Performance',
    difficulty: 'Intermediate',
    symptom:
      'A `React.memo` row still rerenders every time the parent updates because of an inline callback prop.',
    code: `<MemoRow\n  item={item}\n  onToggle={() => toggle(item.id)}\n/>`,
    prompt: 'Which prop breaks memoization?',
    options: [
      '`item`, because objects can never be memoized.',
      '`onToggle`, because the inline arrow creates a brand-new function on each parent render.',
      'React.memo only works on Class components.',
      'The row has no key prop, so memo is disabled.',
    ],
    answer: 1,
    explanation:
      'Shallow comparison sees a new function reference for `onToggle` every render, so `React.memo` considers the props changed. The inline arrow defeats the optimization.',
    fix: 'Wrap the handler with `useCallback` using its real dependencies, or pass a stable `item.id` and let the row invoke a stable handler.',
  },
  {
    id: 'clinic-8',
    title: 'A below-the-fold component blocks first paint',
    category: 'Concurrent',
    difficulty: 'Advanced',
    symptom:
      'A heavy chart bundle delays the entire page’s first meaningful paint even though it is far below the fold.',
    code: `import HeavyChart from './HeavyChart';\n\nexport function Dashboard() {\n  return (\n    <main>\n      <Header />\n      <HeavyChart />\n    </main>\n  );\n}`,
    prompt: 'Which React mechanism ships the shell first and reveals the chart when its code resolves?',
    options: [
      'Wrap HeavyChart in a Server Component and move it to the client.',
      'Use React.lazy(() => import(...)) with Suspense and a meaningful fallback, or defer loading until the section is visible.',
      'Add startTransition around the import statement in module scope.',
      'Place the chart inside a useEffect after rendering an empty div; that is the only supported pattern.',
    ],
    answer: 1,
    explanation:
      'React.lazy splits the component into a separate chunk, and Suspense lets the rest of the page commit while the code loads. startTransition helps mark non-urgent updates, but it does not split or fetch a module by itself.',
    fix: 'Lazy-load the heavy chart behind Suspense with a skeleton fallback; consider intersection-based mounting if it is far below the fold.',
  },
  {
    id: 'clinic-9',
    title: 'Suspense fallback flashes during fast transitions',
    category: 'Concurrent',
    difficulty: 'Advanced',
    symptom:
      'Switching tabs hides already loaded content behind a spinner for a moment before showing the next tab.',
    code: `function Tabs({ tab }) {\n  return (\n    <Suspense fallback={<Spinner />}>\n      <TabPanel tab={tab} />\n    </Suspense>\n  );\n}`,
    prompt: 'What React 18+ tool keeps the previous UI visible while the new tree prepares?',
    options: [
      'A global loading boolean that hides the Suspense boundary.',
      'startTransition around the tab update so React keeps showing the current UI until the new content is ready (or use useDeferredValue for derived UI).',
      'Changing the Suspense fallback to null so nothing unmounts.',
      'Wrapping Suspense in React.memo with an empty dependency list.',
    ],
    answer: 1,
    explanation:
      'Transitions mark the update as interruptible and non-urgent. React can keep the previous committed screen visible while preparing the next one instead of immediately showing the fallback.',
    fix: 'Call `startTransition(() => setTab(nextTab))` for the tab switch, keep the Suspense boundary settled, and pair it with `useTransition` if you need a pending indicator.',
  },
  {
    id: 'clinic-10',
    title: 'Server component imports a browser API',
    category: 'Server Components',
    difficulty: 'Intermediate',
    symptom:
      'A page crashes during rendering with “window is not defined” after moving a component into the App Router server tree.',
    code: `// app/dashboard/page.tsx (Server Component by default)\nexport default function Page() {\n  const width = window.innerWidth;\n  return <p>Width: {width}</p>;\n}`,
    prompt: 'What is the correct boundary fix?',
    options: [
      'Add `"use server"` at the top so the component runs in the browser.',
      'Move the browser-dependent measurement into a Client Component marked `"use client"` and render it from the server page.',
      'Replace window.innerWidth with globalThis.innerWidth; server runtimes expose it.',
      'Disable static rendering for the route; Server Components never run on the server.',
    ],
    answer: 1,
    explanation:
      'Server Components run on the server where browser globals do not exist. Interactive or browser-dependent logic must live in a Client Component inside a `"use client"` module boundary; server pages can render it as a child.',
    fix: 'Create a small Client Component that reads `window` inside an effect or event handler, then compose it into the Server Component page.',
  },
  {
    id: 'clinic-11',
    title: 'Server Action lets an error crash the page',
    category: 'State & Data',
    difficulty: 'Advanced',
    symptom:
      'A failed save action throws, and no inline error appears near the form; the whole route shows the error overlay.',
    code: `'use server';\nexport async function save(formData: FormData) {\n  const res = await fetch('/api/save', { method: 'POST' });\n  if (!res.ok) throw new Error('save failed');\n}`,
    prompt: 'Which pattern gives the form a recoverable error state?',
    options: [
      'Catch errors inside the action and return a typed result the form can inspect, then render inline feedback (or use useActionState with error boundaries for unexpected failures).',
      'Wrap every fetch call in setTimeout so the error arrives after render.',
      'Move all form logic into a Server Component without events.',
      'Add `use client` to the action file so errors disappear.',
    ],
    answer: 0,
    explanation:
      'Thrown action errors bubble to the nearest error boundary or overlay. Expected validation/save failures should be returned as data so the form can stay mounted and display focused feedback.',
    fix: 'Return `{ ok: false, message }` from the action, render the result with `useActionState` or form state, and reserve error boundaries for unexpected exceptions.',
  },
  {
    id: 'clinic-12',
    title: 'The hook called inside a condition',
    category: 'Hooks',
    difficulty: 'Foundation',
    symptom:
      'A component works when logged in, then crashes with “Rendered more hooks than during the previous render” after logout.',
    code: `function Widget({ isReady }) {\n  if (!isReady) return <Skeleton />;\n  const [value, setValue] = useState(0);\n  return <button onClick={() => setValue(v => v + 1)}>{value}</button>;\n}`,
    prompt: 'Why does React reject this conditional hook?',
    options: [
      'useState can only be called at module scope.',
      'Hooks must run in the same order on every render; returning before the hook changes the number of hooks React sees.',
      'Returning JSX before a hook is only allowed in Server Components.',
      'setValue requires useCallback before useState can be declared.',
    ],
    answer: 1,
    explanation:
      'React associates hook state with call order, not variable names. If early returns skip a hook, the next render’s hook order shifts and React cannot match the stored state slot.',
    fix: 'Call hooks unconditionally at the top of the component and branch inside JSX after hooks have run.',
  },
];

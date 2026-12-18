export type BrowserProblemStage =
  | 'Parsing'
  | 'Style'
  | 'Layout'
  | 'Paint'
  | 'Runtime'
  | 'Performance'
  | 'Platform';

export interface BrowserProblem {
  id: string;
  title: string;
  stage: BrowserProblemStage;
  difficulty: 'Starter' | 'Intermediate' | 'Advanced';
  symptom: string;
  evidence: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  nextCheck: string;
}

export const BROWSER_PROBLEM_STAGES: BrowserProblemStage[] = [
  'Parsing',
  'Style',
  'Layout',
  'Paint',
  'Runtime',
  'Performance',
  'Platform',
];

export const BROWSER_PROBLEMS: BrowserProblem[] = [
  {
    id: 'forensics-1',
    title: 'The table that escaped its parent',
    stage: 'Parsing',
    difficulty: 'Starter',
    symptom:
      'A stray text node appears before a heading even though the source places the text inside a nested table row.',
    evidence: '<table>Hello<tr><td>Row</td></tr></table>',
    prompt: 'Which parser behavior explains the displaced text node?',
    options: [
      'The CSS cascade moved the text before layout ran.',
      'The HTML parser uses foster parenting in table insertion modes and relocates stray text before the table.',
      'The JavaScript engine hoisted the string above the table element.',
      'The browser deferred the text node until the next animation frame.',
    ],
    answer: 1,
    explanation:
      'HTML parsing is error-tolerant. While in "in table" insertion mode, character tokens that are not allowed inside the table are foster-parented before the table element rather than dropped.',
    nextCheck: 'Compare the Elements tree with the raw response source.',
  },
  {
    id: 'forensics-2',
    title: 'A button label that turns invisible',
    stage: 'Style',
    difficulty: 'Starter',
    symptom:
      'A white label on a dark card stays dark even though a `.primary` rule sets a lighter color.',
    evidence: '.card button { color: #0f172a; }\n.primary { color: #ffffff; }\n<div class="card"><button class="primary">Save</button></div>',
    prompt: 'Which rule wins the cascade for the button label?',
    options: [
      '`.primary` wins because class selectors always beat element selectors.',
      '`.card button` wins because its specificity (0,1,1) is higher than `.primary` (0,1,0).',
      'Both rules cancel out and the browser falls back to system blue.',
      'Neither rule applies because the button is inside a div.',
    ],
    answer: 1,
    explanation:
      'Specificity is compared component by component. `.card button` has one class and one element, so it outranks the single-class `.primary` selector regardless of source order. Raise the second selector to `.card .primary` or use a more explicit button class.',
    nextCheck: 'Hover the rule in the Styles panel to see which declaration wins and what overrides it.',
  },
  {
    id: 'forensics-3',
    title: 'Opacity that refuses to be undone',
    stage: 'Style',
    difficulty: 'Starter',
    symptom:
      'A parent fades its whole panel, but setting the child back to `opacity: 1` leaves the child faded too.',
    evidence: '<section style="opacity: .4">\n  <button style="opacity: 1">Retry</button>\n</section>',
    prompt: 'Why does the child stay translucent?',
    options: [
      'The inline opacity on the child is ignored unless it uses !important.',
      'The parent opacity applies to the composited group, so children are painted then blended together at 40% opacity.',
      'Opacity only works on block-level elements, not buttons.',
      'The browser caps opacity values when a transform is present.',
    ],
    answer: 1,
    explanation:
      'Group opacity is not inherited as a property value; the parent creates an offscreen group, paints all descendants into it, then composites the group at the parent’s opacity. A child cannot paint outside its parent’s opacity group. Change the parent’s background/text colors instead.',
    nextCheck: 'Toggle the opacity rule off in DevTools to confirm the whole subtree changes together.',
  },
  {
    id: 'forensics-4',
    title: 'The scroll handler that makes scrolling worse',
    stage: 'Layout',
    difficulty: 'Intermediate',
    symptom:
      'A resize measurement inside a loop drops frames even though the DOM only has twenty cards.',
    evidence: 'cards.forEach((card) => {\n  const h = card.offsetHeight; // read\n  card.style.width = `${h + 8}px`; // write\n});',
    prompt: 'Why is this loop slow?',
    options: [
      'Reading offsetHeight is always asynchronous and forces a network request.',
      'Alternating style reads and writes invalidates layout each iteration, forcing layout thrashing.',
      'Setting style.width requires a GPU shader compilation for every element.',
      'Array.forEach cannot run inside a requestAnimationFrame callback.',
    ],
    answer: 1,
    explanation:
      'Reading a geometry property like offsetHeight flushes pending style and layout so the value is accurate. Writing style afterward dirties layout again, so the next read forces another synchronous layout. Batch all reads first, then all writes.',
    nextCheck: 'Record a Performance trace and look for purple Layout blocks between the handler and the next paint.',
  },
  {
    id: 'forensics-5',
    title: 'The fixed toolbar that stopped sticking',
    stage: 'Layout',
    difficulty: 'Intermediate',
    symptom:
      'A toolbar with `position: fixed` starts positioning itself relative to a card after the card gains a transform animation.',
    evidence: '.card { transform: translateZ(0); }\n.card .toolbar { position: fixed; top: 0; }',
    prompt: 'What changed when the transform was added?',
    options: [
      'A transform makes the element display: contents and removes the card box.',
      'A transform creates a containing block for fixed and absolutely positioned descendants.',
      'The browser disables fixed positioning on any element inside a flex container.',
      'The transform converts the toolbar to position: sticky automatically.',
    ],
    answer: 1,
    explanation:
      'Any non-none transform establishes a containing block for fixed and absolute descendants (and creates a stacking context). The fixed toolbar now anchors to the transformed card instead of the viewport. Move the transform to a wrapper that does not contain the toolbar, or render the toolbar at the top level.',
    nextCheck: 'Check the Computed panel and toggle the transform rule on the ancestor.',
  },
  {
    id: 'forensics-6',
    title: 'Hundreds of promoted layers',
    stage: 'Paint',
    difficulty: 'Intermediate',
    symptom:
      'A grid of 400 cards becomes sluggish and GPU memory climbs after every card gets `will-change: transform`.',
    evidence: '.card {\n  will-change: transform;\n  transition: transform .2s;\n}',
    prompt: 'What is the likely cost of this optimization?',
    options: [
      'will-change disables subpixel text rendering for the entire document.',
      'Each promoted element gets its own compositor layer and backing store, which can consume large amounts of GPU memory.',
      'will-change blocks JavaScript from reading offsetWidth permanently.',
      'The browser must re-download the stylesheet for every card.',
    ],
    answer: 1,
    explanation:
      'will-change is a hint that promotes elements to compositor layers ahead of time. Promoting hundreds of large cards multiplies layer memory and can spill GPU textures, making performance worse. Apply it narrowly or only while an element is actually animating.',
    nextCheck: 'Open Layers in DevTools and compare layer count and memory before and after removing will-change.',
  },
  {
    id: 'forensics-7',
    title: 'Sync, microtask, or timer?',
    stage: 'Runtime',
    difficulty: 'Starter',
    symptom:
      'A logging order confuses a teammate who expects timers to run before resolved promises.',
    evidence: "console.log('sync');\nPromise.resolve().then(() => console.log('micro'));\nsetTimeout(() => console.log('macro'), 0);",
    prompt: 'What order is printed?',
    options: [
      'macro, micro, sync',
      'sync, macro, micro',
      'sync, micro, macro',
      'micro, sync, macro',
    ],
    answer: 2,
    explanation:
      'The synchronous script finishes first. Before the next task, the microtask queue drains every resolved promise callback. The timer is a macrotask and waits for a later turn of the event loop.',
    nextCheck: 'Pause in the debugger around each callback and watch the call stack empty between tasks.',
  },
  {
    id: 'forensics-8',
    title: 'Removed nodes that never free',
    stage: 'Runtime',
    difficulty: 'Advanced',
    symptom:
      'A modal removes itself from the DOM, but the heap snapshot still shows detached dialog subtrees after repeated opens.',
    evidence: 'const openDialogs = [];\nfunction open() {\n  const el = document.createElement("dialog");\n  document.body.append(el);\n  openDialogs.push(el);\n}\nfunction close(el) { el.remove(); }',
    prompt: 'What keeps each removed dialog alive?',
    options: [
      'The browser never garbage-collects elements created with createElement.',
      'The openDialogs array still holds strong JS references to the detached nodes.',
      'CSS selectors keep every dialog element in the DOM tree.',
      'The History API restores detached nodes automatically.',
    ],
    answer: 1,
    explanation:
      'Removing a node from the DOM does not destroy it while a JavaScript reference remains. The `openDialogs` array roots every dialog. Drop the reference on close, clear timers, and remove global listeners so the detached subtree becomes unreachable.',
    nextCheck: 'Take a heap snapshot, filter for Detached HTMLDialogElement, and follow the retaining path.',
  },
  {
    id: 'forensics-9',
    title: 'The delete button that deletes everything',
    stage: 'Runtime',
    difficulty: 'Intermediate',
    symptom:
      'A delegated click handler on a list sometimes closes the whole panel when a nested icon or label is clicked.',
    evidence: 'panel.addEventListener("click", (event) => {\n  if (event.target.matches(".panel")) return;\n  closePanel();\n});',
    prompt: 'Why does clicking a child icon still close the panel?',
    options: [
      'Events do not bubble in the DOM unless capture is enabled.',
      'event.target is the deepest clicked element, so a nested icon does not equal the panel and falls through to closePanel().',
      'matches() only accepts element ids, never class selectors.',
      'The handler fires twice because click listeners always bubble to window first.',
    ],
    answer: 1,
    explanation:
      '`event.target` is the element that originated the click, which may be a nested `<svg>` or `<span>`. Use `event.target.closest(".panel")` or compare `event.currentTarget.contains(event.target)` to test whether the click originated inside the panel.',
    nextCheck: 'Log event.target and event.currentTarget during a delegated click.',
  },
  {
    id: 'forensics-10',
    title: 'An animation that repaints every frame',
    stage: 'Performance',
    difficulty: 'Intermediate',
    symptom:
      'A slide-in drawer animates smoothly on a fast laptop but stutters on a mid-range phone while animating `left`.',
    evidence: '.drawer { left: -320px; transition: left .25s ease; }\n.drawer.open { left: 0; }',
    prompt: 'Which change moves the animation onto the compositor thread?',
    options: [
      'Animate `width` instead of `left` so the browser can cache the pixels.',
      'Use `transform: translateX(-320px)` → `translateX(0)` and keep opacity/transform animations only.',
      'Add `position: static` during the transition to skip layout.',
      'Increase the transition duration so each frame has less work.',
    ],
    answer: 1,
    explanation:
      'Animating `left` changes geometry every frame and triggers layout and paint on the main thread. Transforming an already-painted layer can run on the compositor without layout or paint. Use `transform` and `opacity` for motion.',
    nextCheck: 'In Performance, look for green Paint and purple Layout activity during the transition.',
  },
  {
    id: 'forensics-11',
    title: 'External CSS cannot reach the component',
    stage: 'Platform',
    difficulty: 'Intermediate',
    symptom:
      'A page style `.badge p { color: red }` has no effect on a paragraph inside a custom element’s shadow root.',
    evidence: 'const host = document.querySelector("x-card");\nconst root = host.attachShadow({ mode: "open" });\nroot.innerHTML = "<style>p { color: teal; }</style><p>Status</p>";',
    prompt: 'Why is the paragraph still teal?',
    options: [
      'Shadow roots cannot contain paragraph elements.',
      'Shadow DOM provides style encapsulation: document selectors do not cross the shadow boundary.',
      'The page stylesheet loads after the shadow root and is ignored.',
      'Custom elements strip all paragraph color styles for accessibility.',
    ],
    answer: 1,
    explanation:
      'Shadow DOM encapsulates markup and styles. Outside selectors do not match nodes inside the shadow tree; expose controlled styling hooks with `::part()`, CSS custom properties, or documented slots instead.',
    nextCheck: 'Check the shadow root in Elements and inspect the inner `<style>` separately.',
  },
  {
    id: 'forensics-12',
    title: 'Sandboxing third-party HTML previews',
    stage: 'Platform',
    difficulty: 'Advanced',
    symptom:
      'A user-supplied HTML preview can read the parent page session and run scripts in the host origin.',
    evidence: 'iframe.src = "/preview?html=" + encodeURIComponent(userHtml);\n// preview serves userHtml with no sandbox attribute',
    prompt: 'Which mitigation blocks script execution and same-origin access in the preview?',
    options: [
      'Add `sandbox="allow-scripts allow-same-origin"` so scripts run in a clean context.',
      'Use `sandbox=""` (no allow-scripts, no allow-same-origin) and serve the preview from an isolated origin or a tightly restricted response.',
      'Add `loading="lazy"` so untrusted scripts run only after scrolling.',
      'Set `referrerpolicy="no-referrer"`; that prevents script execution.',
    ],
    answer: 1,
    explanation:
      'The `sandbox` attribute imposes restrictions including blocking scripts and forcing an opaque origin unless explicitly relaxed. Never combine `allow-scripts` with `allow-same-origin` for untrusted content: the frame could remove its own sandbox. Combine sandbox with CSP and, ideally, a separate origin.',
    nextCheck: 'Confirm `window.parent` access fails and inline handlers do not execute inside the preview frame.',
  },
];

export type TailwindShelfCategory =
  | 'Box Model'
  | 'Flexbox & Grid'
  | 'Variants'
  | 'Responsive'
  | 'Tokens'
  | 'Engine';

export interface TailwindShelfPuzzle {
  id: string;
  title: string;
  category: TailwindShelfCategory;
  difficulty: 'Starter' | 'Intermediate' | 'Advanced';
  target: string;
  preview: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  compiled: string;
}

export const TAILWIND_SHELF_CATEGORIES: TailwindShelfCategory[] = [
  'Box Model',
  'Flexbox & Grid',
  'Variants',
  'Responsive',
  'Tokens',
  'Engine',
];

export const TAILWIND_SHELF_PUZZLES: TailwindShelfPuzzle[] = [
  {
    id: 'tw-1',
    title: 'Center a card on both axes',
    category: 'Flexbox & Grid',
    difficulty: 'Starter',
    target: 'A single card should sit in the exact center of a full-height container.',
    preview: 'display:flex; align-items:center; justify-content:center; min-height:100vh;',
    prompt: 'Which utility stack centers the child?',
    options: [
      'flex items-center justify-center min-h-screen',
      'block text-center mx-auto h-full',
      'grid items-end content-center w-screen',
      'inline-flex self-start justify-between',
    ],
    answer: 0,
    explanation:
      'Flexbox centers along two separate axes: `justify-center` handles the main axis (row → horizontal), and `items-center` handles the cross axis (vertical). `min-h-screen` gives the flex container viewport height to center within.',
    compiled: '.flex { display: flex; }\n.items-center { align-items: center; }\n.justify-center { justify-content: center; }\n.min-h-screen { min-height: 100vh; }',
  },
  {
    id: 'tw-2',
    title: 'Responsive spacing without a second class name',
    category: 'Responsive',
    difficulty: 'Starter',
    target: 'Cards need 16px padding on phones and 32px padding at md width and above.',
    preview: '@media (min-width: 768px) { padding: 2rem; }',
    prompt: 'Pick the correct mobile-first utility pair.',
    options: [
      'p-16 md:p-32',
      'p-4 md:p-8',
      'md:p-8 p-4',
      'p-4 desktop:p-8',
    ],
    answer: 1,
    explanation:
      'Tailwind spacing is quarter-rem based: `p-4` is 1rem (16px) and `p-8` is 2rem (32px). Breakpoint variants are mobile-first, so the unprefixed class applies below `md`, and `md:` overrides at 768px and up. Order in the class attribute does not matter.',
    compiled: '.p-4 { padding: 1rem; }\n@media (min-width: 768px) { .md\\:p-8 { padding: 2rem; } }',
  },
  {
    id: 'tw-3',
    title: 'Reveal a child action on parent hover',
    category: 'Variants',
    difficulty: 'Starter',
    target: 'Hovering a card should fade in its edit button without writing custom CSS.',
    preview: '.card:hover .card-action { opacity: 1; }',
    prompt: 'Which markup wires the parent hover group correctly?',
    options: [
      '<div class="hover:group"> <button class="opacity-0 group-hover:opacity-100">',
      '<div class="group"> <button class="opacity-0 group-hover:opacity-100">',
      '<div class="peer"> <button class="opacity-0 hover:group peer:opacity-100">',
      '<div data-hover="group"> <button class="group:opacity-100">',
    ],
    answer: 1,
    explanation:
      'Mark the ancestor with `group`; descendants opt in with `group-hover:` variants. Tailwind compiles this into a parent-hover descendant selector, so no JavaScript or custom CSS is needed.',
    compiled: '.group:hover .group-hover\\:opacity-100 { opacity: 1; }',
  },
  {
    id: 'tw-4',
    title: 'Floating label reacts to input focus',
    category: 'Variants',
    difficulty: 'Intermediate',
    target: 'When the email input receives focus, the adjacent helper label should change color.',
    preview: 'input:focus + .helper { color: #0e7490; }',
    prompt: 'Which variant relationship matches the adjacent-sibling selector?',
    options: [
      'Put `peer` on the input and `peer-focus:text-cyan-700` on the following label.',
      'Put `group` on the input and `group-focus:text-cyan-700` on the label.',
      'Put `focus:peer` on the label and `text-cyan-700` on the input.',
      'Use `hover:text-cyan-700` on the label; peer variants only work for buttons.',
    ],
    answer: 0,
    explanation:
      '`peer` works like `group` but for subsequent siblings: mark the control `peer` and style later siblings with `peer-focus:` (or `peer-checked:`, `peer-invalid:`, etc.). The label must come after the input in the DOM.',
    compiled: '.peer:focus ~ .peer-focus\\:text-cyan-700 { color: #0e7490; }',
  },
  {
    id: 'tw-5',
    title: 'A custom one-off measurement',
    category: 'Tokens',
    difficulty: 'Starter',
    target: 'A sidebar needs a specific 317px width that is not part of the spacing scale.',
    preview: 'width: 317px;',
    prompt: 'Which Tailwind class expresses the exact width without editing tailwind.config?',
    options: [
      'w-317',
      'w-[317px]',
      'w-317px',
      'w-custom(317px)',
    ],
    answer: 1,
    explanation:
      'Square-bracket arbitrary values inject a literal CSS value on demand: `w-[317px]`. Names like `w-317` are not generated from numeric spacing unless configured in the theme.',
    compiled: '.w-\\[317px\\] { width: 317px; }',
  },
  {
    id: 'tw-6',
    title: 'Responsive card grid with no breakpoint ladder',
    category: 'Flexbox & Grid',
    difficulty: 'Intermediate',
    target: 'Cards should fit as many 220px-minimum columns as possible, then stretch to fill leftover space.',
    preview: 'grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));',
    prompt: 'Pick the matching grid class.',
    options: [
      'grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4',
      'flex flex-wrap grid-cols-3 gap-4',
      'grid grid-cols-auto-fit-220 gap-4',
      'block columns-220px gap-4',
    ],
    answer: 0,
    explanation:
      'Arbitrary grid-template values can encode `repeat(auto-fit, minmax(220px, 1fr))`. The grid automatically chooses column count from available width, and `auto-fit` collapses empty tracks while `1fr` stretches existing ones.',
    compiled: '.grid-cols-\\[repeat\\(auto-fit\\,minmax\\(220px\\,1fr\\)\\)\\] { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }',
  },
  {
    id: 'tw-7',
    title: 'Dynamic class names never appear in CSS',
    category: 'Engine',
    difficulty: 'Intermediate',
    target: 'A JSX button computes `bg-${tone}-600` from a prop, but custom tones (emerald/rose) sometimes have no background.',
    preview: 'className={`bg-${tone}-600 text-white px-4 py-2`}',
    prompt: 'Why does Tailwind fail to generate some backgrounds?',
    options: [
      'Tailwind only supports the color blue out of the box.',
      'The content scanner reads source text statically and cannot evaluate template literals; enumerate complete class strings in a map so every candidate appears verbatim.',
      'The class string needs to be uppercase so the JIT can see it.',
      'You must put all classes inside an inline style attribute.',
    ],
    answer: 1,
    explanation:
      'JIT scanning searches files for complete candidate tokens. An interpolated `bg-${tone}-600` never appears as `bg-emerald-600` or `bg-rose-600` in source files, so those utilities are not generated unless safelisted or written out fully in a map.',
    compiled: '// const toneMap = { emerald: "bg-emerald-600", rose: "bg-rose-600" }',
  },
  {
    id: 'tw-8',
    title: 'Overriding a component prop class',
    category: 'Engine',
    difficulty: 'Advanced',
    target: 'A `<Button className="px-8" />` prop is supposed to override default `px-4`, but the padding stays 16px.',
    preview: '// Button.tsx\n<button className={"px-4 " + className} />',
    prompt: 'What is the reliable fix for conflicting utilities?',
    options: [
      'Use `!important` on every Tailwind class in the project.',
      'Merge classes with `tailwind-merge` (e.g., twMerge("px-4", className)) or design a variant prop so the winning utility is deterministic.',
      'Reverse the class order; CSS always honors the last class in the attribute.',
      'Move className onto a wrapping div so the button inherits padding.',
    ],
    answer: 1,
    explanation:
      'Both utilities generate rules in the same layer and CSS source order decides the winner, not the order inside `class=""`. A class-merging helper removes conflicting earlier utilities, or an explicit variant API controls which classes are emitted.',
    compiled: '// twMerge("px-4", "px-8") => "px-8"',
  },
  {
    id: 'tw-9',
    title: 'Dark theme variant does nothing',
    category: 'Variants',
    difficulty: 'Intermediate',
    target: 'Using `dark:bg-slate-900` has no effect when the app toggles a `.dark` class on `<html>`.',
    preview: '<html class="dark"> ... <div class="bg-white dark:bg-slate-900">',
    prompt: 'What configuration makes the `dark:` variant follow the class strategy?',
    options: [
      'Set `darkMode: "class"` (or `"selector"` in v3.4+/v4) so `dark:` compiles against an ancestor `.dark` selector instead of prefers-color-scheme only.',
      'Add `important: true` to tailwind.config.',
      'Rename the class to `theme-dark`; Tailwind detects it automatically.',
      'The `dark:` variant always follows the OS and cannot be class-based.',
    ],
    answer: 0,
    explanation:
      'By default the `dark:` variant is media-query based (`prefers-color-scheme`). With `darkMode: "class"` (or selector strategy in newer versions), Tailwind emits `.dark .dark\\:bg-...` so a manual theme toggle works.',
    compiled: '.dark .dark\\:bg-slate-900 { background-color: #0f172a; }',
  },
  {
    id: 'tw-10',
    title: 'Square icon button spacing mismatch',
    category: 'Box Model',
    difficulty: 'Starter',
    target: 'A square icon button should be exactly 40px × 40px and center its icon.',
    preview: 'width: 2.5rem; height: 2.5rem; display: inline-flex; align-items: center; justify-content: center;',
    prompt: 'Which utility set is the most concise equivalent?',
    options: [
      'inline-flex items-center justify-center size-10',
      'inline-block p-10 w-10',
      'flex content-center h-10 leading-10',
      'inline-grid place-self-10 w-auto',
    ],
    answer: 0,
    explanation:
      '`size-10` sets both width and height to 2.5rem (40px). `inline-flex` keeps the button shrink-wrapped, and `items-center justify-center` centers the icon within it.',
    compiled: '.size-10 { width: 2.5rem; height: 2.5rem; }',
  },
  {
    id: 'tw-11',
    title: 'Spacing items without margin hacks',
    category: 'Flexbox & Grid',
    difficulty: 'Starter',
    target: 'A horizontal action bar needs 12px between each button, without adding margin to the first or last child.',
    preview: '.actions { display: flex; gap: 0.75rem; }',
    prompt: 'Which utility pair is the cleanest?',
    options: [
      'flex gap-3',
      'flex space-x-3 divide-x-3',
      'inline-block tracking-3',
      'grid auto-cols-3',
    ],
    answer: 0,
    explanation:
      '`gap-3` is 0.75rem (12px) and applies between flex/grid children without touching outer edges or relying on child margins. `space-x-3` works too in flex, but gap is simpler, works with wrapping, and avoids margin resets.',
    compiled: '.flex { display: flex; }\n.gap-3 { gap: 0.75rem; }',
  },
  {
    id: 'tw-12',
    title: 'v4 theme variable not generating utility',
    category: 'Tokens',
    difficulty: 'Advanced',
    target: 'After defining `--color-brand: #0f766e` in CSS, the class `bg-brand` still does not exist.',
    preview: '/* Tailwind v4 CSS-first config */\n@import "tailwindcss";\n:root { --color-brand: #0f766e; }',
    prompt: 'What is the v4 way to register a theme color?',
    options: [
      'Declare it inside `@theme { --color-brand: #0f766e; }` so Tailwind generates `bg-brand`, `text-brand`, and related utilities.',
      'Add it to a JavaScript config file only; CSS variables are never scanned for utilities.',
      'Prefix the variable with `tw-` and add `@apply bg-brand`.',
      'Use the arbitrary class `bg-(--color-brand)` only; named utilities do not exist in v4.',
    ],
    answer: 0,
    explanation:
      'In Tailwind v4, CSS-first configuration uses the `@theme` block. Variables following the `--color-*` namespace become design tokens and automatically generate matching color utilities like `bg-brand` and `text-brand`.',
    compiled: '@theme { --color-brand: #0f766e; }\n/* generates .bg-brand { background-color: var(--color-brand); } */',
  },
];

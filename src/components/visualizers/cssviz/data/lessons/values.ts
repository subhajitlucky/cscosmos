import { mdn, spec, type CssLesson } from './types';

export const VALUE_LESSONS: Record<string, CssLesson> = {
  '/units': {
    bigIdea:
      'CSS units decide what a number is measured against. Absolute units like px stay fixed, while relative units like rem, em, %, ch, and vw scale with the root font, the local font, the parent, or the viewport. Choosing the right unit is what makes a design adapt instead of breaking.',
    analogy:
      'Imagine rulers in different sizes. A px ruler never changes. A rem ruler stretches when the root font size changes, so everyone holding one scales together. An em ruler is local to the element using it — which is handy until nested elements each shrink or grow their own ruler.',
    tryIt:
      'Change `:root { font-size: 20px; }` in the CSS. The rem-sized boxes grow while the pixel-sized header stays fixed. Then try setting a nested element’s font-size in `em` to see how em compounds.',
    keyTerms: [
      { term: 'Absolute unit', plain: 'A fixed length such as px that does not scale with fonts or viewport.' },
      { term: 'rem', plain: 'A length equal to the root element’s font size (usually 16px by default).' },
      { term: 'em', plain: 'A length equal to the current element’s computed font size; nested em values multiply.' },
      { term: 'Viewport unit', plain: 'vw, vh, vmin, vmax, and dynamic variants such as dvh that refer to the viewport size.' },
      { term: 'ch', plain: 'The width of the “0” glyph in the current font, useful for readable line lengths.' },
    ],
    objectives: [
      'Pick rem for scalable spacing and typography and px for hairlines or exact icon sizes.',
      'Explain why em compounds in nested font-size rules and when that is desirable.',
      'Use ch, %, and dynamic viewport units appropriately for text measure and full-height layouts.',
    ],
    sections: [
      {
        title: 'Root-relative versus local-relative',
        body: 'Use `rem` for spacing and type so the whole page scales when the user changes their default font size. Use `em` when a component should scale relative to its own font size — button padding that stays proportional to the button label, for example. Be careful when setting `font-size` itself in `em`: each nested level multiplies by its parent, so a list inside a list can shrink rapidly.',
        code: `:root { font-size: 16px; }\n\nh1 { font-size: 2rem; }        /* 32px */\n.card { padding: 1.25rem; }    /* 20px */\n\n.button {\n  font-size: 1rem;\n  padding: 0.65em 1.1em;      /* scales with button font size */\n}`,
      },
      {
        title: 'Viewport, character, and dynamic units',
        body: '`vw` and `vh` refer to the viewport. On mobile, `vh` can jump when the browser’s address bar appears, so prefer `dvh` for full-height sections or `svh` when content must always fit. `ch` is excellent for limiting line length (`max-width: 65ch`). Keep `line-height` unitless so it scales with font size rather than inheriting a fixed pixel value.',
        code: `.hero {\n  min-height: 100dvh;\n}\n\n.prose {\n  max-width: 65ch;\n  font-size: 1rem;\n  line-height: 1.6; /* unitless */\n}\n\n.fluid-title {\n  font-size: clamp(1.75rem, 4vw, 3rem);\n}`,
      },
    ],
    pitfalls: [
      'Using em for nested font sizes and accidentally compounding sizes into unreadable tiny text.',
      'Setting line-height in px or rem, which can cause overlaps when a child changes font size; unitless is safer.',
      'Using 100vh for mobile full-screen heroes and watching it jump when the browser toolbar hides.',
      'Using vw for font sizes without clamp(), creating text that is too small on phones or huge on wide monitors.',
    ],
    checks: [
      {
        question: 'A user increases their browser’s default font size from 16px to 20px. Which heading size scales with that preference?',
        options: ['font-size: 32px', 'font-size: 2rem', 'font-size: 2cm', 'font-size: 32pt'],
        correctIndex: 1,
        explanation: 'rem is relative to the root font size, so 2rem becomes 40px when the root becomes 20px.',
      },
      {
        question: 'Why is unitless line-height usually preferred over a pixel line-height?',
        options: [
          'Unitless line-height is the only valid syntax.',
          'It scales with the element’s font size, so inherited line-height stays proportional.',
          'It disables text wrapping.',
          'It forces a minimum height on the element.',
        ],
        correctIndex: 1,
        explanation: 'A unitless number is multiplied by each element’s own font size, preventing cramped lines when child text gets larger.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/CSS_values_and_units/CSS_units_and_values', 'CSS units and values'),
      mdn('Web/CSS/length', 'length'),
      spec('https://www.w3.org/TR/css-values-4/', 'CSS Values and Units Module Level 4'),
    ],
    demo: {
      html: `<div class="px-box">Fixed: 160px</div>\n<div class="rem-box">Scalable: 10rem</div>\n<div class="em-parent">Parent 20px\n  <div class="em-child">Nested 1.5em</div>\n</div>`,
      css: `:root {\n  font-size: 16px; /* try 20px */\n}\n\nbody { margin: 0; font-family: system-ui, sans-serif; }\n\n.px-box,\n.rem-box,\n.em-parent {\n  margin-bottom: 10px;\n  padding: 10px;\n  border-radius: 8px;\n}\n\n.px-box { width: 160px; background: #fee2e2; }\n.rem-box { width: 10rem; background: #ccfbf1; }\n.em-parent { font-size: 20px; background: #fef3c7; }\n.em-child { font-size: 1.5em; padding: 0.5em; background: #fde68a; }`,
    },
  },

  '/functions': {
    bigIdea:
      'CSS math functions let values be calculated by the browser. calc() mixes units, while min(), max(), and clamp() choose between a preferred value and one or two limits. They are the building blocks of fluid layouts and type scales that adapt without long lists of media queries.',
    analogy:
      'calc() is a calculator that can add apples and oranges once you convert them to the same unit. clamp() is a thermostat: it aims for a preferred temperature but never goes below the minimum or above the maximum.',
    tryIt:
      'Change the clamp() middle value to `8vw`, then widen and narrow the preview to see the heading stop at its minimum and maximum. Try `max(16px, 4vw)` on the padding as well.',
    keyTerms: [
      { term: 'calc()', plain: 'Evaluates a mathematical expression where operands can mix compatible units.' },
      { term: 'min()', plain: 'Returns the smallest of its comma-separated arguments.' },
      { term: 'max()', plain: 'Returns the largest of its comma-separated arguments.' },
      { term: 'clamp(min, preferred, max)', plain: 'Keeps a preferred value between a lower and an upper bound.' },
    ],
    objectives: [
      'Write valid calc() expressions with correct spacing and compatible units.',
      'Build fluid typography and spacing with clamp().',
      'Use min() and max() to express constraints directly instead of extra breakpoints.',
    ],
    sections: [
      {
        title: 'Mixing units safely with calc()',
        body: 'The `+` and `-` operators in `calc()` must have spaces on both sides, otherwise the parser reads them as part of a number. Addition and subtraction require compatible units after calculation — for example `100% - 2rem` is fine for a width, but `10px + 2s` is invalid. Multiplication and division need one side to be a unitless number. Wrap the whole expression in `calc()`; nested calculations inside min/max/clamp do not need the keyword.',
        code: `.sidebar-layout {\n  display: grid;\n  grid-template-columns: 240px minmax(0, 1fr);\n  gap: 24px;\n}\n\n.full-bleed {\n  width: calc(100% + 2 * var(--gutter, 16px));\n  margin-inline: calc(-1 * var(--gutter, 16px));\n}`,
      },
      {
        title: 'Fluid sizing with min(), max(), and clamp()',
        body: '`clamp(min, preferred, max)` is equivalent to `max(min, min(preferred, max))`, so the minimum wins if the two bounds cross. A classic fluid heading is `clamp(1.75rem, 1rem + 3vw, 3rem)`: the middle value mixes a base size with a viewport-responsive slope. Use `max()` to enforce minimum padding and `min()` to cap widths.',
        code: `h1 {\n  font-size: clamp(1.75rem, 1rem + 3vw, 3rem);\n}\n\n.section {\n  padding-inline: max(16px, 4vw);\n}\n\n.card {\n  width: min(100%, 420px);\n}`,
      },
    ],
    pitfalls: [
      'Writing `calc(100%-2rem)` without spaces around the minus sign; the browser ignores the invalid value.',
      'Adding values with incompatible units, such as px and seconds or percentages and angles.',
      'Swapping the clamp() bounds so the minimum is larger than the maximum; the minimum always wins.',
      'Using complex calc() chains where a simpler max-width, grid, or clamp() would be easier to read.',
    ],
    checks: [
      {
        question: 'Which calc() expression is valid?',
        options: ['calc(100%-2rem)', 'calc(100% - 2rem)', 'calc(100% - 2s)', 'calc(50% * 2px)'],
        correctIndex: 1,
        explanation: 'Subtraction needs spaces on both sides and compatible units; 100% minus 2rem is valid for a length. Multiplying two dimensions (50% * 2px) is not.',
      },
      {
        question: 'What does `font-size: clamp(1.5rem, 2vw + 1rem, 3rem)` do?',
        options: [
          'Always sets the font to 1.5rem',
          'Uses a fluid preferred size but never drops below 1.5rem or grows past 3rem',
          'Picks randomly between 1.5rem and 3rem',
          'Disables font scaling on mobile',
        ],
        correctIndex: 1,
        explanation: 'clamp() keeps the preferred 2vw + 1rem expression between the minimum 1.5rem and maximum 3rem.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/calc', 'calc()'),
      mdn('Web/CSS/clamp', 'clamp()'),
      spec('https://www.w3.org/TR/css-values-4/#math', 'CSS Values 4 · Math functions'),
    ],
    demo: {
      html: `<section class="panel">\n  <h1>Fluid heading</h1>\n  <p>Resize the preview to watch this heading and spacing grow until they hit their limits.</p>\n</section>`,
      css: `.panel {\n  padding-inline: max(16px, 4vw);\n  padding-block: clamp(16px, 3vw, 32px);\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n}\n\nh1 {\n  font-size: clamp(1.5rem, 4vw, 3rem);\n  line-height: 1.1;\n  margin: 0 0 12px;\n}\n\np {\n  width: min(100%, 52ch);\n  margin: 0;\n  line-height: 1.6;\n}`,
    },
  },

  '/variables': {
    bigIdea:
      'CSS custom properties, often called CSS variables, let you store a value under a name such as `--brand` and reuse it with `var(--brand)`. They cascade and inherit like normal properties, so changing a variable on a parent or theme class updates every child that references it.',
    analogy:
      'Custom properties are labelled jars in a kitchen. You inherit the jars on your shelf from the household, but you can relabel or refill a jar in one room without touching the others. `var(--spice, pepper)` means “use the jar labelled spice, or fall back to pepper if it is missing”.',
    tryIt:
      'Change `--brand` inside `.theme-alt` and watch only that card change. Then remove `--brand` from `.theme-alt` and see it inherit the root value again.',
    keyTerms: [
      { term: 'Custom property', plain: 'A named value starting with -- that can be reused anywhere in CSS.' },
      { term: 'var()', plain: 'The function that reads a custom property, with an optional fallback.' },
      { term: 'Design token', plain: 'A custom property that names a design decision such as color, spacing, or radius.' },
      { term: '@property', plain: 'A registration rule that gives a custom property a type, initial value, and inheritance behaviour.' },
    ],
    objectives: [
      'Define and reuse custom properties for colors, spacing, and radii.',
      'Override variables in a theme class or local scope to change many styles at once.',
      'Use var() fallbacks and understand how custom properties inherit.',
    ],
    sections: [
      {
        title: 'Scoping design tokens',
        body: 'Define global tokens on `:root` and component-level tokens on the component itself. A component token can reference a global token and be overridden locally by a modifier class. Because custom properties inherit, a value set on `.theme-alt` applies to all of its descendants without repeating selectors.',
        code: `:root {\n  --brand: #0f766e;\n  --surface: #f8fafc;\n  --radius: 12px;\n}\n\n.card {\n  background: var(--surface);\n  border: 2px solid var(--brand);\n  border-radius: var(--radius);\n}\n\n.card--alt {\n  --brand: #b45309;\n  --surface: #fffbeb;\n}`,
      },
      {
        title: 'Fallbacks, dynamic themes, and @property',
        body: '`var(--name, fallback)` uses the fallback when the property is not defined or is invalid at computed-value time. Custom properties can hold entire partial values like `2px solid #0f766e` and can be updated by media queries, data attributes, or JavaScript. For values that need type checking, animation, or a guaranteed initial value, register them with `@property`. Custom properties do not work inside media query conditions.',
        code: `@property --gap {\n  syntax: "<length>";\n  inherits: false;\n  initial-value: 16px;\n}\n\n.grid {\n  gap: var(--gap, 16px);\n}\n\n@media (min-width: 700px) {\n  :root { --gap: 24px; } /* cannot use var() in the media condition */\n}`,
      },
    ],
    pitfalls: [
      'Using a custom property without defining it and without a var() fallback, so the property becomes invalid.',
      'Assuming custom properties are case-insensitive; `--Brand` and `--brand` are different names.',
      'Trying to use var() inside a media query feature test such as `@media (min-width: var(--bp))`; it is not allowed there.',
      'Defining the same token in too many scopes, making it hard to know which value applies.',
    ],
    checks: [
      {
        question: 'How do you use a fallback value when reading a custom property?',
        options: [
          'var(--brand, #0f766e)',
          'var(--brand || #0f766e)',
          'var(--brand fallback #0f766e)',
          'get(--brand, #0f766e)',
        ],
        correctIndex: 0,
        explanation: 'The fallback is the second comma-separated argument to var(): var(--name, fallback).',
      },
      {
        question: 'Why do child elements inside `.theme-alt` pick up its overridden `--brand` value?',
        options: [
          'Custom properties are always global and ignore containers.',
          'Custom properties inherit down the DOM tree like inherited CSS properties.',
          'var() searches the whole stylesheet for the last definition.',
          'Browsers copy every custom property into localStorage.',
        ],
        correctIndex: 1,
        explanation: 'Custom properties inherit, so a value set on a parent is available to all descendants unless they override it.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/Using_CSS_custom_properties', 'Using CSS custom properties'),
      mdn('Web/CSS/var', 'var()'),
      mdn('Web/CSS/@property', '@property'),
    ],
    demo: {
      html: `<div class="card">Default theme</div>\n<div class="card theme-alt">Overridden --brand</div>`,
      css: `:root {\n  --brand: #0f766e;\n  --surface: #f0fdfa;\n}\n\n.card {\n  margin-bottom: 12px;\n  padding: 16px;\n  border: 2px solid var(--brand);\n  border-radius: 12px;\n  background: var(--surface);\n  color: #0f172a;\n}\n\n.theme-alt {\n  --brand: #b45309;\n  --surface: #fffbeb;\n}`,
    },
  },
};

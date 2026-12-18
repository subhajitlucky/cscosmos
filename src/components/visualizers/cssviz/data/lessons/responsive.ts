import { mdn, spec, type CssLesson } from './types';

export const RESPONSIVE_LESSONS: Record<string, CssLesson> = {
  '/responsive': {
    bigIdea:
      'Responsive design builds one flexible layout that adapts to different screen sizes and contexts. You start with a single-column mobile layout, let grids and text scale fluidly with relative units and functions like clamp(), and add media or container queries only when the content genuinely needs to change.',
    analogy:
      'Pour water into different glasses and it takes the shape of each one. A responsive page works like that: the same content flows into whatever space is available instead of being built for one fixed screen.',
    tryIt:
      'Resize the preview from very narrow to wide. Change the card grid minimum from 140px to 240px and watch columns collapse sooner. Then shrink the type clamp() middle value to see how the layout adapts to smaller widths.',
    keyTerms: [
      { term: 'Mobile-first', plain: 'Writing base styles for small screens and layering enhancements with min-width queries.' },
      { term: 'Fluid layout', plain: 'A layout built with relative units, grids, and flexible sizing so it bends continuously.' },
      { term: 'Breakpoint', plain: 'A chosen width where the layout needs a structural change.' },
      { term: 'Intrinsic sizing', plain: 'Sizing driven by content constraints, such as minmax() and auto-fit, instead of fixed widths.' },
    ],
    objectives: [
      'Build a mobile-first stylesheet that works at 320px without horizontal scrolling.',
      'Use fluid typography, flexible grids, and clamped spacing before adding breakpoints.',
      'Test layouts at 390px, 768px, and wide desktop while zooming to 200%.',
    ],
    sections: [
      {
        title: 'Start mobile-first',
        body: 'Write base styles for one column with comfortable padding and readable text. Add `@media (min-width: ...)` rules later to introduce sidebars or multi-column layouts when there is room. Avoid fixed widths on containers and set `max-width: 100%` on images and media so nothing forces horizontal overflow.',
        code: `.page {\n  width: min(100% - 2rem, 72rem);\n  margin-inline: auto;\n}\n\n.media {\n  display: block;\n  max-width: 100%;\n  height: auto;\n}\n\n@media (min-width: 48rem) {\n  .layout {\n    display: grid;\n    grid-template-columns: 15rem minmax(0, 1fr);\n    gap: 2rem;\n  }\n}`,
      },
      {
        title: 'Fluid before breakpoints',
        body: 'Many responsive problems disappear with intrinsic layout. `repeat(auto-fit, minmax(14rem, 1fr))` lets a card grid choose its own column count. `clamp()` keeps headings fluid between bounds. Breakpoints are best reserved for structural changes, like moving a sidebar beside content or switching a dense table into stacked rows.',
        code: `.cards {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));\n  gap: 1rem;\n}\n\nh1 {\n  font-size: clamp(1.75rem, 1rem + 3vw, 3rem);\n  line-height: 1.1;\n}`,
      },
    ],
    pitfalls: [
      'Designing desktop-first with max-width overrides, which makes mobile styles an afterthought.',
      'Hiding whole sections on small screens instead of letting the content reflow.',
      'Forgetting `max-width: 100%` on images, causing horizontal overflow on narrow screens.',
      'Testing only at one phone width; also check 320px, zoomed text, and landscape orientations.',
    ],
    checks: [
      {
        question: 'What does a mobile-first stylesheet do?',
        options: [
          'Writes desktop styles first and overrides them with max-width queries.',
          'Writes base styles for small screens, then adds enhancements with min-width queries.',
          'Uses JavaScript to detect the device and load separate CSS files.',
          'Fixes the page width to 390px on phones.',
        ],
        correctIndex: 1,
        explanation: 'Mobile-first starts from the smallest usable layout and progressively enhances it as more width becomes available.',
      },
      {
        question: 'Which pattern creates a fully fluid card grid that chooses its own column count without media queries?',
        options: [
          'display: flex; flex-direction: row; width: 1200px;',
          'display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));',
          'position: absolute; width: 25%;',
          'float: left; width: 300px;',
        ],
        correctIndex: 1,
        explanation: 'auto-fit with minmax creates as many columns as fit at the minimum size, then stretches them to fill the row.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/CSS_media_queries/Using_media_queries', 'Using media queries'),
      mdn('Web/CSS/CSS_grid_layout/Auto-placement_in_grid_layout', 'Grid auto-placement'),
      spec('https://www.w3.org/TR/css-sizing-4/', 'CSS Sizing Module Level 4'),
    ],
    demo: {
      html: `<div class="page">\n  <h1>One layout, many screens</h1>\n  <div class="cards">\n    <article class="card">Selectors</article>\n    <article class="card">Layout</article>\n    <article class="card">Motion</article>\n    <article class="card">Accessibility</article>\n  </div>\n</div>`,
      css: `.page {\n  width: min(100% - 32px, 720px);\n  margin-inline: auto;\n  font-family: system-ui, sans-serif;\n}\n\nh1 {\n  font-size: clamp(1.5rem, 5vw, 2.5rem);\n  line-height: 1.1;\n}\n\n.cards {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));\n  gap: 12px;\n}\n\n.card {\n  padding: 18px 12px;\n  text-align: center;\n  background: #ccfbf1;\n  border: 1px solid #0f766e;\n  border-radius: 10px;\n  font-weight: 700;\n  color: #134e4a;\n}`,
    },
  },

  '/media-queries': {
    bigIdea:
      'A media query applies CSS only when the device or viewport matches a condition, such as a minimum width, a dark color scheme preference, or reduced-motion settings. Queries are layered on top of a flexible base layout so content stays usable even before a query matches.',
    analogy:
      'A media query is a smart light switch: “turn on the hallway lamp when it gets dark,” or “slow the ceiling fan when the room is quiet.” The room works either way; the condition just adjusts the experience.',
    tryIt:
      'Resize the preview above and below 600px. Then change the breakpoint in the `@media` rule from 600px to 900px and notice when the layout switches to two columns.',
    keyTerms: [
      { term: 'Media feature', plain: 'A condition like min-width, orientation, or prefers-reduced-motion that can be tested.' },
      { term: 'Breakpoint', plain: 'The viewport width at which a layout change takes effect.' },
      { term: 'Range syntax', plain: 'Modern comparison syntax like (width >= 600px) for clearer queries.' },
      { term: 'prefers-reduced-motion', plain: 'A user preference for reducing non-essential animation and motion.' },
    ],
    objectives: [
      'Write mobile-first min-width media queries and modern range syntax.',
      'Respect `prefers-reduced-motion` and `prefers-color-scheme` preferences.',
      'Avoid brittle breakpoint chains by choosing breakpoints from where the layout needs them.',
    ],
    sections: [
      {
        title: 'Mobile-first width queries',
        body: 'Start with styles that work on a narrow viewport, then add a `min-width` query where the layout has room for more columns. With range syntax you can write `@media (width >= 40rem)` for the same effect. Use `em` or `rem` breakpoints when you want widths to track user font-size settings, and add a viewport meta tag in HTML so phones report their real width.',
        code: `.cards {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 1rem;\n}\n\n@media (width >= 40rem) {\n  .cards {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n@media (width >= 64rem) {\n  .cards {\n    grid-template-columns: repeat(3, minmax(0, 1fr));\n  }\n}`,
      },
      {
        title: 'User preference queries',
        body: 'Motion and color preferences are accessibility features. Wrap non-essential transitions and keyframe animations so they only run when the user has not asked for reduced motion, and make sure content is visible without animation. Dark-mode support can use `prefers-color-scheme`, while `forced-colors` lets you adjust for high-contrast system themes. Avoid hiding essential information behind hover-only queries.',
        code: `.hero-card {\n  transition: transform 200ms ease;\n}\n\n@media (prefers-reduced-motion: no-preference) {\n  .hero-card:hover {\n    transform: translateY(-4px);\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .spinner {\n    animation: none;\n  }\n}\n\n@media (prefers-color-scheme: dark) {\n  :root {\n    color-scheme: dark;\n  }\n}`,
      },
    ],
    pitfalls: [
      'Building desktop-first max-width queries and fighting overrides later.',
      'Animating elements unconditionally and ignoring prefers-reduced-motion.',
      'Choosing breakpoints for specific device names instead of where the content starts to look cramped.',
      'Hiding essential content with `@media (hover: none)` instead of providing accessible alternatives.',
    ],
    checks: [
      {
        question: 'Which media query is written mobile-first?',
        options: [
          '@media (max-width: 600px) { .grid { display: block; } }',
          '@media (min-width: 600px) { .grid { grid-template-columns: 1fr 1fr; } }',
          '@media screen and (device-width: 375px) { … }',
          '@media (prefers-hover: none) { .card { display: none; } }',
        ],
        correctIndex: 1,
        explanation: 'Mobile-first styles the small screen as the default and uses min-width to enhance the layout when more width is available.',
      },
      {
        question: 'Which query lets you run a slide-in animation only when the user has not requested reduced motion?',
        options: [
          '@media (prefers-reduced-motion: no-preference)',
          '@media (min-resolution: 2dppx)',
          '@media (orientation: landscape)',
          '@media (hover: hover)',
        ],
        correctIndex: 0,
        explanation: 'prefers-reduced-motion: no-preference matches users who have not opted out of motion, making it a safe wrapper for non-essential animation.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/CSS_media_queries/Using_media_queries', 'Using media queries'),
      mdn('Web/CSS/@media/prefers-reduced-motion', 'prefers-reduced-motion'),
      spec('https://www.w3.org/TR/mediaqueries-5/', 'Media Queries Level 5'),
    ],
    demo: {
      html: `<div class="cards">\n  <div class="card">Card one</div>\n  <div class="card">Card two</div>\n  <div class="card">Card three</div>\n</div>`,
      css: `.cards {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 12px;\n}\n\n.card {\n  padding: 18px;\n  background: #fef3c7;\n  border: 1px solid #b45309;\n  border-radius: 10px;\n  font-weight: 700;\n}\n\n/* Try changing 600px to 900px and resize the preview */\n@media (min-width: 600px) {\n  .cards {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}`,
    },
  },

  '/container-queries': {
    bigIdea:
      'Container queries let a component respond to the width of its parent container instead of the whole viewport. Mark a wrapper as a query container with `container-type`, then write `@container` rules that restyle its descendants when that container crosses a width threshold. The same card can adapt differently in a narrow sidebar and a wide main column.',
    analogy:
      'A plant grows to fit the pot it is planted in, not the size of the whole house. A card in a narrow sidebar gets a compact layout; the exact same card in a wide main column gets a roomy one.',
    tryIt:
      'Change `.wrapper` width from 260px to 560px and back. The media query cannot see this change, but the `@container` rule switches the card from stacked to side-by-side.',
    keyTerms: [
      { term: 'Query container', plain: 'An ancestor with container-type that @container rules measure against.' },
      { term: 'container-type: inline-size', plain: 'Makes the element’s inline size queryable and applies inline-size containment.' },
      { term: 'container-name', plain: 'An optional name so a @container rule targets a specific ancestor container.' },
      { term: 'Container units', plain: 'cqw, cqh, cqi, and cqb units relative to the nearest query container.' },
    ],
    objectives: [
      'Turn a wrapper into a query container and style descendants with @container.',
      'Name containers and use container units for fluid component sizing.',
      'Decide when a container query is better than a viewport media query.',
    ],
    sections: [
      {
        title: 'Making a component respond to its parent',
        body: 'Set `container-type: inline-size` on the wrapper, then write `@container (min-width: 30rem)` rules. Remember that @container rules can only style descendants of the container, not the container itself. A component with its own container query becomes truly reusable: it adapts to any slot on any page without knowing the viewport width.',
        code: `.card-slot {\n  container-type: inline-size;\n  container-name: card;\n}\n\n.card {\n  display: grid;\n  gap: 12px;\n}\n\n@container card (min-width: 28rem) {\n  .card {\n    grid-template-columns: 120px 1fr;\n    align-items: center;\n  }\n}`,
      },
      {
        title: 'Container units and containment effects',
        body: 'Inside a container query context, `cqw` is 1% of the container’s width and `cqi` is 1% of its inline size. They are handy for type that should scale with the component, e.g. `font-size: clamp(1rem, 2cqi + 0.5rem, 1.5rem)`. Because `container-type: inline-size` applies size containment on the inline axis, the container must get its width from layout or explicit sizing rather than shrinking to fit its content.',
        code: `.panel {\n  container-type: inline-size;\n  width: min(100%, 480px);\n}\n\n.panel h2 {\n  font-size: clamp(1.1rem, 3cqi + 0.6rem, 1.75rem);\n}`,
      },
    ],
    pitfalls: [
      'Trying to style the container element itself inside its own @container rule; only descendants can match.',
      'Forgetting container-type, so @container rules never match.',
      'Expecting an inline-size container to shrink-wrap its content width; containment changes how its width is calculated.',
      'Using container queries for page-level layout changes that truly depend on the viewport.',
    ],
    checks: [
      {
        question: 'Which property makes an element’s inline size available for @container queries?',
        options: ['container-type: inline-size', 'display: container', 'position: relative', 'resize: both'],
        correctIndex: 0,
        explanation: 'container-type: inline-size marks the element as a query container for its inline dimension.',
      },
      {
        question: 'Which element can be styled by `@container (min-width: 30rem) { .card { ... } }`?',
        options: [
          'The container itself',
          'Descendants of the query container, such as .card inside it',
          'Any element on the page regardless of nesting',
          'Only elements with container-type set',
        ],
        correctIndex: 1,
        explanation: '@container rules select descendants of the nearest matching query container, never the container element itself.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 6,
    docs: [
      mdn('Web/CSS/CSS_containment/Container_queries', 'Container queries'),
      mdn('Web/CSS/@container', '@container'),
      spec('https://www.w3.org/TR/css-contain-3/', 'CSS Containment Module Level 3'),
    ],
    demo: {
      html: `<div class="wrapper">\n  <article class="card">\n    <div class="thumb" aria-hidden="true">CSS</div>\n    <div>\n      <h3>Reusable card</h3>\n      <p>This card stacks when its wrapper is narrow and switches to a row when there is room.</p>\n    </div>\n  </article>\n</div>`,
      css: `.wrapper {\n  container-type: inline-size;\n  width: 240px; /* try 520px */\n  resize: horizontal;\n  overflow: auto;\n  border: 2px dashed #94a3b8;\n  padding: 8px;\n}\n\n.card {\n  display: grid;\n  gap: 12px;\n  padding: 14px;\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n}\n\n@container (min-width: 380px) {\n  .card {\n    grid-template-columns: 80px 1fr;\n    align-items: center;\n  }\n}\n\n.thumb {\n  width: 64px;\n  height: 64px;\n  display: grid;\n  place-items: center;\n  border-radius: 12px;\n  background: #0f766e;\n  color: #ffffff;\n  font-weight: 700;\n}\n\n.card h3 { margin: 0 0 6px; }\n.card p { margin: 0; line-height: 1.5; }`,
    },
  },

  '/css-a11y': {
    bigIdea:
      'CSS can make an interface usable for everyone or quietly lock people out. Visible focus indicators, sufficient contrast, large enough touch targets, respect for reduced-motion preferences, and layouts that survive zoom all depend on CSS choices. Accessibility is part of styling, not an extra feature.',
    analogy:
      'Curb cuts built for wheelchair users also help people with prams, suitcases, and bicycles. Focus rings, reduced motion, and readable contrast make the interface sturdier for every visitor.',
    tryIt:
      'Press Tab in the preview to see the `:focus-visible` ring. Then change target size from 44px to 20px or remove the outline to see how keyboard usability degrades.',
    keyTerms: [
      { term: ':focus-visible', plain: 'Matches keyboard focus where a visible focus indicator should be shown.' },
      { term: 'prefers-reduced-motion', plain: 'A user setting asking for reduced or no non-essential animation.' },
      { term: 'Target size', plain: 'The clickable area of an interactive control; WCAG 2.2 AA asks for at least 24×24 CSS pixels.' },
      { term: 'forced-colors', plain: 'A mode where the user’s system overrides colors, often for high contrast.' },
    ],
    objectives: [
      'Provide clear keyboard focus styles that meet contrast requirements.',
      'Respect reduced-motion preferences and avoid flashing or distracting animation.',
      'Size interactive targets for touch and keep layouts usable at 200% zoom.',
    ],
    sections: [
      {
        title: 'Focus and target size',
        body: 'Never remove focus outlines without replacing them. `:focus-visible` lets you show a strong ring for keyboard navigation while avoiding a ring on every mouse click. Use `outline` with `outline-offset` so the ring is clearly separated from the control. Make buttons, links, and form controls at least 24×24 CSS pixels — 44×44 is a comfortable touch target — and keep enough space between adjacent targets.',
        code: `.button {\n  min-height: 44px;\n  min-width: 44px;\n  padding: 0.65rem 1rem;\n  border-radius: 0.5rem;\n}\n\n.button:focus-visible {\n  outline: 3px solid #b45309;\n  outline-offset: 3px;\n}`,
      },
      {
        title: 'Motion, contrast, and system settings',
        body: 'Wrap non-essential motion in `@media (prefers-reduced-motion: no-preference)`, or provide a reduced-motion override that stops animations. Ensure text and UI controls meet WCAG contrast (4.5:1 for normal text, 3:1 for large text and control boundaries). Avoid fixed-height containers that clip text when the page is zoomed or the user increases spacing. In `forced-colors: active`, use system color keywords such as ButtonText or Canvas so controls remain visible.',
        code: `.badge {\n  transition: transform 160ms ease;\n}\n\n@media (prefers-reduced-motion: no-preference) {\n  .badge:hover { transform: translateY(-2px); }\n}\n\n@media (forced-colors: active) {\n  .button {\n    border: 1px solid ButtonText;\n  }\n}`,
      },
      {
        title: 'Visual order versus DOM order',
        body: 'Flexbox `order`, Grid placement, and absolute positioning can make elements appear in a different sequence than they exist in the HTML. Keyboard focus and screen readers still follow the DOM order, so tabbing can jump unpredictably around the screen. Keep visual order aligned with source order, or update the DOM order to match.',
      },
    ],
    pitfalls: [
      'Setting `outline: none` on focusable elements with no replacement focus style.',
      'Animating or auto-playing content without a prefers-reduced-motion override.',
      'Making tiny icon buttons under 24px and packing them together with no spacing.',
      'Using CSS order or absolute positioning to rearrange controls so focus jumps around the page.',
      'Relying on colour alone for errors, required fields, or chart categories.',
    ],
    checks: [
      {
        question: 'Which CSS rule provides a clear keyboard focus ring without showing it on every mouse click?',
        options: [
          '.button { outline: none; }',
          '.button:focus-visible { outline: 3px solid #b45309; outline-offset: 3px; }',
          '.button:hover { box-shadow: 0 0 4px gray; }',
          '.button:active { color: transparent; }',
        ],
        correctIndex: 1,
        explanation: ':focus-visible targets keyboard focus and keeps a high-contrast ring visible with spacing from the control.',
      },
      {
        question: 'Why should you avoid visually reordering focusable controls with CSS `order`?',
        options: [
          'Browsers ignore order on focusable elements.',
          'Keyboard focus and screen readers follow DOM order, so visual and focus order can disagree.',
          'It disables the Tab key entirely.',
          'It has no effect on accessibility.',
        ],
        correctIndex: 1,
        explanation: 'Assistive technology navigates the DOM order; CSS reordering can make focus jump around unpredictably.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 6,
    docs: [
      spec('https://www.w3.org/TR/WCAG22/', 'W3C WCAG 2.2'),
      mdn('Web/CSS/:focus-visible', ':focus-visible'),
      mdn('Web/CSS/@media/prefers-reduced-motion', 'prefers-reduced-motion'),
    ],
    demo: {
      html: `<div class="actions">\n  <button class="button" type="button">Save changes</button>\n  <button class="button secondary" type="button">Cancel</button>\n</div>\n<p class="hint">Press Tab to move focus between the buttons.</p>`,
      css: `.actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 12px;\n}\n\n.button {\n  min-height: 44px;\n  min-width: 44px;\n  padding: 10px 16px;\n  border: 0;\n  border-radius: 8px;\n  background: #0f766e;\n  color: #ffffff;\n  font: inherit;\n  font-weight: 700;\n  cursor: pointer;\n}\n\n.button.secondary {\n  background: #ffffff;\n  color: #0f172a;\n  border: 1px solid #94a3b8;\n}\n\n.button:focus-visible {\n  outline: 3px solid #b45309;\n  outline-offset: 3px;\n}\n\n.hint {\n  margin-top: 14px;\n  font-size: 14px;\n  color: #475569;\n}`,
    },
  },

  '/print': {
    bigIdea:
      'Print styles adapt a page to fixed paper sheets instead of a scrolling screen. Using `@media print` and `@page`, you can hide interactive controls, set page margins, prevent awkward breaks, and choose ink-friendly colors while keeping the content readable.',
    analogy:
      'A screen page is a continuous scroll; a printed page is a stack of separate sheets. Print CSS is like preparing a clean handout from a website: remove the menus and buttons, keep the article, and start major sections on fresh sheets.',
    tryIt:
      'Change the `@page` margin from `16mm` to `25mm` and use your browser’s Print Preview to see the paper margins. Then try adding `break-before: page` to `.chapter` to start each chapter on a new sheet.',
    keyTerms: [
      { term: '@page', plain: 'A rule that styles the page box in paged media, including size and margins.' },
      { term: 'break-before / break-inside', plain: 'Hints that force or prevent page breaks before or inside a block.' },
      { term: 'orphans / widows', plain: 'Minimum numbers of lines left at the bottom or top of a page.' },
      { term: 'print-color-adjust', plain: 'Controls whether backgrounds and colors are preserved when printing.' },
    ],
    objectives: [
      'Write a print stylesheet that hides navigation and expands link destinations.',
      'Set page margins and control page breaks for headings, cards, and code blocks.',
      'Use ink-friendly colors and avoid relying on background images for meaning.',
    ],
    sections: [
      {
        title: 'Paged media basics',
        body: 'Everything screen-related stays in your normal stylesheet; put print-specific overrides in `@media print`. `@page { margin: 16mm; size: A4; }` sets the paper margins and optional sheet size. Hide interactive chrome with `display: none`, remove heavy shadows and dark backgrounds, and make sure text is dark on white. Many browsers omit backgrounds by default, so never rely on them for meaning.',
        code: `@media print {\n  nav, footer, .no-print { display: none !important; }\n  body { background: #ffffff; color: #000000; font-size: 11pt; }\n  a { color: #000000; text-decoration: underline; }\n  .card { box-shadow: none; border: 1px solid #999999; }\n}\n\n@page {\n  margin: 16mm;\n}`,
      },
      {
        title: 'Links, breaks, and readability',
        body: 'On paper, a link destination is invisible, so print styles often append it with `a[href^="http"]::after { content: " (" attr(href) ")"; }`. Use `break-after: avoid` on headings so they stay with the paragraph that follows, and `break-inside: avoid` on small cards or code blocks so they do not split across pages. Set `orphans` and `widows` to avoid single stranded lines.',
        code: `@media print {\n  h1, h2, h3 {\n    break-after: avoid;\n  }\n\n  pre, blockquote, .card {\n    break-inside: avoid;\n  }\n\n  p {\n    orphans: 3;\n    widows: 3;\n  }\n\n  a[href^="http"]::after {\n    content: " (" attr(href) ")";\n    font-size: 0.85em;\n  }\n}`,
      },
    ],
    pitfalls: [
      'Forgetting that background colors and images are often not printed, making white text on a background invisible.',
      'Leaving navigation, cookie banners, and buttons in the printed handout.',
      'Letting headings sit alone at the bottom of a page without break-after: avoid.',
      'Hiding essential details in print because they were only shown in hover states on screen.',
    ],
    checks: [
      {
        question: 'Which rule targets only printed pages?',
        options: ['@page screen', '@media print', '@supports print', '@print media'],
        correctIndex: 1,
        explanation: '@media print wraps CSS that applies when the document is rendered for printing or PDF export.',
      },
      {
        question: 'Which property pair helps keep a heading together with the paragraph that follows it on paper?',
        options: [
          'float: left on the heading',
          'break-after: avoid on the heading and break-inside: avoid on small blocks',
          'position: fixed on the heading',
          'overflow: hidden on the page',
        ],
        correctIndex: 1,
        explanation: 'break-after: avoid discourages a page break right after a heading, while break-inside: avoid keeps small blocks intact.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 5,
    docs: [
      mdn('Web/CSS/@media', '@media'),
      mdn('Web/CSS/@page', '@page'),
      mdn('Web/CSS/break-inside', 'break-inside'),
    ],
    demo: {
      html: `<article class="sheet">\n  <nav class="no-print">Screen-only navigation</nav>\n  <h1>Print-friendly article</h1>\n  <p>On screen you see a clean article with navigation. In print, the navigation disappears, margins come from @page, and links can show their destinations.</p>\n  <p class="no-print">Open your browser’s print preview to inspect @media print and @page rules.</p>\n  <section class="chapter">\n    <h2>Second section</h2>\n    <p>Use break-before: page if a section should always start on a fresh sheet.</p>\n  </section>\n</article>`,
      css: `.sheet {\n  max-width: 620px;\n  margin: 0 auto;\n  font-family: Georgia, serif;\n  line-height: 1.65;\n}\n\n.no-print {\n  padding: 8px 12px;\n  background: #fef3c7;\n  border: 1px solid #b45309;\n  border-radius: 8px;\n  font-family: system-ui, sans-serif;\n  font-size: 14px;\n}\n\n@media print {\n  .no-print { display: none !important; }\n  .sheet { max-width: none; font-size: 11pt; }\n  h1, h2 { break-after: avoid; }\n  a[href^="http"]::after { content: " (" attr(href) ")"; }\n}\n\n@page {\n  margin: 16mm; /* try 25mm */\n}`,
    },
  },
};

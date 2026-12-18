import { mdn, spec, type CssLesson } from './types';

export const INTERNALS_LESSONS: Record<string, CssLesson> = {
  '/rendering': {
    bigIdea:
      'Browsers turn HTML and CSS into pixels through a rendering pipeline: parse markup into the DOM, parse CSS into the CSSOM, combine them into a render tree, calculate layout geometry, paint pixels, and composite layers onto the screen. CSS changes invalidate whichever stages they affect — layout, paint, or composite — which is the key to understanding web performance.',
    analogy:
      'Building a house: HTML and CSS are the blueprint, layout is measuring where every wall and window goes, paint is applying finishes and colours, and compositing is stacking transparent sheets of glass in the right order.',
    tryIt:
      'Both boxes travel the same distance, but `.box-a` animates `left` while `.box-b` animates `transform`. Change `.box-b` back to `left` and compare smoothness, especially on a phone or with DevTools Performance open.',
    keyTerms: [
      { term: 'DOM', plain: 'The browser’s tree of parsed HTML elements and text.' },
      { term: 'CSSOM', plain: 'The parsed representation of all stylesheet rules.' },
      { term: 'Render tree', plain: 'The combined tree of visible elements and their computed styles.' },
      { term: 'Layout (reflow)', plain: 'Calculating the size and position of every box in the render tree.' },
      { term: 'Paint', plain: 'Filling in pixels for backgrounds, borders, text, and shadows.' },
      { term: 'Composite', plain: 'Assembling painted layers together on the GPU to produce the final frame.' },
    ],
    objectives: [
      'Describe the stages of the rendering pipeline and what triggers each one.',
      'Choose CSS properties that avoid unnecessary layout and paint work during animation.',
      'Keep the critical rendering path lean by loading styles and scripts intentionally.',
    ],
    sections: [
      {
        title: 'The pipeline, stage by stage',
        body: 'After HTML and CSS are parsed, the browser computes styles for each element, then lays out boxes based on available space. Paint records drawing instructions, and compositing combines layers. Geometry changes such as width, height, margin, font-size, top, or left invalidate layout. Colour, shadows, and backgrounds invalidate paint. Transforms and opacity can often be updated on the compositor without either stage.',
        code: `/* Layout + paint every frame: expensive */\n.mover-a {\n  position: relative;\n  animation: slide-a 1.4s ease-in-out infinite alternate;\n}\n@keyframes slide-a {\n  from { left: 0; }\n  to { left: 120px; }\n}\n\n/* Composite-only: smoother */\n.mover-b {\n  animation: slide-b 1.4s ease-in-out infinite alternate;\n}\n@keyframes slide-b {\n  from { transform: translateX(0); }\n  to { transform: translateX(120px); }\n}`,
      },
      {
        title: 'Keeping the pipeline cheap',
        body: 'Load critical CSS early so the first paint is not blocked, and defer non-critical scripts. Use `content-visibility: auto` with `contain-intrinsic-size` to skip rendering work for off-screen sections. `contain: layout paint` tells the browser a widget’s internals do not affect outside layout. Prefer `transform` and `opacity` for motion, and measure with DevTools instead of guessing where time goes.',
        code: `.long-list > section {\n  content-visibility: auto;\n  contain-intrinsic-size: auto 320px;\n}\n\n.widget {\n  contain: layout paint;\n}`,
      },
    ],
    pitfalls: [
      'Animating layout properties such as width, height, or top on large elements and causing dropped frames.',
      'Reading layout properties like offsetHeight after writing styles repeatedly in a loop, forcing synchronous layout.',
      'Loading huge CSS or blocking scripts before visible content renders.',
      'Adding will-change or 3D transforms to every element and inflating memory use instead of fixing the real bottleneck.',
    ],
    checks: [
      {
        question: 'Which change is most likely to skip layout and paint and run only on the compositor?',
        options: [
          'Changing an element’s width from 100px to 200px',
          'Animating transform: translateX()',
          'Increasing font-size',
          'Changing padding',
        ],
        correctIndex: 1,
        explanation: 'transform (and opacity) can often be updated by the compositor without recalculating layout or repainting the element.',
      },
      {
        question: 'Which stage calculates the size and position of every box?',
        options: ['Parsing', 'Layout (reflow)', 'Compositing', 'Color resolution'],
        correctIndex: 1,
        explanation: 'Layout computes each box’s geometry after computed styles are known; changes to geometry trigger it again.',
      },
    ],
    difficulty: 'Advanced',
    minutes: 6,
    docs: [
      mdn('Web/Performance/Guides/How_browsers_work', 'How browsers work'),
      mdn('Web/CSS/content-visibility', 'content-visibility'),
      spec('https://www.w3.org/TR/css-contain-2/', 'CSS Containment Module Level 2'),
    ],
    demo: {
      html: `<div class="track">\n  <div class="box box-a">left</div>\n  <div class="box box-b">transform</div>\n</div>`,
      css: `.track {\n  display: grid;\n  gap: 18px;\n  padding: 20px;\n  background: #f8fafc;\n  border-radius: 12px;\n  overflow: hidden;\n}\n\n.box {\n  width: 96px;\n  padding: 12px 0;\n  text-align: center;\n  border-radius: 10px;\n  color: #ffffff;\n  font: 700 14px system-ui, sans-serif;\n}\n\n.box-a {\n  position: relative;\n  background: #b45309;\n  animation: slide-a 1.4s ease-in-out infinite alternate;\n}\n\n@keyframes slide-a {\n  from { left: 0; }\n  to { left: 140px; }\n}\n\n.box-b {\n  background: #0f766e;\n  animation: slide-b 1.4s ease-in-out infinite alternate;\n}\n\n@keyframes slide-b {\n  from { transform: translateX(0); }\n  to { transform: translateX(140px); }\n}`,
    },
  },

  '/reflow': {
    bigIdea:
      'Reflow is when the browser recalculates layout; repaint is when it redraws pixels; compositing is when it reassembles layers. Layout thrashing happens when JavaScript alternates between changing styles and reading measurements, forcing the browser to redo layout over and over within one frame.',
    analogy:
      'Reflow is moving furniture around a room, repaint is repainting the walls, and compositing is sliding a clear glass pane in front of the room. Moving one chair in a loop and measuring the room after every move is exhausting — that is layout thrashing.',
    tryIt:
      'Switch `.card-a` from animating `width` to animating `transform: scaleX()`, and pause the animation on `.card-b`. Profile the result to see how many frames spend time in Layout versus Composite.',
    keyTerms: [
      { term: 'Reflow (layout)', plain: 'Recalculating box sizes and positions after a geometry-affecting change.' },
      { term: 'Repaint', plain: 'Redrawing pixels when visual properties change without geometry changes.' },
      { term: 'Layout thrashing', plain: 'Repeated forced layouts caused by interleaving style writes and layout reads.' },
      { term: 'Containment', plain: 'CSS hints such as contain: layout that limit how far layout changes propagate.' },
    ],
    objectives: [
      'Classify CSS changes as layout, paint, or composite work.',
      'Batch DOM reads before writes to avoid forced synchronous layout.',
      'Use containment and transform-based animations to limit reflow scope.',
    ],
    sections: [
      {
        title: 'Three different costs',
        body: 'Changing `color`, `background`, `box-shadow`, or `filter` usually requires repaint but not layout. Changing `width`, `height`, `margin`, `padding`, `border-width`, `font-size`, or `position` offsets requires layout, which is more expensive because it affects surrounding boxes. Changing `transform` or `opacity` on its own can often be handled at composite time. Use CSS containment so a change inside a card does not force layout for the entire page.',
        code: `.card {\n  contain: layout paint;\n}\n\n.button {\n  transition: transform 160ms ease-out, background-color 160ms ease-out;\n}\n\n.button:hover {\n  transform: translateY(-2px);\n}`,
      },
      {
        title: 'Batching reads and writes',
        body: 'In JavaScript, write all style changes first, then read all measurements — or collect reads before writes. Interleaving them (write, read, write, read) forces synchronous layout each time. For animations, prefer CSS transform and opacity over updating `style.left` or `style.width` on every frame. Measure before optimizing with the Performance panel and paint flashing.',
        code: `// Good: batch reads, then writes\nconst heights = items.map((el) => el.offsetHeight);\nitems.forEach((el, i) => {\n  el.style.transform = \`translateY(\${heights[i]}px)\`;\n});\n\n// Avoid: read after every write\n// el.style.width = "200px";\n// const h = el.offsetHeight; // forces layout`,
      },
    ],
    pitfalls: [
      'Animating width, height, top, or left and assuming the GPU will make it smooth automatically.',
      'Reading offsetWidth or getBoundingClientRect after every style write inside a loop.',
      'Applying will-change permanently to every card in a large list, consuming GPU memory.',
      'Changing a deeply nested element without containment and forcing layout on the whole page.',
    ],
    checks: [
      {
        question: 'Which change most likely triggers layout (reflow) rather than only paint or composite?',
        options: ['background-color', 'transform: translateY(4px)', 'padding', 'opacity'],
        correctIndex: 2,
        explanation: 'Padding changes the size of the box and surrounding layout, forcing reflow; the others usually repaint or composite only.',
      },
      {
        question: 'What is layout thrashing?',
        options: [
          'Using too many CSS classes in one selector.',
          'Alternating style writes and layout reads so the browser is forced to recalculate layout repeatedly.',
          'Loading too many font files at once.',
          'Animating with @keyframes instead of transitions.',
        ],
        correctIndex: 1,
        explanation: 'Forcing layout in a read right after a write creates repeated synchronous layout passes, which can make a page janky.',
      },
    ],
    difficulty: 'Advanced',
    minutes: 5,
    docs: [
      mdn('Web/Performance/Guides/How_browsers_work', 'How browsers work'),
      mdn('Web/CSS/CSS_containment/Using_CSS_containment', 'Using CSS containment'),
      { label: 'web.dev · Avoid large, complex layouts and layout thrashing', href: 'https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing' },
    ],
    demo: {
      html: `<div class="stage">\n  <div class="meter meter-a">width</div>\n  <div class="meter meter-b">transform</div>\n</div>`,
      css: `.stage {\n  display: grid;\n  gap: 20px;\n  padding: 20px;\n  background: #f8fafc;\n  border-radius: 12px;\n}\n\n.meter {\n  padding: 12px 14px;\n  border-radius: 8px;\n  color: #ffffff;\n  font: 700 14px system-ui, sans-serif;\n  transform-origin: left center;\n}\n\n.meter-a {\n  width: 160px;\n  background: #b45309;\n  animation: grow-width 1.6s ease-in-out infinite alternate;\n}\n\n@keyframes grow-width {\n  from { width: 120px; }\n  to { width: 260px; }\n}\n\n.meter-b {\n  width: 160px;\n  background: #0f766e;\n  animation: grow-scale 1.6s ease-in-out infinite alternate;\n}\n\n@keyframes grow-scale {\n  from { transform: scaleX(0.75); }\n  to { transform: scaleX(1.6); }\n}`,
    },
  },

  '/gpu': {
    bigIdea:
      'GPU acceleration moves visual work to the graphics processor by placing elements on compositor layers. Transforms, opacity, and certain 3D hints can create layers, letting the compositor move or fade them without repainting. Layers are powerful but consume memory, so promote only what is actually animating or changing.',
    analogy:
      'Think of a magnetic whiteboard with stickers. Instead of redrawing the whole board every frame, the GPU slides a sticker around on top. Too many giant stickers, though, and the board runs out of space.',
    tryIt:
      'Remove the `will-change: transform` line from `.tile` and notice the page still animates on transform, just with a different hint to the compositor. Then try adding `will-change` to every `.item` in the list and remember the memory cost.',
    keyTerms: [
      { term: 'Compositor layer', plain: 'A separate texture the GPU can move, scale, or fade independently.' },
      { term: 'will-change', plain: 'A CSS hint that an element will change soon, allowing earlier layer or optimisation decisions.' },
      { term: 'Rasterization', plain: 'Turning vector drawing commands into pixels for a layer.' },
      { term: 'Layer explosion', plain: 'Creating too many layers, causing high GPU memory use and slower compositing.' },
    ],
    objectives: [
      'Explain how GPU-composited properties avoid layout and paint during animation.',
      'Use will-change and transform hints selectively and temporarily.',
      'Recognise memory and battery trade-offs of GPU layers on low-end devices.',
    ],
    sections: [
      {
        title: 'Promoting layers',
        body: 'Properties that commonly get their own compositor layer include 3D transforms (`translate3d`, `translateZ(0)`), animating `transform` or `opacity`, `will-change: transform`, and elements above a video or canvas. Promotion helps when an element animates frequently, but each layer is a texture in GPU memory. On large pages or low-memory phones, excessive layers can hurt more than they help.',
        code: `.floating-badge {\n  will-change: transform;\n  transition: transform 200ms ease-out;\n}\n\n.floating-badge:hover {\n  transform: translateY(-4px);\n}`,
      },
      {
        title: 'Using GPU hints responsibly',
        body: 'Prefer animating `transform` and `opacity` rather than `top` or `box-shadow`. Use `will-change` only on elements that are about to animate, ideally toggled with a class for the duration of an interaction, then removed. Do not leave `will-change` on hundreds of list items. For long lists, `content-visibility: auto` reduces rendering work for off-screen content without creating a layer for every row.',
        code: `.row {\n  content-visibility: auto;\n  contain-intrinsic-size: auto 56px;\n}\n\n/* Only hint during an interaction */\n.dragging {\n  will-change: transform;\n}`,
      },
    ],
    pitfalls: [
      'Adding `will-change: transform` to every element as a blanket performance “fix”.',
      'Animating `box-shadow`, `filter: blur()`, or `backdrop-filter` on large surfaces and expecting compositor-only performance.',
      'Using `translateZ(0)` hacks everywhere and increasing GPU memory usage.',
      'Assuming GPU acceleration fixes layout thrashing; layout still happens before compositing.',
    ],
    checks: [
      {
        question: 'What is the main risk of applying `will-change: transform` to every card in a long list?',
        options: [
          'It prevents the cards from being clickable.',
          'It can create too many compositor layers and consume excessive GPU memory.',
          'It disables CSS transitions.',
          'It forces a page reload.',
        ],
        correctIndex: 1,
        explanation: 'Each promoted layer takes texture memory; hundreds of layers can hurt performance and battery life, especially on mobile.',
      },
      {
        question: 'Which pair of properties is usually the best choice for GPU-friendly animation?',
        options: ['width and height', 'transform and opacity', 'top and left', 'margin and padding'],
        correctIndex: 1,
        explanation: 'transform and opacity can be handled by the compositor without recalculating layout or repainting large areas.',
      },
    ],
    difficulty: 'Advanced',
    minutes: 5,
    docs: [
      mdn('Web/CSS/will-change', 'will-change'),
      mdn('Web/Performance/Guides/How_browsers_work', 'How browsers work'),
      { label: 'web.dev · Stick to compositor-only properties', href: 'https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count' },
    ],
    demo: {
      html: `<div class="board">\n  <div class="tile">GPU-friendly transform</div>\n</div>`,
      css: `.board {\n  display: grid;\n  place-items: center;\n  min-height: 170px;\n  background: #f8fafc;\n  border-radius: 12px;\n  overflow: hidden;\n}\n\n.tile {\n  padding: 16px 20px;\n  border-radius: 12px;\n  background: #0f766e;\n  color: #ffffff;\n  font: 700 14px system-ui, sans-serif;\n  box-shadow: 0 8px 18px rgb(15 23 42 / 20%);\n  translate: 0 0;\n  animation: glide 1.6s ease-in-out infinite alternate;\n}\n\n@keyframes glide {\n  from { transform: translateX(-50px) rotate(-3deg); }\n  to { transform: translateX(50px) rotate(3deg); }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .tile { animation: none; }\n}`,
    },
  },

  '/architecture': {
    bigIdea:
      'CSS architecture is the set of conventions that keep styles predictable as a project grows: naming patterns like BEM, separation of structure and skin from OOCSS, layered organisation from SMACSS and ITCSS, reusable design tokens, and low, flat specificity. The goal is that adding a feature never requires fighting existing styles.',
    analogy:
      'A growing city needs zoning, street names, and building codes so new buildings connect cleanly to utilities. CSS architecture is that planning for stylesheets: names and layers tell every developer where a rule belongs and what it is allowed to affect.',
    tryIt:
      'Change the modifier class `.card--featured` to a second `.card` class or an ID selector and see how specificity starts to fight you. Then remove the modifier class and notice that the component keeps its default look without extra overrides.',
    keyTerms: [
      { term: 'BEM', plain: 'Block, Element, Modifier naming: .card, .card__title, .card--featured.' },
      { term: 'OOCSS', plain: 'Object-Oriented CSS: separate reusable structure from visual skin.' },
      { term: 'SMACSS', plain: 'Scalable and Modular Architecture for CSS: base, layout, module, state, and theme categories.' },
      { term: 'Design token', plain: 'A named variable for a design decision such as colour, spacing, or radius.' },
      { term: 'Specificity budget', plain: 'A deliberate limit on selector weight, usually one class per component rule.' },
    ],
    objectives: [
      'Name components with BEM so class names describe their role and layer.',
      'Replace deep descendant selectors with flat, single-class rules and modifiers.',
      'Organise tokens, reset, components, and utilities using cascade layers or file structure.',
    ],
    sections: [
      {
        title: 'BEM and flat specificity',
        body: 'A BEM block is a standalone component (`.card`), an element is a part inside it (`.card__title`), and a modifier changes a variant (`.card--featured`). Every selector is a single class, so specificity stays flat and any modifier can override the base regardless of source order. This makes components portable and keeps overrides predictable without `!important`.',
        code: `<article class="card card--featured">\n  <h2 class="card__title">Featured</h2>\n  <p class="card__body">Flat, predictable class names.</p>\n</article>`,
      },
      {
        title: 'Layers, tokens, and utilities',
        body: 'Organise styles in layers: tokens and reset at the bottom, base element styles, reusable layout primitives, components, then utilities at the top. Cascade layers make that order explicit. Keep state classes such as `.is-open` responsible for one visual state change, and use tokens for colour, spacing, and radii so themes can change without editing every component.',
        code: `@layer reset, tokens, base, components, utilities;\n\n@layer tokens {\n  :root {\n    --color-brand: #0f766e;\n    --space-4: 1rem;\n    --radius-md: 0.75rem;\n  }\n}\n\n@layer components {\n  .card {\n    padding: var(--space-4);\n    border: 2px solid var(--color-brand);\n    border-radius: var(--radius-md);\n  }\n  .card--featured {\n    background: #f0fdfa;\n  }\n}`,
      },
    ],
    pitfalls: [
      'Writing deep descendant selectors such as `.page .content .card .title`, which become brittle and hard to override.',
      'Styling with IDs or repeatedly adding !important until no one knows which rule wins.',
      'Naming classes after appearance (`.redText`, `.mt20`), so the name becomes a lie when the design changes.',
      'Having no token layer, so colours and spacing are scattered as magic numbers across files.',
    ],
    checks: [
      {
        question: 'Which class name follows the BEM convention for a title element inside a card block?',
        options: ['.card-title-red', '.card__title', '#card .title', '.card .title'],
        correctIndex: 1,
        explanation: 'BEM joins the block and element with a double underscore: .card__title. It stays a single flat class.',
      },
      {
        question: 'Why does BEM help keep specificity flat?',
        options: [
          'It forces every rule to use !important.',
          'Each selector is a single class name, avoiding nested descendant chains and ID selectors.',
          'It removes the cascade from CSS.',
          'It compiles CSS into inline styles.',
        ],
        correctIndex: 1,
        explanation: 'Single-class selectors all share the same specificity, so source order and modifiers determine overrides cleanly.',
      },
    ],
    difficulty: 'Advanced',
    minutes: 5,
    docs: [
      mdn('Web/CSS/CSS_cascade/Cascade', 'Cascade'),
      mdn('Web/CSS/CSS_cascade/Layer', 'Cascade layers'),
      spec('https://www.w3.org/TR/css-cascade-5/', 'CSS Cascading and Inheritance Level 5'),
    ],
    demo: {
      html: `<article class="card card--featured">\n  <h2 class="card__title">Featured plan</h2>\n  <p class="card__body">Flat class names keep overrides predictable.</p>\n  <button class="button" type="button">Choose plan</button>\n</article>`,
      css: `:root {\n  --brand: #0f766e;\n  --space: 16px;\n  --radius: 12px;\n}\n\n.card {\n  max-width: 340px;\n  padding: var(--space);\n  border: 2px solid var(--brand);\n  border-radius: var(--radius);\n  background: #ffffff;\n}\n\n.card__title {\n  margin: 0 0 6px;\n  font-size: 1.2rem;\n}\n\n.card__body {\n  margin: 0 0 14px;\n  color: #475569;\n}\n\n.card--featured {\n  background: #f0fdfa;\n}\n\n.button {\n  padding: 8px 12px;\n  border: 0;\n  border-radius: 8px;\n  background: var(--brand);\n  color: #ffffff;\n  font: inherit;\n}`,
    },
  },

  '/debugging': {
    bigIdea:
      'Debugging CSS is mostly a process of elimination. DevTools lets you inspect the matched rules and computed styles, toggle declarations on and off, check the box-model diagram, visualise Grid and Flexbox overlays, and profile rendering. Isolating the smallest failing element usually reveals the cause faster than guessing.',
    analogy:
      'A detective does not rearrange the whole room hoping the missing key appears. They check one drawer at a time, verify what is actually there, and follow the evidence. DevTools is the magnifying glass for computed styles.',
    tryIt:
      'Toggle the debug outline rule on `.debug` and watch the nested boxes reveal their boundaries. Then open DevTools, inspect a box, and uncheck rules one by one to see which one is winning.',
    keyTerms: [
      { term: 'Computed style', plain: 'The final resolved value of every CSS property after the cascade and inheritance.' },
      { term: 'Matched rules', plain: 'The list of selectors applying to the selected element, ordered by origin and specificity.' },
      { term: 'Grid/Flex overlay', plain: 'A DevTools visualisation that shows tracks, gaps, and alignment lines.' },
      { term: 'Coverage', plain: 'A DevTools report showing how much of each stylesheet or script is actually used.' },
    ],
    objectives: [
      'Inspect computed styles and excluded rules to find why a declaration is not applying.',
      'Use visual debug outlines and Grid/Flex overlays to identify layout problems quickly.',
      'Check issues across light/dark themes, zoom levels, and mobile viewports before shipping.',
    ],
    sections: [
      {
        title: 'Inspecting the cascade',
        body: 'Select an element and open the Styles panel: declarations with a strikethrough are overridden by a stronger rule, and the Computed panel shows the final values. Toggling a rule on and off is a quick test. If a custom property is involved, inspect the Computed panel to see the resolved value. Remember that media queries and container queries only show rules that currently match, so resize the viewport to test breakpoints.',
        code: `/* Quick debug overlay: reveals boxes and nesting */\n.debug * {\n  outline: 1px solid rgb(180 83 9 / 65%);\n  outline-offset: -1px;\n}`,
      },
      {
        title: 'Finding layout bugs quickly',
        body: 'For layout bugs, add a temporary outline or semi-transparent background to see boxes and overlap. Enable Grid or Flex overlay badges in the Elements panel. For overflow, check for unscaled images (`max-width: 100%`), fixed widths, or long unbreakable strings. Use device emulation and browser zoom, verify at 320px wide, then remove temporary debug styles.',
        code: `.debug-grid {\n  background-image: linear-gradient(to right, #cbd5e1 1px, transparent 1px);\n  background-size: 24px 100%;\n}\n\n/* Or use DevTools live: */\n/* * { outline: 1px solid #b45309; } */`,
      },
    ],
    pitfalls: [
      'Adding !important or random overrides before checking which rule is actually winning.',
      'Debugging only in one viewport size and missing overflow on mobile or at 200% zoom.',
      'Forgetting that a stylesheet failed to load or a selector has a typo, so no rule matches at all.',
      'Leaving temporary debug outlines or background lines in production CSS.',
    ],
    checks: [
      {
        question: 'A declaration in DevTools has a strikethrough. What does that mean?',
        options: [
          'The property is invalid and ignored.',
          'The declaration is overridden by another rule with higher priority or later source order.',
          'The stylesheet has not finished loading.',
          'The browser does not support that property.',
        ],
        correctIndex: 1,
        explanation: 'A strikethrough marks an overridden declaration; invalid properties are usually flagged with a warning icon instead.',
      },
      {
        question: 'Which tool helps you see the tracks, gaps, and alignment of a CSS Grid directly on the page?',
        options: ['The colour picker', 'The Grid overlay in DevTools Elements panel', 'The Network waterfall', 'The Application tab localStorage viewer'],
        correctIndex: 1,
        explanation: 'DevTools offers a Grid badge and overlay that visualise grid lines, tracks, and gaps for the selected container.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/CSS_cascade/Specificity', 'Specificity'),
      mdn('Web/CSS/CSS_grid_layout/Inspecting_grids', 'Inspecting grids'),
      { label: 'Chrome DevTools · View and change CSS', href: 'https://developer.chrome.com/docs/devtools/css' },
    ],
    demo: {
      html: `<div class="debug">\n  <div class="card">\n    <h2>Inspect me</h2>\n    <p class="copy">Each box has a debug outline showing its size.</p>\n  </div>\n</div>`,
      css: `.debug {\n  padding: 18px;\n  background: #f8fafc;\n  border-radius: 12px;\n}\n\n.debug * {\n  outline: 2px solid rgb(180 83 9 / 70%);\n  outline-offset: -2px;\n}\n\n.card {\n  padding: 16px;\n  border-radius: 10px;\n  background: #ffffff;\n}\n\n.card h2 {\n  margin: 0 0 6px;\n}\n\n.copy {\n  margin: 0;\n  color: #475569;\n}`,
    },
  },

  '/houdini-paint': {
    bigIdea:
      'The CSS Paint API is a Houdini feature that lets JavaScript draw an element’s background, border image, or mask through a Paint Worklet. You register a custom painter with registerPaint(), load it with CSS.paintWorklet.addModule(), and use it as `background-image: paint(name)`. Because the painter draws procedurally using the element’s size and custom properties, one worklet replaces dozens of static images.',
    analogy:
      'Instead of printing a separate wallpaper for every wall size, you hand the decorator a recipe. For each room, the decorator measures the wall and paints the pattern to fit exactly.',
    tryIt:
      'Edit `--dot-gap` and `--dot-size` in the CSS and observe the fallback pattern. In browsers that support the Paint API, the paint worklet draws dots at these sizes; everywhere else, the layered background fallback keeps the design intact.',
    keyTerms: [
      { term: 'registerPaint()', plain: 'The worklet function that defines a named painter and the properties it reads.' },
      { term: 'PaintRenderingContext2D', plain: 'A Canvas-like drawing context provided inside the paint worklet.' },
      { term: 'CSS.paintWorklet', plain: 'The browser object used to load a paint worklet module.' },
      { term: 'inputProperties', plain: 'The custom properties declared so the browser re-runs the painter when they change.' },
    ],
    objectives: [
      'Explain how a paint worklet draws an element’s background from a canvas-like API.',
      'Declare inputProperties and read custom properties inside paint().',
      'Always provide a CSS fallback for browsers without Paint API support.',
    ],
    sections: [
      {
        title: 'Writing a paint worklet',
        body: 'A paint worklet registers a class using `registerPaint("dot-grid", class { ... })`. The static `inputProperties` getter tells the browser which custom properties should trigger a repaint. Inside `paint(ctx, size, properties)`, you draw with `ctx.fillRect`, paths, and colours; `size` gives the element’s current dimensions, so the pattern adapts to any box.',
        code: `// dots.js\nregisterPaint("dot-grid", class {\n  static get inputProperties() {\n    return ["--dot-gap", "--dot-color"];\n  }\n\n  paint(ctx, size, props) {\n    const gap = parseFloat(props.get("--dot-gap")) || 16;\n    const color = props.get("--dot-color") || "#0f766e";\n    ctx.fillStyle = color;\n    for (let y = gap / 2; y < size.height; y += gap) {\n      for (let x = gap / 2; x < size.width; x += gap) {\n        ctx.beginPath();\n        ctx.arc(x, y, 1.5, 0, Math.PI * 2);\n        ctx.fill();\n      }\n    }\n  }\n});`,
      },
      {
        title: 'Using it with a fallback',
        body: 'First paint a normal CSS background so every browser shows something. Then, only when `CSS.paintWorklet` exists, load the worklet module and layer `paint(dot-grid)` on top. Register custom properties with `@property` (or CSS.registerProperty) so their syntax is validated. Keep drawing loops small: paint worklets can run every time the element resizes, so avoid huge loops or expensive shadow operations.',
        code: `.pattern {\n  --dot-gap: 16px;\n  --dot-color: #0f766e;\n  background-color: #f8fafc;\n  background-image: radial-gradient(#0f766e 1.2px, transparent 1.6px);\n  background-size: var(--dot-gap) var(--dot-gap);\n}\n\n@supports (background: paint(dot-grid)) {\n  .pattern {\n    background-image: paint(dot-grid);\n  }\n}`,
      },
    ],
    pitfalls: [
      'Shipping a paint() background with no fallback, so unsupported browsers show nothing.',
      'Forgetting to list custom properties in inputProperties, so changing a CSS variable does not repaint.',
      'Running heavy loops or drawing huge canvases inside paint() and slowing down resize or scroll.',
      'Calling CSS.paintWorklet.addModule() without checking support first, throwing an error in unsupported browsers.',
    ],
    checks: [
      {
        question: 'Which method tells the browser to load and register a paint worklet module?',
        options: [
          'CSS.paintWorklet.addModule("dots.js")',
          'registerPaint.addModule("dots.js")',
          'new PaintWorklet("dots.js")',
          'paint.load("dots.js")',
        ],
        correctIndex: 0,
        explanation: 'CSS.paintWorklet.addModule() fetches and registers the worklet script; the script itself calls registerPaint().',
      },
      {
        question: 'What is the purpose of listing custom properties in the static inputProperties getter?',
        options: [
          'It automatically gives them colour contrast checks.',
          'It allows the browser to supply their values and re-run paint() when they change.',
          'It converts them into SCSS variables.',
          'It prevents the worklet from running more than once.',
        ],
        correctIndex: 1,
        explanation: 'inputProperties declares which custom properties the painter depends on, enabling updates when those properties change.',
      },
    ],
    difficulty: 'Advanced',
    minutes: 6,
    docs: [
      mdn('Web/API/CSS_Painting_API', 'CSS Painting API'),
      mdn('Web/API/CSS/paintWorklet_static', 'CSS.paintWorklet'),
      spec('https://www.w3.org/TR/css-paint-api-1/', 'CSS Painting API Level 1'),
    ],
    demo: {
      html: `<div class="pattern">\n  <div class="content">Procedural dot background with a CSS fallback</div>\n</div>`,
      css: `.pattern {\n  --dot-gap: 18px;\n  --dot-color: #0f766e;\n  padding: 28px 20px;\n  border-radius: 12px;\n  background-color: #f8fafc;\n  background-image: radial-gradient(var(--dot-color) 1.5px, transparent 1.8px);\n  background-size: var(--dot-gap) var(--dot-gap);\n}\n\n@supports (background: paint(dot-grid)) {\n  .pattern {\n    /* Requires the paint worklet registered in JavaScript */\n    background-image: paint(dot-grid);\n  }\n}\n\n.content {\n  display: inline-block;\n  padding: 10px 14px;\n  background: #ffffff;\n  border: 1px solid #cbd5e1;\n  border-radius: 8px;\n  font: 600 15px system-ui, sans-serif;\n  color: #0f172a;\n}`,
    },
  },

  '/houdini-typedom': {
    bigIdea:
      'The CSS Typed Object Model (Typed OM) exposes CSS values to JavaScript as typed objects instead of strings. Instead of reading `"120px"` and parsing numbers yourself, you get a CSSUnitValue with a value and unit, perform unit-aware math, and write values back through attributeStyleMap or element.style. It reduces string parsing bugs and speeds up repeated style updates.',
    analogy:
      'Working with CSS strings is like measuring with unmarked sticks and reading the label aloud. Typed OM gives you labelled measuring cups: 120 millilitres is an object with a number and a unit, so adding 20 millilitres is a real calculation.',
    tryIt:
      'The preview shows a size token with a fallback color. In a browser console, inspect `el.attributeStyleMap` and try setting `width` to `CSS.px(240)`; then edit the CSS custom property in the sandbox to see the equivalent declarative value.',
    keyTerms: [
      { term: 'CSSUnitValue', plain: 'A typed value with a numeric value and unit, such as CSS.px(16) or CSS.rem(2).' },
      { term: 'StylePropertyMap', plain: 'A map-like API for reading and writing an element’s inline styles with typed values.' },
      { term: 'computedStyleMap()', plain: 'Returns a read-only typed style map of resolved computed values.' },
      { term: 'toSum()', plain: 'Converts a unit value to another unit and returns a CSSMathSum ready for calculation.' },
    ],
    objectives: [
      'Set and update CSS properties with attributeStyleMap and typed values.',
      'Read computed values without parsing strings and perform safe unit math.',
      'Feature-detect Typed OM and keep a string or CSS-variable fallback for unsupported browsers.',
    ],
    sections: [
      {
        title: 'Setting typed values',
        body: '`element.attributeStyleMap.set("width", CSS.px(240))` sets width directly and skips CSS string parsing. Property names can be passed as strings or using the camelCase `element.attributeStyleMap` APIs with kebab-case strings; values can be built with constructors like `CSS.px()`, `CSS.rem()`, `CSS.deg()`, `CSS.ms()`, or `CSS.number()`. The result is the same inline style but represented and validated as typed data.',
        code: `const box = document.querySelector(".box");\nif ("attributeStyleMap" in box) {\n  box.attributeStyleMap.set("width", CSS.px(240));\n  box.attributeStyleMap.set("opacity", CSS.number(0.8));\n}`,
      },
      {
        title: 'Reading values and doing math',
        body: '`computedStyleMap()` returns a read-only map of the element’s resolved computed styles. Unit values support `to()` and `toSum()`, so you can add lengths in compatible dimensions without manual string concatenation. Some properties compute to keywords, so check the value type before doing arithmetic, and feature-detect Typed OM before relying on it.',
        code: `const styles = box.computedStyleMap();\nconst width = styles.get("width"); // CSSUnitValue, e.g. 160px\nconst gap = CSS.px(24);\n\nif (width instanceof CSSUnitValue) {\n  const total = width.toSum({ px: 1 }).add(gap.toSum({ px: 1 }));\n  box.attributeStyleMap.set("width", total);\n} else {\n  // Fallback for browsers without Typed OM\n  box.style.width = "184px";\n}`,
      },
    ],
    pitfalls: [
      'Assuming Typed OM exists everywhere; feature-detect `attributeStyleMap` and `computedStyleMap` before using them.',
      'Forgetting that computed values are often resolved to pixels, even if you wrote rem or percentages.',
      'Mixing incompatible units in arithmetic without converting through toSum() or to().',
      'Using Typed OM to update layout properties every frame instead of using transform for animation.',
    ],
    checks: [
      {
        question: 'Which constructor creates a typed CSS length value representing 16 pixels?',
        options: ['CSS.px(16)', 'CSS.length("16px")', 'new CSSValue(16, "px")', 'CSS.pixel(16)'],
        correctIndex: 0,
        explanation: 'CSS.px(16) returns a CSSUnitValue with value 16 and unit "px".',
      },
      {
        question: 'What does `element.computedStyleMap()` return?',
        options: [
          'A copy of the element’s HTML attributes',
          'A read-only map of resolved computed CSS values as typed objects',
          'The list of stylesheets loaded on the page',
          'A CSS string containing every rule matching the element',
        ],
        correctIndex: 1,
        explanation: 'computedStyleMap() exposes computed styles through the Typed OM interface, often with lengths resolved to pixels.',
      },
    ],
    difficulty: 'Advanced',
    minutes: 5,
    docs: [
      mdn('Web/API/CSS_Typed_OM_API', 'CSS Typed Object Model API'),
      mdn('Web/API/Element/attributeStyleMap', 'attributeStyleMap'),
      spec('https://www.w3.org/TR/css-typed-om-1/', 'CSS Typed OM Level 1'),
    ],
    demo: {
      html: `<div class="stage">\n  <div class="token-card">\n    <span class="label">Typed value idea</span>\n    <strong>CSS.px(240)</strong>\n  </div>\n</div>`,
      css: `.stage {\n  display: grid;\n  place-items: center;\n  min-height: 190px;\n  background: #f8fafc;\n  border-radius: 12px;\n}\n\n.token-card {\n  width: var(--card-width, 180px);\n  padding: 16px;\n  border: 2px solid #0f766e;\n  border-radius: 12px;\n  background: #ffffff;\n  font-family: system-ui, sans-serif;\n}\n\n.label {\n  display: block;\n  margin-bottom: 6px;\n  font-size: 12px;\n  letter-spacing: 0.08em;\n  text-transform: uppercase;\n  color: #0f766e;\n  font-weight: 700;\n}`,
    },
  },

  '/houdini-layout': {
    bigIdea:
      'The CSS Layout API lets JavaScript define completely new layout algorithms through a Layout Worklet. You register a layout with registerLayout(), implement intrinsicSizes() and layout(), and then use it in CSS as `display: layout(my-layout)`. It participates in normal flow and can respond to available space, custom properties, and child sizes — but it is complex and only worth using when CSS Grid and Flexbox truly cannot express the layout.',
    analogy:
      'Flexbox and Grid are ready-made shelving systems. The Layout API lets you write instructions for a custom shelving robot: you tell it how much space each item needs and how to arrange them, and the browser asks your robot for sizes whenever the room changes.',
    tryIt:
      'The preview uses a Flexbox fallback. Edit `--gap` on the fallback and then compare it with the `@supports (display: layout(stack))` block, which would switch to the custom layout only where the Layout API is supported.',
    keyTerms: [
      { term: 'registerLayout()', plain: 'Registers a named layout algorithm inside a layout worklet module.' },
      { term: 'LayoutWorklet', plain: 'The browser API (CSS.layoutWorklet) that loads layout worklet modules.' },
      { term: 'Intrinsic sizes', plain: 'The min-content, max-content, and fit-content sizes a layout reports to the browser.' },
      { term: 'Layout fragment', plain: 'The positioned child boxes returned from the worklet’s layout() method.' },
    ],
    objectives: [
      'Describe the two methods a layout worklet must implement.',
      'Use intrinsicSizes() and layout() to place child fragments in flow.',
      'Ship a CSS fallback and feature-detect Layout API support before loading the worklet.',
    ],
    sections: [
      {
        title: 'Defining a layout worklet',
        body: 'A layout class defines `static inputProperties`, `async intrinsicSizes(children, edges, styleMap)`, and `async layout(children, edges, constraints, styleMap)`. The browser calls `intrinsicSizes` to find the layout’s min/max content size, then calls `layout` with the available inline and block space. You return child fragments positioned inside the container. A simple stacked layout can use `children[i].layoutNextFragment(...)` or manually set inline/block offsets.',
        code: `// stack-layout.js\nregisterLayout("stack", class {\n  static get inputProperties() { return ["--gap"]; }\n\n  async intrinsicSizes(children, edges) {\n    // Simplified: report a basic preferred size\n    return { minContentSize: 0, maxContentSize: 0 };\n  }\n\n  async layout(children, edges, constraints, styleMap) {\n    const gap = parseFloat(styleMap.get("--gap")) || 0;\n    let y = edges.blockStart;\n    const fragments = [];\n    for (const child of children) {\n      const fragment = await child.layoutNextFragment({\n        fixedInlineSize: constraints.availableInlineSize,\n      });\n      fragment.inlineOffset = edges.inlineStart;\n      fragment.blockOffset = y;\n      y += fragment.blockSize + gap;\n      fragments.push(fragment);\n    }\n    return {\n      autoBlockSize: Math.max(0, y - gap + edges.blockEnd),\n      childFragments: fragments,\n    };\n  }\n});`,
      },
      {
        title: 'Registering and using with a fallback',
        body: 'Check for `CSS.layoutWorklet`, call `await CSS.layoutWorklet.addModule("stack-layout.js")`, and only then apply `display: layout(stack)`. Because Layout API support is limited, always provide a standard Flexbox or Grid fallback and enhance inside `@supports (display: layout(stack))`. Keep in mind that DOM order stays the source order for accessibility, even if the custom layout places boxes differently.',
        code: `.stack {\n  display: flex;\n  flex-direction: column;\n  gap: var(--gap, 12px);\n}\n\n@supports (display: layout(stack)) {\n  .stack {\n    display: layout(stack);\n    --gap: 12px;\n  }\n}\n\n.js:not([data-layout-ready]) .stack {\n  /* Flexbox fallback remains until the worklet is registered */\n}`,
      },
    ],
    pitfalls: [
      'Loading the layout worklet and switching display without checking support or providing a Flexbox/Grid fallback.',
      'Forgetting to account for container edges, borders, and padding in offset calculations.',
      'Ignoring intrinsic sizing, causing the layout to collapse inside flex or grid parents.',
      'Trying to replace simple Flexbox or Grid layouts with a custom worklet and adding unnecessary complexity.',
    ],
    checks: [
      {
        question: 'Which two methods does a layout worklet class primarily implement?',
        options: [
          'paint() and draw()',
          'intrinsicSizes() and layout()',
          'measure() and render()',
          'parse() and serialize()',
        ],
        correctIndex: 1,
        explanation: 'The browser calls intrinsicSizes() to learn preferred sizes and layout() to produce positioned child fragments.',
      },
      {
        question: 'What is the most reliable way to add a Layout API component today?',
        options: [
          'Use `display: layout(name)` directly with no fallback.',
          'Provide a standard Flexbox or Grid layout as the base, then enhance inside @supports after loading the worklet.',
          'Require users to enable a browser flag.',
          'Load the worklet after page render and ignore unsupported browsers.',
        ],
        correctIndex: 1,
        explanation: 'Layout API support is limited, so progressive enhancement with a robust CSS fallback keeps the page usable everywhere.',
      },
    ],
    difficulty: 'Advanced',
    minutes: 6,
    docs: [
      mdn('Web/API/CSS_Layout_API', 'CSS Layout API'),
      mdn('Web/API/CSS/layoutWorklet_static', 'CSS.layoutWorklet'),
      spec('https://www.w3.org/TR/css-layout-api-1/', 'CSS Layout API Level 1'),
    ],
    demo: {
      html: `<div class="stack">\n  <div class="item">Item one</div>\n  <div class="item">Item two</div>\n  <div class="item">Item three</div>\n</div>`,
      css: `.stack {\n  --gap: 12px;\n  display: flex;\n  flex-direction: column;\n  gap: var(--gap);\n  max-width: 360px;\n  padding: 16px;\n  background: #f8fafc;\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n}\n\n@supports (display: layout(stack)) {\n  .stack {\n    /* Would use paint/layout worklet only after JS registers it */\n    /* display: layout(stack); */\n  }\n}\n\n.item {\n  padding: 12px 14px;\n  border-radius: 8px;\n  background: #ccfbf1;\n  border: 1px solid #0f766e;\n  color: #134e4a;\n  font: 600 15px system-ui, sans-serif;\n}`,
    },
  },
};

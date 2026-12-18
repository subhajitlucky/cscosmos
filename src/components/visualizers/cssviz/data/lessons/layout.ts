import { mdn, spec, type CssLesson } from './types';

export const LAYOUT_LESSONS: Record<string, CssLesson> = {
  '/box-model': {
    bigIdea:
      'Every element renders as a rectangular box made of four layers: content, padding, border, and margin. The width property only always means the content width by default; switching to box-sizing: border-box makes width include padding and border, which makes layouts far easier to predict.',
    analogy:
      'Picture a framed photo in a padded parcel: the photo is the content, the padding is bubble wrap, the frame is the border, and the margin is empty shelf space kept around the parcel.',
    tryIt:
      'Compare the blue `content-box` card with the green `border-box` card. Toggle the `box-sizing` line or change padding to 32px and watch which card grows beyond its declared 180px width.',
    keyTerms: [
      { term: 'Content box', plain: 'The area that holds the element’s text, image, or child content.' },
      { term: 'Padding', plain: 'Space inside the border that pushes the content away from the edge.' },
      { term: 'Border', plain: 'The edge drawn around the padding and content.' },
      { term: 'box-sizing', plain: 'Selects whether width/height describe only content or include padding and border.' },
      { term: 'Margin collapse', plain: 'Adjacent vertical margins of normal block boxes can combine into one shared gap.' },
    ],
    objectives: [
      'Calculate the rendered width of an element under content-box and border-box.',
      'Choose box-sizing deliberately and explain why border-box is common in design systems.',
      'Spot when margin collapsing or overflow changes the visual gap you expected.',
    ],
    sections: [
      {
        title: 'Content-box versus border-box math',
        body: 'With the default content-box sizing, `width: 180px; padding: 20px; border: 6px solid` produces a border box that is 180 + 40 + 12 = 232px wide. With `box-sizing: border-box`, the same declarations keep the border box at 180px and shrink the content area instead. Padding still adds space inside the box, and margin always sits outside the border.',
        code: `.content-box {\n  box-sizing: content-box;\n  width: 180px;\n  padding: 20px;\n  border: 6px solid #2563eb;\n}\n\n.border-box {\n  box-sizing: border-box;\n  width: 180px;\n  padding: 20px;\n  border: 6px solid #0f766e;\n}`,
      },
      {
        title: 'Overflow and margin collapsing',
        body: 'If content is wider than the content box, it overflows unless you set `overflow: hidden`, `auto`, or `clip`. Be careful: `overflow: hidden` also clips focus rings and shadows. For vertical spacing, margins of adjacent block siblings collapse to the larger margin, not the sum, unless a border, padding, or a new formatting context such as `display: flow-root` separates them.',
        code: `.sibling-a { margin-bottom: 32px; }\n.sibling-b { margin-top: 20px; }\n/* Gap between the two boxes is 32px: max(32, 20) */\n\n.parent {\n  display: flow-root; /* keeps child margins inside */\n}`,
      },
    ],
    pitfalls: [
      'Adding padding to a content-box element and expecting its rendered width to stay at the declared width.',
      'Using overflow: hidden on a container that holds keyboard focus rings or dropdowns, clipping them.',
      'Confusing padding (inside the border) with margin (outside it).',
    ],
    checks: [
      {
        question: 'An element uses the default content-box sizing with width: 200px, padding: 16px, and border: 4px. How wide is its border box?',
        options: ['200px', '216px', '228px', '240px'],
        correctIndex: 3,
        explanation: 'Content-box adds left and right padding (32px) and border (8px): 200 + 32 + 8 = 240px.',
      },
      {
        question: 'What does box-sizing: border-box change?',
        options: [
          'It removes padding from the element.',
          'It makes width and height include padding and border, keeping the declared outer size.',
          'It automatically centers the element horizontally.',
          'It collapses vertical margins between siblings.',
        ],
        correctIndex: 1,
        explanation: 'With border-box, padding and border are drawn inside the declared width/height instead of adding to it.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/CSS_box_model/Introduction_to_the_CSS_box_model', 'Introduction to the CSS box model'),
      mdn('Web/CSS/box-sizing', 'box-sizing'),
      spec('https://www.w3.org/TR/css-box-3/', 'CSS Box Model Module Level 3'),
    ],
    demo: {
      html: `<div class="row">\n  <div class="box content">content-box</div>\n  <div class="box border">border-box</div>\n</div>`,
      css: `.row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 16px;\n}\n\n.box {\n  width: 180px;\n  padding: 20px;\n  border: 6px solid #2563eb;\n  background: #eff6ff;\n}\n\n.content {\n  box-sizing: content-box;\n}\n\n.border {\n  box-sizing: border-box;\n  border-color: #0f766e;\n  background: #ecfdf5;\n}`,
    },
  },

  '/display': {
    bigIdea:
      'The display property decides how an element participates in layout: block boxes start on a new line and accept width and height, inline boxes flow inside text and ignore width/height, and inline-block boxes sit in a line while accepting dimensions. Values like flex, grid, and flow-root also set up the formatting context for children.',
    analogy:
      'Block elements are paragraphs: each starts on a fresh line and takes the full width. Inline elements are words in a sentence: they flow one after another. Inline-block elements are photos placed inside a sentence: they sit inline but have their own width and height.',
    tryIt:
      'Change the `.chip` display value between `inline`, `inline-block`, and `block`, and try setting width on each. Notice when width and vertical padding actually take effect.',
    keyTerms: [
      { term: 'Block box', plain: 'A box that starts on a new line and takes up the available inline space by default.' },
      { term: 'Inline box', plain: 'A box that flows inside a line of text; width and height do not apply.' },
      { term: 'Formatting context', plain: 'The layout rules that arrange a box’s children, such as flow, flex, or grid.' },
      { term: 'display: none', plain: 'Removes the element and its subtree from layout and the accessibility tree.' },
    ],
    objectives: [
      'Predict how block, inline, and inline-block elements behave in a line of content.',
      'Explain the difference between display: none, visibility: hidden, and opacity: 0.',
      'Use flow-root or flex/grid when you need a new formatting context.',
    ],
    sections: [
      {
        title: 'Outer and inner display',
        body: 'Modern display values have two jobs: an outer display type that controls how the box sits beside siblings, and an inner display type that controls how its children are laid out. `display: flex` makes the box block-level on the outside and a flex container on the inside. `inline-flex` keeps the box inline outside while its children are flex items. `display: contents` removes the box itself and promotes its children into the parent layout.',
        code: `.badge { display: inline-block; width: 96px; padding: 6px 10px; }\n.card { display: block; width: 100%; }\n.toolbar { display: flex; gap: 8px; align-items: center; }\n.wrapper { display: flow-root; } /* contains child margins and floats */`,
      },
      {
        title: 'Hiding elements responsibly',
        body: '`display: none` removes an element from layout and from assistive technology, so screen-reader users cannot reach it. `visibility: hidden` hides it visually but keeps its space. `opacity: 0` keeps it in layout, clickable, and focusable. If you only want to hide something visually while keeping it available to screen readers, use a visually-hidden utility instead of `display: none`.',
        code: `/* Visually hidden, still announced */\n.sr-only {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  overflow: hidden;\n  clip-path: inset(50%);\n  white-space: nowrap;\n}`,
      },
    ],
    pitfalls: [
      'Trying to set width or height on a plain inline element such as a span.',
      'Using display: none on content that keyboard or screen-reader users still need.',
      'Thinking display: flex is only for rows; it also creates a block-level box and flex formatting context.',
      'Forgetting that inline-block boxes sit on a text baseline and can create extra space below due to line-height.',
    ],
    checks: [
      {
        question: 'Which display value keeps an element inline while allowing width, height, and vertical padding?',
        options: ['inline', 'block', 'inline-block', 'contents'],
        correctIndex: 2,
        explanation: 'inline-block sits in the flow of text like an inline box but accepts box dimensions like a block box.',
      },
      {
        question: 'What is the accessibility difference between display: none and opacity: 0?',
        options: [
          'They are identical for all users.',
          'display: none removes the element from the accessibility tree; opacity: 0 leaves it focusable and announced.',
          'opacity: 0 removes the element from layout and screen readers.',
          'display: none keeps the element’s space but hides it from screen readers.',
        ],
        correctIndex: 1,
        explanation: 'display: none removes the box entirely, while opacity: 0 only changes paint — the element still occupies space and can receive focus.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/display', 'display'),
      mdn('Web/CSS/CSS_display', 'CSS display'),
      spec('https://www.w3.org/TR/css-display-3/', 'CSS Display Module Level 3'),
    ],
    demo: {
      html: `<p class="line">\n  Text flows around\n  <span class="chip">inline chip</span>\n  and then\n  <span class="chip block-chip">inline-block chip</span>\n  in the same line.\n</p>`,
      css: `.line {\n  font: 18px/1.8 system-ui, sans-serif;\n}\n\n.chip {\n  display: inline;\n  padding: 6px 12px;\n  background: #fef3c7;\n  border-radius: 6px;\n}\n\n.block-chip {\n  display: inline-block;\n  width: 170px;\n  height: 44px;\n  line-height: 32px;\n  background: #ccfbf1;\n  border: 1px solid #0f766e;\n}`,
    },
  },

  '/floats': {
    bigIdea:
      'A floated element is shifted to the left or right of its containing block, and inline content wraps around it. Floats were once used for whole-page layouts, but today they are best kept for wrapping text around images and similar small effects; use Flexbox or Grid for page structure.',
    analogy:
      'Imagine a boat moored on the left side of a canal. Water and smaller boats flow around it. If the canal wall does not stretch down to contain the boat, the next scene starts under it unless you clear it.',
    tryIt:
      'Toggle the `display: flow-root` line on `.article` and watch the border wrap around the floated image. Then change the image to `float: right` and see the text wrap the other way.',
    keyTerms: [
      { term: 'float', plain: 'Moves a box to the left or right edge while inline content wraps around it.' },
      { term: 'clear', plain: 'Pushes an element below previous floats on the specified side.' },
      { term: 'Block formatting context (BFC)', plain: 'An isolated layout region that contains its floats and child margins.' },
      { term: 'Clearfix', plain: 'A legacy technique that makes a container contain its floated children.' },
    ],
    objectives: [
      'Use floats for small wrap-around effects such as article thumbnails.',
      'Contain floated children with display: flow-root instead of extra clearing divs.',
      'Choose Flexbox or Grid instead of floats for component and page layout.',
    ],
    sections: [
      {
        title: 'Wrapping text around media',
        body: 'Float an image left or right and give it a margin so text does not touch it. Non-replaced inline content such as paragraphs wraps along the float’s edge. Elements with their own block formatting context - including flex and grid items, table cells, and `display: flow-root` boxes - do not overlap the float; they sit beside it or below it.',
        code: `.thumb {\n  float: left;\n  width: 140px;\n  margin: 0 16px 8px 0;\n  border-radius: 8px;\n}\n.article {\n  display: flow-root; /* contains the float */\n}`,
      },
      {
        title: 'Containment and clearing',
        body: 'A floated child is taken out of normal flow, so a parent without its own formatting context may collapse to zero height around it. The modern fix is `display: flow-root` on the parent. The old clearfix added a `::after` pseudo-element with `clear: both`. Use `clear: left`, `clear: right`, or `clear: both` on a following element only when you need to force it below the float.',
        code: `.clearfix::after {\n  content: "";\n  display: table;\n  clear: both;\n}\n.footer {\n  clear: both;\n}`,
      },
    ],
    pitfalls: [
      'Using floats to build multi-column page layouts instead of Flexbox or Grid.',
      'Forgetting to contain floats on the parent, causing borders and backgrounds to collapse.',
      'Floating an element without margins, so adjacent text touches it.',
      'Using clearfix hacks when display: flow-root already solves containment.',
    ],
    checks: [
      {
        question: 'What is the modern, single-property way to make a container include its floated children?',
        options: ['display: flow-root', 'overflow: visible', 'float: none', 'position: relative'],
        correctIndex: 0,
        explanation: 'flow-root creates a new block formatting context, so the container expands to contain its floats without side effects.',
      },
      {
        question: 'When is float still a good fit today?',
        options: [
          'Building a three-column page shell',
          'Vertically centering a button label',
          'Letting paragraph text wrap around an article thumbnail',
          'Creating equal-height dashboard cards',
        ],
        correctIndex: 2,
        explanation: 'Floats remain useful for inline wrap-around effects; Flexbox and Grid handle page and component layout.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 5,
    docs: [
      mdn('Web/CSS/float', 'float'),
      mdn('Web/CSS/clear', 'clear'),
      spec('https://www.w3.org/TR/css2/', 'CSS 2.1 · Floats'),
    ],
    demo: {
      html: `<article class="article">\n  <div class="avatar" aria-hidden="true">CSS</div>\n  <p>Floated elements let inline content wrap around them. This paragraph flows along the side of the box and then continues underneath it once the lines are longer than the float.</p>\n  <p>Add <code>display: flow-root</code> to the article so its border wraps around the floated box.</p>\n</article>`,
      css: `.article {\n  /* try adding display: flow-root; */\n  padding: 16px;\n  border: 2px solid #0f766e;\n  border-radius: 12px;\n  max-width: 520px;\n}\n\n.avatar {\n  float: left;\n  width: 72px;\n  height: 72px;\n  margin: 0 16px 8px 0;\n  display: grid;\n  place-items: center;\n  background: #0f766e;\n  color: #ffffff;\n  font-weight: 700;\n  border-radius: 12px;\n}`,
    },
  },

  '/positioning': {
    bigIdea:
      'The position property decides whether an element stays in normal flow and what box its top, right, bottom, left, and inset offsets are measured against. Relative offsets an element without removing its space, absolute removes it and anchors it to the nearest positioned ancestor, fixed anchors it to the viewport, and sticky toggles between relative and fixed as you scroll.',
    analogy:
      'Static elements are seated in rows. Relative positioning nudges someone a few seats over while their reserved seat stays empty. Absolute positioning lifts a speaker out of the seating plan and places them relative to the stage. Sticky is a sign that scrolls with the page until it hits the top of the doorway and waits there.',
    tryIt:
      'Remove `position: relative` from `.card` and watch the absolute badge jump to the page edge. Then try `position: sticky; top: 12px` on `.sticky-note` and scroll the preview.',
    keyTerms: [
      { term: 'Containing block', plain: 'The reference box that positioned offsets and percentage sizes are calculated against.' },
      { term: 'Inset properties', plain: 'top, right, bottom, and left (or their logical equivalents) used with positioned elements.' },
      { term: 'Stacking context', plain: 'A local z-order layer created by positioned elements with z-index, transforms, opacity, and more.' },
      { term: 'Sticky positioning', plain: 'Acts relative until a scroll threshold is crossed, then sticks within its containing block.' },
    ],
    objectives: [
      'Match each position value to its flow behaviour and containing block.',
      'Anchor an absolute badge to a card using position: relative on the parent.',
      'Explain why z-index sometimes has no effect and why sticky sometimes fails.',
    ],
    sections: [
      {
        title: 'Relative and absolute positioning',
        body: '`position: relative` keeps the element’s original space and shifts its painted box by the inset values; it is commonly used with no offsets just to become the containing block for an absolute child. `position: absolute` removes the element from normal flow and positions it against the padding box of its nearest ancestor with position other than static. If no such ancestor exists, it uses the initial containing block.',
        code: `.card {\n  position: relative;\n  padding: 20px;\n  border: 1px solid #cbd5e1;\n}\n\n.badge {\n  position: absolute;\n  top: 12px;\n  right: 12px;\n}`,
      },
      {
        title: 'Fixed, sticky, and stacking contexts',
        body: '`position: fixed` anchors to the viewport unless an ancestor has a transform, perspective, filter, or contain property — then that ancestor becomes the containing block. `position: sticky` needs an inset such as `top: 0` and room to move inside its parent; an ancestor with overflow: hidden or auto can limit it. z-index only participates on positioned boxes, flex items, and grid items, and values inside one stacking context cannot jump over a sibling context.',
        code: `.sticky-bar {\n  position: sticky;\n  top: 0;\n  z-index: 10;\n  background: #ffffff;\n}\n\n.dialog-layer {\n  position: fixed;\n  inset: 0;\n  z-index: 100;\n}`,
      },
    ],
    pitfalls: [
      'Using position: absolute without position: relative (or another positioned ancestor) on the intended parent.',
      'Trying to apply z-index to a static-positioned element and expecting it to reorder.',
      'Setting overflow: hidden on a sticky element’s ancestor, which can stop it from sticking.',
      'Using absolute positioning for normal page columns, causing overlap on small screens.',
    ],
    checks: [
      {
        question: 'An absolutely positioned badge should sit in the top-right corner of its card. What should the card have?',
        options: ['position: static', 'position: relative', 'float: left', 'display: inline'],
        correctIndex: 1,
        explanation: 'position: relative on the card makes it the containing block for the absolute badge.',
      },
      {
        question: 'Which statement about position: sticky is true?',
        options: [
          'It always stays fixed to the viewport regardless of its parent.',
          'It needs an inset like top: 0 and stays within its parent’s bounds.',
          'It removes the element from normal flow.',
          'It cannot use z-index.',
        ],
        correctIndex: 1,
        explanation: 'Sticky elements stay in flow, stick once the inset threshold is reached, and stop at the edge of their containing block.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 6,
    docs: [
      mdn('Web/CSS/position', 'position'),
      mdn('Web/CSS/CSS_positioned_layout/Understanding_z-index/Stacking_context', 'Stacking context'),
      spec('https://www.w3.org/TR/css-position-3/', 'CSS Positioned Layout Level 3'),
    ],
    demo: {
      html: `<div class="card">\n  <span class="badge">New</span>\n  <h2>Positioning demo</h2>\n  <p>The badge is absolutely positioned inside the card.</p>\n</div>\n<p class="sticky-note">Sticky note (scroll this preview)</p>\n<div class="filler"></div>`,
      css: `.card {\n  position: relative;\n  padding: 20px;\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n  margin-bottom: 16px;\n}\n\n.badge {\n  position: absolute;\n  top: 12px;\n  right: 12px;\n  background: #0f766e;\n  color: #ffffff;\n  padding: 4px 8px;\n  border-radius: 999px;\n  font-size: 12px;\n}\n\n.sticky-note {\n  position: sticky;\n  top: 8px;\n  padding: 10px 14px;\n  background: #fef3c7;\n  border: 1px solid #b45309;\n  border-radius: 8px;\n}\n\n.filler { height: 420px; }`,
    },
  },

  '/flexbox': {
    bigIdea:
      'Flexbox lays out a group of items in one dimension — a row or a column — and lets them grow or shrink to share space. The main axis follows flex-direction, justify-content aligns items along it, align-items aligns them across it, and gap controls the space between them.',
    analogy:
      'Picture passengers on a bench that can be turned sideways. With the bench horizontal, justify-content spreads people left to right and align-items moves them up and down. Turn the bench vertical and those same two controls swap directions.',
    tryIt:
      'Change flex-direction from row to column, then experiment with justify-content and align-items. Notice how the main and cross axes rotate together.',
    keyTerms: [
      { term: 'Main axis', plain: 'The direction items flow in, set by flex-direction (row by default).' },
      { term: 'Cross axis', plain: 'The axis perpendicular to the main axis, controlled by align-items and align-content.' },
      { term: 'flex shorthand', plain: 'Sets flex-grow, flex-shrink, and flex-basis together, e.g. flex: 1 1 180px.' },
      { term: 'flex-wrap', plain: 'Allows items to move onto additional lines when they do not fit.' },
    ],
    objectives: [
      'Identify the main and cross axes for every flex-direction value.',
      'Center, distribute, and align items with justify-content, align-items, and gap.',
      'Use flex: grow shrink basis and flex-wrap to build responsive toolbars and card rows.',
    ],
    sections: [
      {
        title: 'Axes and alignment',
        body: 'The flex container is the parent with `display: flex`. All direct children become flex items. In a row, the main axis is horizontal: justify-content moves items left, right, or spreads them; align-items moves them vertically. In a column, those roles swap. `align-content` only matters when `flex-wrap: wrap` creates multiple lines.',
        code: `.toolbar {\n  display: flex;\n  flex-direction: row;\n  justify-content: space-between;\n  align-items: center;\n  gap: 12px;\n}\n\n.hero {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  align-items: center;\n  min-height: 240px;\n}`,
      },
      {
        title: 'Growing, shrinking, and wrapping',
        body: '`flex-grow` decides how extra space is shared, `flex-shrink` decides how items give up space when they do not fit, and `flex-basis` sets the starting size before sharing. `flex: 1` is shorthand for `1 1 0%`, while `flex: 1 1 180px` starts each item at 180px and lets it grow. Add `flex-wrap: wrap` with a gap to create a responsive row without media queries.',
        code: `.cards {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 16px;\n}\n\n.cards > .card {\n  flex: 1 1 180px;\n  min-width: 0;\n}`,
      },
    ],
    pitfalls: [
      'Confusing justify-content and align-items after changing flex-direction.',
      'Setting width on flex items instead of flex-basis, which is ignored or fights the flex algorithm.',
      'Forgetting min-width: 0 on flex items that contain long text, so they refuse to shrink below their content width.',
      'Using Flexbox for a strict two-dimensional grid that needs aligned rows and columns.',
    ],
    checks: [
      {
        question: 'In a flex container with `flex-direction: column`, which property centers items vertically along the main axis?',
        options: ['align-items: center', 'justify-content: center', 'text-align: center', 'vertical-align: middle'],
        correctIndex: 1,
        explanation: 'With a column direction, the main axis is vertical, so justify-content aligns along that vertical main axis.',
      },
      {
        question: 'What does `flex: 1 1 180px` mean?',
        options: [
          'Grow 180, shrink 1, basis 1',
          'Grow 1, shrink 1, starting basis 180px',
          'Always exactly 180px wide',
          'One row, one column, 180px tall',
        ],
        correctIndex: 1,
        explanation: 'The flex shorthand order is grow, shrink, basis: allow growth equally, allow shrinking, and start from 180px.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 6,
    docs: [
      mdn('Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox', 'Basic concepts of Flexbox'),
      mdn('Web/CSS/flex', 'flex'),
      spec('https://www.w3.org/TR/css-flexbox-1/', 'CSS Flexible Box Layout Module Level 1'),
    ],
    demo: {
      html: `<div class="toolbar">\n  <div class="item">Item 1</div>\n  <div class="item">Item 2</div>\n  <div class="item">Item 3</div>\n</div>`,
      css: `.toolbar {\n  display: flex;\n  flex-direction: row;\n  justify-content: center;\n  align-items: center;\n  gap: 12px;\n  min-height: 200px;\n  padding: 16px;\n  background: #f8fafc;\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n}\n\n.item {\n  flex: 1 1 120px;\n  padding: 18px;\n  text-align: center;\n  background: #0f766e;\n  color: #ffffff;\n  border-radius: 10px;\n  font-weight: 700;\n}`,
    },
  },

  '/grid': {
    bigIdea:
      'CSS Grid defines rows and columns on a container, then places child items into the resulting cells. It is the right tool for two-dimensional layouts, and the fr unit, repeat(), minmax(), and auto-fit let grids resize smoothly without media queries.',
    analogy:
      'A grid is like a shelving unit built before you place books on it. You decide the shelf layout first, then each book can sit in an assigned cubby or stretch across several.',
    tryIt:
      'Edit the grid-template-columns line: try `repeat(2, 1fr)`, then `repeat(auto-fit, minmax(150px, 1fr))`. Resize the preview to see how auto-fit adds and removes columns.',
    keyTerms: [
      { term: 'Grid container', plain: 'The element with display: grid whose direct children become grid items.' },
      { term: 'Track', plain: 'A row or column sized by grid-template-columns or grid-template-rows.' },
      { term: 'fr unit', plain: 'A flexible fraction of the free space left after fixed tracks and gaps.' },
      { term: 'Implicit grid', plain: 'Extra tracks created automatically when items are placed outside explicit rows or columns.' },
    ],
    objectives: [
      'Create explicit columns and rows with repeat(), minmax(), and fr.',
      'Place items using line numbers or grid-template-areas.',
      'Choose between auto-fit, auto-fill, and a simple fixed-column grid.',
    ],
    sections: [
      {
        title: 'Tracks, placement, and areas',
        body: 'Define columns and rows on the container, then place items with `grid-column` and `grid-row`, or name regions with `grid-template-areas`. Gaps belong to `gap`, not margins, so tracks stay evenly spaced. The `fr` unit distributes free space after fixed sizes and gaps are subtracted.',
        code: `.layout {\n  display: grid;\n  grid-template-columns: 220px minmax(0, 1fr);\n  grid-template-areas: "sidebar main";\n  gap: 24px;\n}\n.sidebar { grid-area: sidebar; }\n.main { grid-area: main; }`,
      },
      {
        title: 'Responsive grid formulas',
        body: '`repeat(auto-fit, minmax(180px, 1fr))` creates as many columns as fit, each at least 180px, then stretches them to fill the row. `auto-fill` keeps empty tracks while `auto-fit` collapses them, which changes how stretched items behave when there are few items. Use `minmax(0, 1fr)` rather than bare `1fr` when items contain long unbroken text that could force a column wider than its share.',
        code: `.card-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));\n  gap: 16px;\n}`,
      },
    ],
    pitfalls: [
      'Using Grid for a simple one-dimensional row of buttons or nav links where Flexbox is simpler.',
      'Expecting bare 1fr to prevent overflow when an item has a long unbreakable word; use minmax(0, 1fr).',
      'Forgetting that auto-fill keeps empty tracks while auto-fit collapses them.',
      'Mixing grid-gap (old) with gap inconsistently; gap works for both Grid and Flexbox.',
    ],
    checks: [
      {
        question: 'What does `grid-template-columns: repeat(auto-fit, minmax(150px, 1fr))` do?',
        options: [
          'Creates exactly 150 columns of equal width',
          'Fits as many columns as possible at 150px minimum, then stretches them to fill the row',
          'Stacks every item in one column',
          'Creates a flexbox row instead of a grid',
        ],
        correctIndex: 1,
        explanation: 'auto-fit repeats as many 150px-minimum columns as fit, and 1fr lets them share remaining space.',
      },
      {
        question: 'Which property places a child into a named region defined by grid-template-areas?',
        options: ['grid-area: sidebar', 'grid-gap: sidebar', 'place-content: sidebar', 'flex-basis: sidebar'],
        correctIndex: 0,
        explanation: 'grid-area matches the name used inside grid-template-areas to position the item.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 7,
    docs: [
      mdn('Web/CSS/CSS_grid_layout/Basic_concepts_of_grid_layout', 'Basic concepts of Grid layout'),
      mdn('Web/CSS/grid-template-columns', 'grid-template-columns'),
      spec('https://www.w3.org/TR/css-grid-2/', 'CSS Grid Layout Module Level 2'),
    ],
    demo: {
      html: `<div class="card-grid">\n  <div class="card">One</div>\n  <div class="card">Two</div>\n  <div class="card">Three</div>\n  <div class="card">Four</div>\n  <div class="card">Five</div>\n</div>`,
      css: `.card-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));\n  gap: 12px;\n}\n\n.card {\n  padding: 20px 12px;\n  text-align: center;\n  background: #ccfbf1;\n  border: 1px solid #0f766e;\n  border-radius: 10px;\n  font-weight: 700;\n  color: #134e4a;\n}`,
    },
  },

  '/subgrid': {
    bigIdea:
      'Subgrid lets a nested grid borrow tracks from its parent grid instead of defining its own. That means headings, paragraphs, and buttons in separate cards can line up row by row even when the cards have different amounts of content.',
    analogy:
      'Several classrooms in one school each arrange desks in rows. With subgrid, every classroom follows the main building’s row lines, so desks at the same position line up across all classrooms.',
    tryIt:
      'Change the nested `.card` from `grid-template-rows: subgrid` to `grid-template-rows: auto auto auto` and compare how the button rows line up across the cards.',
    keyTerms: [
      { term: 'Subgrid', plain: 'A grid item that is also a grid container inheriting tracks from its parent.' },
      { term: 'Parent grid', plain: 'The outer grid whose rows or columns are borrowed.' },
      { term: 'Spanning', plain: 'A subgrid item must span the number of parent tracks it wants to use.' },
    ],
    objectives: [
      'Make a nested grid inherit its parent’s rows or columns with subgrid.',
      'Span the nested item across the parent tracks it needs.',
      'Use feature queries to provide a fallback for browsers without subgrid support.',
    ],
    sections: [
      {
        title: 'Aligning content across cards',
        body: 'Place the cards in a parent grid with explicit rows. Each card is itself a grid item spanning those rows, and inside it `grid-template-rows: subgrid` makes its children participate in the same row lines. The three children - heading, paragraph, and action - then occupy row 1, row 2, and row 3 consistently across every card, even if one paragraph is taller.',
        code: `.cards {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}\n\n.card {\n  display: grid;\n  grid-row: span 3;\n  grid-template-rows: subgrid;\n  gap: 8px;\n}`,
      },
      {
        title: 'Rows, columns, and fallbacks',
        body: 'You can inherit columns instead of rows (`grid-template-columns: subgrid`) when a nested item needs to line up with a parent column track. The subgrid’s gaps default to the parent’s gaps but can be changed. Subgrid is well supported in modern browsers, yet progressive enhancement is easy: declare a normal grid template first and override it inside `@supports (grid-template-rows: subgrid)`.',
        code: `.card {\n  display: grid;\n  grid-template-rows: auto auto auto;\n}\n\n@supports (grid-template-rows: subgrid) {\n  .card {\n    grid-row: span 3;\n    grid-template-rows: subgrid;\n  }\n}`,
      },
    ],
    pitfalls: [
      'Forgetting to make the nested item span the parent tracks it wants to inherit.',
      'Applying subgrid to an element whose parent is not a grid.',
      'Assuming child cards need equal content height; the point of subgrid is aligning across rows regardless of content.',
    ],
    checks: [
      {
        question: 'What two things does a card need so its inner heading, paragraph, and button align across sibling cards?',
        options: [
          'float: left and clear: both',
          'A parent grid with three rows, plus grid-row: span 3 and grid-template-rows: subgrid on each card',
          'position: absolute on each button',
          'display: flex on every card and equal height paragraphs',
        ],
        correctIndex: 1,
        explanation: 'The parent grid defines the shared rows, and each card spans those rows and inherits them with subgrid.',
      },
      {
        question: 'Which feature query can wrap subgrid rules to keep a fallback layout for older browsers?',
        options: [
          '@supports (grid-template-rows: subgrid)',
          '@media (subgrid: true)',
          '@layer subgrid',
          '@container (grid: subgrid)',
        ],
        correctIndex: 0,
        explanation: '@supports tests whether the browser understands the subgrid value before applying those rules.',
      },
    ],
    difficulty: 'Advanced',
    minutes: 6,
    docs: [
      mdn('Web/CSS/CSS_grid_layout/Subgrid', 'Subgrid'),
      mdn('Web/CSS/grid-template-rows', 'grid-template-rows'),
      spec('https://www.w3.org/TR/css-grid-2/#subgrids', 'CSS Grid Level 2 · Subgrids'),
    ],
    demo: {
      html: `<div class="cards">\n  <article class="card">\n    <h3>Starter</h3>\n    <p>Everything you need to begin, with a short description.</p>\n    <button type="button">Choose</button>\n  </article>\n  <article class="card">\n    <h3>Team</h3>\n    <p>Shared billing, more seats, and a longer description that wraps onto extra lines to show why alignment matters.</p>\n    <button type="button">Choose</button>\n  </article>\n</div>`,
      css: `.cards {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 12px 16px;\n}\n\n.card {\n  display: grid;\n  grid-row: span 3;\n  grid-template-rows: subgrid;\n  padding: 16px;\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n  background: #f8fafc;\n}\n\nbutton {\n  justify-self: start;\n  padding: 8px 12px;\n  border: 0;\n  border-radius: 8px;\n  background: #0f766e;\n  color: #ffffff;\n  font: inherit;\n}`,
    },
  },

  '/multicolumn': {
    bigIdea:
      'Multi-column layout flows content into several newspaper-style columns inside one container. You control the number or minimum width of columns, the gap and rule between them, and whether special blocks such as headings or callouts can span across columns.',
    analogy:
      'A newspaper editor sets a fixed page width and lets the article text pour down column one, then column two, then column three, like water filling connected containers.',
    tryIt:
      'Change `column-count: 2` to `3`, then resize the preview. Add `break-inside: avoid` to `.callout` so the highlighted box stays in one column.',
    keyTerms: [
      { term: 'column-count', plain: 'The maximum number of columns to flow content into.' },
      { term: 'column-width', plain: 'The ideal minimum width for columns; the browser fits as many as possible.' },
      { term: 'column-gap', plain: 'Space between adjacent columns; column-rule draws a line in that gap.' },
      { term: 'break-inside', plain: 'Hints whether a block may split across columns.' },
    ],
    objectives: [
      'Create flowing multi-column text with column-count or column-width.',
      'Use column-span to let a heading or callout cross all columns.',
      'Keep cards and figures intact with break-inside: avoid.',
    ],
    sections: [
      {
        title: 'Columns, gaps, and rules',
        body: 'Set `column-count` when you want a fixed number of columns, or `column-width` when you prefer columns at least a certain width and let the browser choose the count. Both shrink to one column when space runs out. `column-gap` sets the gutter and `column-rule` adds a divider line without taking extra space.',
        code: `.article {\n  column-count: 2;\n  column-gap: 32px;\n  column-rule: 1px solid #cbd5e1;\n}`,
      },
      {
        title: 'Spanning and avoiding breaks',
        body: 'Content flows top-to-bottom in column one, then column two, so source order is the reading order. Use `column-span: all` on a heading or feature card to make it stretch across every column. Use `break-inside: avoid` on small blocks such as figures, quotes, or code samples so they do not split awkwardly. Do not rely on columns for interactive UI panels whose reading order must be obvious.',
        code: `.article h2 {\n  column-span: all;\n}\n\n.callout {\n  break-inside: avoid;\n  padding: 12px;\n  border: 1px solid #0f766e;\n  border-radius: 8px;\n}`,
      },
    ],
    pitfalls: [
      'Fixing a container height with overflow hidden and accidentally hiding text that overflowed into more columns.',
      'Using columns to build UI dashboards where reading order and interaction become confusing.',
      'Forgetting that content flows down one column and then the next, rather than row by row.',
    ],
    checks: [
      {
        question: 'Which property lets a heading stretch across all columns in a multi-column layout?',
        options: ['column-rule: all', 'column-span: all', 'grid-column: 1 / -1', 'span: all'],
        correctIndex: 1,
        explanation: 'column-span: all makes an element span every column in the multi-column container.',
      },
      {
        question: 'Why should you usually prefer column-width over column-count for responsive article text?',
        options: [
          'column-width automatically reduces the column count when the container narrows.',
          'column-count is deprecated in CSS.',
          'column-width disables column gaps.',
          'column-width forces horizontal scrolling.',
        ],
        correctIndex: 0,
        explanation: 'column-width expresses a minimum desired width, so the browser drops to fewer columns when the container cannot fit them.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 5,
    docs: [
      mdn('Web/CSS/CSS_multicol_layout/Basic_concepts', 'Basic concepts of multi-column layout'),
      mdn('Web/CSS/column-span', 'column-span'),
      spec('https://www.w3.org/TR/css-multicol-1/', 'CSS Multi-column Layout Module Level 1'),
    ],
    demo: {
      html: `<article class="article">\n  <h2>Flowing text like a newspaper</h2>\n  <p>Multi-column layout pours content into vertical columns automatically. Text fills the first column, then continues at the top of the next one, keeping the source order intact for screen readers.</p>\n  <div class="callout">Callout blocks can use break-inside: avoid so they stay together.</div>\n  <p>Resize the preview to see the browser reduce the column count when there is not enough room for two readable columns side by side.</p>\n</article>`,
      css: `.article {\n  column-count: 2;\n  column-gap: 24px;\n  column-rule: 1px solid #cbd5e1;\n  max-width: 560px;\n}\n\n.article h2 {\n  column-span: all;\n  margin-top: 0;\n}\n\n.callout {\n  break-inside: avoid;\n  padding: 10px;\n  border: 1px solid #0f766e;\n  border-radius: 8px;\n  background: #f0fdfa;\n}`,
    },
  },
};

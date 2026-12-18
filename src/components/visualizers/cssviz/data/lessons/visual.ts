import { mdn, spec, type CssLesson } from './types';

export const VISUAL_LESSONS: Record<string, CssLesson> = {
  '/colors': {
    bigIdea:
      'CSS can express color in many spaces: hex, rgb(), hsl(), and modern spaces such as oklch(). OKLCH describes lightness, chroma, and hue in a way that matches how people perceive color, making it easier to build palettes with even contrast and vivid, predictable shades.',
    analogy:
      'Mixing paint with HSL is like adjusting hue, saturation, and lightness on a simple dial. OKLCH is a calibrated instrument: the same lightness value looks similarly bright whether the hue is blue, red, or yellow.',
    tryIt:
      'Change the `--brand` value between `oklch(0.55 0.16 230)` and `hsl(210 80% 35%)`. Then adjust only the lightness value from 0.45 to 0.8 and compare how each swatch reads on white.',
    keyTerms: [
      { term: 'Color space', plain: 'A model for describing color, such as sRGB, HSL, or OKLCH.' },
      { term: 'OKLCH', plain: 'A perceptual color space with lightness (L), chroma (C), and hue (H).' },
      { term: 'Alpha channel', plain: 'The transparency component, written with a slash like rgb(0 0 0 / 50%) or an 8-digit hex.' },
      { term: 'Contrast ratio', plain: 'The measured luminance difference between text and background, used by WCAG.' },
      { term: 'currentColor', plain: 'A keyword that resolves to the element’s current color value.' },
    ],
    objectives: [
      'Write colors using hex, rgb(), hsl(), and oklch() syntax.',
      'Use OKLCH lightness to build consistent tints and shades for a palette.',
      'Check text contrast and avoid communicating meaning through color alone.',
    ],
    sections: [
      {
        title: 'Ways to write color',
        body: 'Hex codes and rgb() are common and well supported. hsl() is intuitive for adjusting hue and saturation, while `oklch()` is better for perceptual palettes because lightness is designed to match visual brightness across hues. All modern spaces accept an optional alpha with a slash, such as `oklch(0.55 0.16 230 / 60%)`.',
        code: `:root {\n  --ink: #0f172a;\n  --brand-hsl: hsl(174 77% 26%);\n  --brand-oklch: oklch(0.52 0.11 185);\n  --brand-soft: oklch(0.95 0.03 185);\n  --overlay: oklch(0.2 0.02 250 / 55%);\n}`,
      },
      {
        title: 'Perceptual palettes and contrast',
        body: 'In OKLCH, keep lightness consistent across hues and vary chroma slightly to fit each hue’s gamut. For text, aim for at least 4.5:1 contrast for normal text and 3:1 for large text (18.66px bold or 24px regular). Tinted backgrounds need to be checked too — a color that passes on white may fail on a pale green card. Use `currentColor` for icons and borders that should follow text color.',
        code: `.button {\n  background: #0f766e;\n  color: #ffffff; /* contrast 5.47:1 */\n  border: 2px solid currentColor;\n}\n\n.note {\n  color: #7c2d12; /* dark amber on light amber surface */\n  background: #fffbeb;\n}`,
      },
    ],
    pitfalls: [
      'Using color alone to indicate errors or required fields; add text, an icon, or a border change too.',
      'Choosing a shade in HSL by eye and assuming two colors with the same lightness look equally bright.',
      'Forgetting translucent colors blend with what is behind them, changing the final contrast.',
      'Writing oklch() lightness as 55 instead of 55% or 0.55; L runs from 0 to 1 (or 0% to 100%).',
    ],
    checks: [
      {
        question: 'What are the three components of oklch(L C H)?',
        options: ['Lightness, chroma, hue', 'Luminance, contrast, hex', 'Lightness, color, highlight', 'Hue, saturation, brightness'],
        correctIndex: 0,
        explanation: 'OKLCH stands for lightness, chroma, and hue, with optional alpha after a slash.',
      },
      {
        question: 'Why should you test a text color against the actual tinted card background instead of only white?',
        options: [
          'Tinted backgrounds change every color to gray.',
          'Contrast depends on both text and background luminance, so a smaller difference can fall below WCAG thresholds.',
          'Browsers ignore text color on tinted backgrounds.',
          'Only black text can pass contrast checks.',
        ],
        correctIndex: 1,
        explanation: 'Contrast ratio is calculated from both colors, so a tinted or dark surface can reduce the ratio below the threshold even if the text passed on white.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/color_value', 'CSS color values'),
      mdn('Web/CSS/color_value/oklch', 'oklch()'),
      spec('https://www.w3.org/TR/css-color-4/', 'CSS Color Module Level 4'),
    ],
    demo: {
      html: `<div class="swatches">\n  <div class="swatch brand">Brand</div>\n  <div class="swatch soft">Soft surface</div>\n  <div class="swatch dark">Dark ink</div>\n</div>`,
      css: `:root {\n  --brand: oklch(0.52 0.11 185);\n  --soft: oklch(0.95 0.03 185);\n  --ink: oklch(0.25 0.03 250);\n}\n\n.swatches { display: grid; gap: 10px; }\n\n.swatch {\n  padding: 16px;\n  border-radius: 10px;\n  font-weight: 700;\n}\n\n.brand { background: var(--brand); color: #ffffff; }\n.soft { background: var(--soft); color: var(--ink); }\n.dark { background: var(--ink); color: #ffffff; }`,
    },
  },

  '/backgrounds': {
    bigIdea:
      'The background properties paint color, images, and gradients behind an element’s content. Multiple background layers can be stacked, each positioned and sized independently, and gradients are simply images generated by CSS.',
    analogy:
      'Think of wallpaper layers on a wall: each layer can be a solid color, a pattern, or a painted gradient, and the layers closer to the viewer cover the ones behind them.',
    tryIt:
      'Change `background-size` from `cover` to `contain`, then move the gradient angle from 135deg to 45deg. Add a second layer before the gradient to see how the first listed layer paints on top.',
    keyTerms: [
      { term: 'background-color', plain: 'A solid color painted behind all background images.' },
      { term: 'Gradient', plain: 'A CSS-generated image that transitions between color stops along a line, circle, or cone.' },
      { term: 'background-size', plain: 'Sets how large each background image is drawn: auto, cover, contain, or lengths.' },
      { term: 'background-clip', plain: 'Controls how far the background extends: border-box, padding-box, content-box, or text.' },
    ],
    objectives: [
      'Style backgrounds with color, images, and gradients using longhand or shorthand properties.',
      'Layer multiple backgrounds and control their position and size.',
      'Keep text readable over images using solid scrims and contrast checks.',
    ],
    sections: [
      {
        title: 'Layering backgrounds and gradients',
        body: 'List background images from top layer to bottom layer, separated by commas. Only the final layer can include a background color. Gradients use color stops such as `linear-gradient(135deg, #0f766e, #134e4a)` and follow the same repeat, position, and size rules as images. When using the `background` shorthand, remember that it resets any subproperty you leave out.',
        code: `.hero {\n  background-color: #0f172a;\n  background-image:\n    linear-gradient(180deg, rgb(15 23 42 / 80%), rgb(15 23 42 / 95%)),\n    url("/images/hero.jpg");\n  background-position: center;\n  background-size: cover;\n  color: #ffffff;\n}`,
      },
      {
        title: 'Sizing, position, and readability',
        body: '`cover` fills the element and crops excess image; `contain` shows the whole image and may leave space. `background-position: center` keeps the focal point centered. Text placed over photography needs a reliable contrast layer — a solid or gradient scrim — rather than hoping the photo will be dark enough. For text effects, `background-clip: text` needs a transparent text color and a solid fallback color for browsers or forced-colors modes that ignore it.',
        code: `.pattern {\n  background-color: #f8fafc;\n  background-image: radial-gradient(#0f766e 1px, transparent 1px);\n  background-size: 16px 16px;\n}\n\n.title-accent {\n  color: #0f766e; /* fallback */\n  background: linear-gradient(90deg, #0f766e, #b45309);\n  background-clip: text;\n  -webkit-text-fill-color: transparent;\n}`,
      },
    ],
    pitfalls: [
      'Using `background: red` and wiping out background-size, position, or images you set earlier; use background-color when only changing color.',
      'Setting background: linear-gradient(...) on one line and expecting to add url() on another line without overwriting it.',
      'Placing white text on a bright photo without a scrim and failing contrast checks.',
      'Using background-attachment: fixed for parallax; it is janky on mobile and can hurt performance.',
    ],
    checks: [
      {
        question: 'In a comma-separated list of background layers, which layer is painted on top?',
        options: ['The last layer listed', 'The first layer listed', 'The largest layer', 'Whichever has a background-color'],
        correctIndex: 1,
        explanation: 'Background layers stack with the first listed image closest to the viewer, and the last layer sits at the bottom with the color.',
      },
      {
        question: 'Which pair keeps text readable over a busy background photo?',
        options: [
          'A larger font-size and letter-spacing',
          'A solid or gradient scrim layer between the photo and the text, with validated contrast',
          'background-repeat: no-repeat',
          'Setting background-size: contain',
        ],
        correctIndex: 1,
        explanation: 'A dark or light scrim gives text a predictable contrast surface regardless of the photo underneath.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 5,
    docs: [
      mdn('Web/CSS/CSS_backgrounds_and_borders/Using_CSS_multiple_backgrounds', 'Using multiple backgrounds'),
      mdn('Web/CSS/gradient/linear-gradient', 'linear-gradient()'),
      spec('https://www.w3.org/TR/css-backgrounds-3/', 'CSS Backgrounds and Borders Level 3'),
    ],
    demo: {
      html: `<div class="banner">\n  <h2>Readable over any background</h2>\n  <p>A dark scrim keeps text contrast predictable.</p>\n</div>`,
      css: `.banner {\n  padding: 28px 20px;\n  border-radius: 14px;\n  color: #ffffff;\n  background-color: #134e4a;\n  background-image:\n    linear-gradient(135deg, rgb(15 23 42 / 78%), rgb(19 78 74 / 82%)),\n    linear-gradient(45deg, #0f766e, #b45309);\n  background-size: cover;\n  background-position: center;\n}\n\n.banner h2 { margin: 0 0 8px; }\n.banner p { margin: 0; }`,
    },
  },

  '/borders': {
    bigIdea:
      'Borders draw a line around a box and affect its size in content-box layout, while outlines draw outside the box without taking up space. Rounded corners come from border-radius, and logical properties let borders adapt to writing direction.',
    analogy:
      'A border is the picture frame around a painting — it is part of the object and changes how much wall space it takes. An outline is a chalk line drawn around the frame on the wall: visible, but it does not push other objects away.',
    tryIt:
      'Change `.card` from `border: 3px solid` to `dashed`, then adjust `border-radius` from 14px to 50% to see how corners round. Toggle the `outline` line and notice the layout does not move.',
    keyTerms: [
      { term: 'Border shorthand', plain: 'Sets border-width, border-style, and border-color in one declaration.' },
      { term: 'border-radius', plain: 'Rounds corners; accepts one to four radii or a slash for elliptical corners.' },
      { term: 'Outline', plain: 'A line drawn outside the border that does not affect layout and can follow border-radius.' },
      { term: 'Logical property', plain: 'A direction-aware property such as border-inline-start that adapts to writing mode.' },
    ],
    objectives: [
      'Style borders with width, style, colour, and corner radii.',
      'Use outlines for focus indicators and non-layout-affecting highlights.',
      'Apply logical border properties for left-to-right and right-to-left layouts.',
    ],
    sections: [
      {
        title: 'Borders and rounded corners',
        body: 'A visible border needs a style such as solid, dashed, or dotted; width and color alone draw nothing. `border-radius` accepts lengths or percentages and can take one to four values for individual corners. The shorthand `border: 2px solid #0f766e` resets all three longhands, so set a different side afterwards if you want an accent edge.',
        code: `.card {\n  border: 2px solid #0f766e;\n  border-radius: 14px;\n  border-inline-start-width: 6px;\n  padding: 16px;\n}\n\n.pill {\n  border-radius: 999px; /* capsule shape */\n}`,
      },
      {
        title: 'Outlines and logical properties',
        body: 'Outlines do not change the box model, so they are perfect for `:focus-visible` indicators. `outline-offset` adds space between the border and the outline, and outlines follow border-radius in modern browsers. Logical properties such as `border-inline-start` and `border-block-end` map to the physical side based on writing direction, making components easier to localise.',
        code: `:focus-visible {\n  outline: 3px solid #b45309;\n  outline-offset: 3px;\n}\n\n.callout {\n  border-inline-start: 4px solid #b45309;\n  padding-inline-start: 12px;\n}`,
      },
    ],
    pitfalls: [
      'Setting border-width or border-color without a border-style; browsers draw no border when style is none.',
      'Removing outlines on focusable elements without providing a visible alternative.',
      'Forgetting that borders add to the rendered width under content-box sizing; use border-box or account for them.',
      'Using border-radius: 50% on a non-square box and expecting a circle; it produces an ellipse.',
    ],
    checks: [
      {
        question: 'Which property lets you add a focus ring that does not change the element’s layout size?',
        options: ['border', 'outline', 'padding', 'margin'],
        correctIndex: 1,
        explanation: 'Outlines are painted outside the border and do not participate in layout, so adding one never shifts surrounding content.',
      },
      {
        question: 'Why might `border: 4px;` show no visible border?',
        options: [
          'Border width must be in rem.',
          'The border-style defaults to none, so no line is drawn.',
          'Borders only work on images.',
          'You must also set outline-style.',
        ],
        correctIndex: 1,
        explanation: 'A border needs a visible style such as solid or dashed; setting only width leaves border-style at none.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 4,
    docs: [
      mdn('Web/CSS/border', 'border'),
      mdn('Web/CSS/border-radius', 'border-radius'),
      mdn('Web/CSS/outline', 'outline'),
    ],
    demo: {
      html: `<div class="card">\n  <h2>Framed card</h2>\n  <p>Borders take up space; outlines do not.</p>\n</div>`,
      css: `.card {\n  padding: 16px;\n  border: 3px solid #0f766e;\n  border-inline-start-width: 8px;\n  border-radius: 14px;\n  outline: 2px dashed #b45309;\n  outline-offset: 4px;\n  max-width: 320px;\n}\n\n.card h2 { margin: 0 0 6px; }\n.card p { margin: 0; }`,
    },
  },

  '/shadows': {
    bigIdea:
      'box-shadow draws one or more shadows around an element’s border box without changing layout. You control the horizontal and vertical offset, blur, spread, color, and whether the shadow sits inside the box with inset. text-shadow applies the same idea to glyphs, and filter: drop-shadow follows the rendered alpha shape.',
    analogy:
      'box-shadow is like holding a lamp near a rectangular card: the shadow can be tight or soft, close or far, and you can add several lamps for layered depth. drop-shadow is a stencil of the actual shape, not just its bounding rectangle.',
    tryIt:
      'Change the shadow’s blur from 18px to 0px, then increase spread to 8px. Add an `inset` highlight line before the outer shadow to build a subtle raised edge.',
    keyTerms: [
      { term: 'Offset', plain: 'The horizontal and vertical distance of the shadow from the element.' },
      { term: 'Blur radius', plain: 'How soft the shadow edge is; larger values spread it further.' },
      { term: 'Spread radius', plain: 'Grows or shrinks the shadow shape before blurring.' },
      { term: 'inset', plain: 'Draws the shadow inside the element’s border box instead of outside.' },
      { term: 'drop-shadow()', plain: 'A filter that adds a shadow matching the alpha shape of the element or image.' },
    ],
    objectives: [
      'Read and write the box-shadow offset, blur, spread, and color parts.',
      'Layer multiple shadows for elevation while keeping performance in mind.',
      'Use focus indicators and borders rather than shadow alone to signal state.',
    ],
    sections: [
      {
        title: 'Anatomy of a shadow',
        body: 'The order is `offset-x offset-y blur-radius spread-radius color`, with an optional `inset` keyword first. Layering several comma-separated shadows lets you combine a tight definition shadow with a softer ambient one. Large blur radii on many elements can increase paint cost, so keep elevation tokens limited and reuse them.',
        code: `.card {\n  border-radius: 14px;\n  box-shadow:\n    0 1px 2px rgb(15 23 42 / 12%),\n    0 10px 24px rgb(15 23 42 / 12%);\n}\n\n.card--inset {\n  box-shadow: inset 0 1px 0 rgb(255 255 255 / 60%);\n}`,
      },
      {
        title: 'Box-shadow, text-shadow, and accessibility',
        body: '`box-shadow` follows the border box (including border-radius), while `filter: drop-shadow()` follows transparent shapes such as PNG or SVG cut-outs. `text-shadow` affects glyphs only and should not be used to fake bold text or carry critical meaning. Never rely on a glow or shadow alone to communicate focus or error states; pair it with an outline, border, or text message.',
        code: `.logo-mark {\n  filter: drop-shadow(0 6px 10px rgb(15 23 42 / 25%));\n}\n\n.button:focus-visible {\n  outline: 3px solid #b45309;\n  outline-offset: 2px;\n}`,
      },
    ],
    pitfalls: [
      'Using a giant blurred shadow or glow on dozens of elements and causing repaint-heavy scrolling.',
      'Communicating focus, selection, or errors with only a shadow change.',
      'Expecting box-shadow to follow a transparent PNG shape; use filter: drop-shadow() for that.',
      'Forgetting that spread radius expands the shadow shape and can make a subtle shadow look heavy.',
    ],
    checks: [
      {
        question: 'In `box-shadow: 0 8px 20px 2px rgb(0 0 0 / 20%)`, what does the `2px` value control?',
        options: ['Horizontal offset', 'Vertical offset', 'Blur radius', 'Spread radius'],
        correctIndex: 3,
        explanation: 'The four lengths are offset-x, offset-y, blur-radius, then spread-radius; 2px is the spread.',
      },
      {
        question: 'You need a shadow that follows the outline of a transparent SVG logo rather than its rectangular box. Which tool fits best?',
        options: ['box-shadow', 'filter: drop-shadow()', 'text-shadow', 'outline-offset'],
        correctIndex: 1,
        explanation: 'drop-shadow() uses the rendered alpha channel, so it follows the visible shape instead of the border box.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 4,
    docs: [
      mdn('Web/CSS/box-shadow', 'box-shadow'),
      mdn('Web/CSS/filter-function/drop-shadow', 'drop-shadow()'),
      spec('https://www.w3.org/TR/css-backgrounds-3/#box-shadow', 'CSS Backgrounds 3 · Shadows'),
    ],
    demo: {
      html: `<div class="stage">\n  <div class="card">Layered elevation</div>\n</div>`,
      css: `.stage {\n  display: grid;\n  place-items: center;\n  min-height: 200px;\n  background: #f8fafc;\n  border-radius: 12px;\n}\n\n.card {\n  padding: 20px 24px;\n  background: #ffffff;\n  border-radius: 14px;\n  border: 1px solid #e2e8f0;\n  box-shadow:\n    0 1px 2px rgb(15 23 42 / 10%),\n    0 14px 30px -10px rgb(15 23 42 / 28%);\n}`,
    },
  },

  '/filters': {
    bigIdea:
      'The filter property applies graphics effects such as blur, brightness, contrast, grayscale, and hue-rotate to an element after it is rendered. backdrop-filter applies similar effects to whatever is behind a translucent element, and mix-blend-mode blends the element with its backdrop.',
    analogy:
      'Filters are photo-editing controls applied live to an element: desaturate it, brighten it, or blur it. backdrop-filter is a sheet of frosted glass held in front of the content behind it, not the content itself.',
    tryIt:
      'Change the sample’s `filter` from `grayscale(1)` to `sepia(0.8) brightness(1.1)`, then try `blur(2px)`. Toggle the card’s translucent background and `backdrop-filter` to compare.',
    keyTerms: [
      { term: 'filter', plain: 'Applies one or more graphical effects to the element’s rendered output.' },
      { term: 'backdrop-filter', plain: 'Applies filter effects to the area behind a translucent element.' },
      { term: 'mix-blend-mode', plain: 'Controls how an element’s pixels blend with the backdrop behind it.' },
      { term: 'isolation', plain: 'Creates a new stacking context so blending stays contained within a component.' },
    ],
    objectives: [
      'Combine filter functions such as grayscale, brightness, blur, and drop-shadow.',
      'Create a readable frosted panel with backdrop-filter and a sufficient background contrast layer.',
      'Limit expensive filters and use isolation to prevent blend modes leaking into the page.',
    ],
    sections: [
      {
        title: 'Filter functions',
        body: 'Filters apply in the order listed and can be combined: `filter: grayscale(1) contrast(1.1)`. Use `drop-shadow()` for shape-following shadows and `blur()` for visual softness. Filters create a containing block for fixed descendants and a stacking context, and repeated filters on animated or scrolling elements can be expensive on low-end devices.',
        code: `.photo {\n  filter: grayscale(1) contrast(1.08);\n}\n\n.badge {\n  filter: drop-shadow(0 2px 4px rgb(15 23 42 / 25%));\n}\n\n@media (prefers-reduced-motion: no-preference) {\n  .photo { transition: filter 200ms ease; }\n  .photo:hover { filter: grayscale(0); }\n}`,
      },
      {
        title: 'Backdrop filters and blend modes',
        body: '`backdrop-filter: blur(12px)` blurs only what is behind the element. It requires the element or its background to be at least partly transparent, and text inside still needs a solid-enough scrim to meet contrast requirements. `mix-blend-mode` blends an element with its backdrop; set `isolation: isolate` on a parent when you want blending confined to one component.',
        code: `.glass-panel {\n  background: rgb(255 255 255 / 72%);\n  backdrop-filter: blur(12px);\n  border: 1px solid rgb(15 23 42 / 12%);\n  color: #0f172a;\n}\n\n.blend-wrap {\n  isolation: isolate;\n  background: #ffffff;\n}`,
      },
    ],
    pitfalls: [
      'Putting text over a blurred backdrop without testing contrast; blur does not guarantee readability.',
      'Animating large blur filters and causing dropped frames on mobile.',
      'Using mix-blend-mode without an isolation boundary, causing unexpected blending with the page background.',
      'Using CSS filters as the only way to dim or hide content that should still meet contrast requirements.',
    ],
    checks: [
      {
        question: 'Which property blurs only the content behind a semi-transparent panel?',
        options: ['filter: blur(12px)', 'backdrop-filter: blur(12px)', 'mix-blend-mode: blur', 'opacity: 0.5'],
        correctIndex: 1,
        explanation: 'backdrop-filter applies effects to the backdrop behind the element, while filter affects the element itself.',
      },
      {
        question: 'Why add `isolation: isolate` to a wrapper around a blend-mode element?',
        options: [
          'It improves font rendering.',
          'It limits blending to that component instead of the wider page backdrop.',
          'It disables filters inside the element.',
          'It forces the element into a new window.',
        ],
        correctIndex: 1,
        explanation: 'isolation creates a stacking context so the child blends only with the wrapper’s contents, keeping the effect predictable.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 5,
    docs: [
      mdn('Web/CSS/filter', 'filter'),
      mdn('Web/CSS/backdrop-filter', 'backdrop-filter'),
      mdn('Web/CSS/mix-blend-mode', 'mix-blend-mode'),
    ],
    demo: {
      html: `<div class="stage">\n  <div class="dot dot-a"></div>\n  <div class="dot dot-b"></div>\n  <div class="panel">Frosted panel</div>\n</div>`,
      css: `.stage {\n  position: relative;\n  height: 220px;\n  background: #0f766e;\n  border-radius: 14px;\n  overflow: hidden;\n  display: grid;\n  place-items: center;\n}\n\n.dot {\n  position: absolute;\n  width: 120px;\n  height: 120px;\n  border-radius: 50%;\n}\n\n.dot-a { background: #f59e0b; top: 20px; left: 30px; }\n.dot-b { background: #2563eb; bottom: 20px; right: 40px; }\n\n.panel {\n  position: relative;\n  padding: 16px 22px;\n  border-radius: 12px;\n  color: #0f172a;\n  background: rgb(255 255 255 / 75%);\n  backdrop-filter: blur(8px);\n  border: 1px solid rgb(15 23 42 / 15%);\n  font-weight: 700;\n}`,
    },
  },

  '/clipping': {
    bigIdea:
      'clip-path cuts an element into a geometric shape, hiding everything outside the shape with sharp edges. mask-image uses an image’s alpha channel or luminance to reveal or fade parts of an element, producing soft or textured edges. Both can make layouts more expressive without extra wrapper elements.',
    analogy:
      'clip-path is a cookie cutter: the shape is either inside or outside. A mask is a stencil with translucent parts: it lets some light through gradually, producing soft fades.',
    tryIt:
      'Change `.cutout` from `clip-path: circle(42%)` to `clip-path: polygon(0 0, 100% 0, 100% 70%, 50% 100%, 0 70%)`, then compare it with the masked panel that fades at the edges.',
    keyTerms: [
      { term: 'clip-path', plain: 'Defines a clipping region; pixels outside it are hidden.' },
      { term: 'Reference box', plain: 'The box percentages resolve against, set with border-box, padding-box, content-box, or fill-box.' },
      { term: 'mask-image', plain: 'An image or gradient whose alpha or luminance controls visibility.' },
      { term: 'Alpha mask', plain: 'A mask where opaque areas show content and transparent areas hide it.' },
    ],
    objectives: [
      'Create geometric shapes with circle(), ellipse(), inset(), and polygon() in clip-path.',
      'Apply a gradient mask to fade content edges softly.',
      'Avoid clipping interactive content, focus rings, or essential text that users need to see.',
    ],
    sections: [
      {
        title: 'Hard edges with clip-path',
        body: '`clip-path` accepts basic shapes and SVG paths. Shapes like `inset(10px round 12px)`, `circle(40%)`, or `polygon(...)` resolve against the element’s reference box. Clipping affects pointer events as well as painting: the cut-off area cannot be clicked. That is great for decorative shapes, but never clip interactive controls, text, or focus outlines in a way that hides part of them.',
        code: `.badge {\n  clip-path: polygon(0 0, 100% 0, 100% 72%, 50% 100%, 0 72%);\n  padding: 14px 18px 28px;\n  background: #0f766e;\n  color: #ffffff;\n}\n\n.avatar {\n  clip-path: circle(50%);\n}`,
      },
      {
        title: 'Soft reveals with masks',
        body: '`mask-image` uses an image or gradient to decide which pixels survive. With alpha masks, opaque parts show and transparent parts hide. A linear-gradient mask fades content at the bottom edge; a radial gradient can create a spotlight. Always keep a readable fallback and ensure the masked-out content is not required for understanding. For text effects, keep the text in the DOM so screen readers still announce it.',
        code: `.fade-bottom {\n  -webkit-mask-image: linear-gradient(to bottom, #000 55%, transparent 100%);\n  mask-image: linear-gradient(to bottom, #000 55%, transparent 100%);\n}\n\n.spotlight {\n  mask-image: radial-gradient(circle, #000 45%, transparent 72%);\n}`,
      },
    ],
    pitfalls: [
      'Clipping interactive elements or focus rings so users cannot see or click part of the control.',
      'Assuming content hidden by clip-path or mask-image is hidden from screen readers; it is still in the accessibility tree.',
      'Using polygon() coordinates without checking the shape at different aspect ratios.',
      'Forgetting that mask-image needs an alpha or luminance source; an image with an opaque background masks nothing.',
    ],
    checks: [
      {
        question: 'Which property creates a hard-edged hexagon or arrow shape around an element?',
        options: ['mask-image', 'clip-path: polygon(...)', 'border-image', 'filter: shape()'],
        correctIndex: 1,
        explanation: 'clip-path with polygon() cuts the element to straight-edged geometric shapes; everything outside is hidden.',
      },
      {
        question: 'Which statement about masked or clipped content is true?',
        options: [
          'It is automatically removed from the accessibility tree.',
          'It remains in the DOM and is usually still read by screen readers, so do not hide essential information this way.',
          'clip-path only works on images.',
          'mask-image cannot use gradients.',
        ],
        correctIndex: 1,
        explanation: 'Visual clipping and masking do not remove content from assistive technology, and pointer events depend on the clipped region.',
      },
    ],
    difficulty: 'Advanced',
    minutes: 6,
    docs: [
      mdn('Web/CSS/clip-path', 'clip-path'),
      mdn('Web/CSS/mask-image', 'mask-image'),
      spec('https://www.w3.org/TR/css-masking-1/', 'CSS Masking Module Level 1'),
    ],
    demo: {
      html: `<div class="row">\n  <div class="cutout">clipped</div>\n  <div class="masked">A softly fading panel reveals how masks use alpha gradients to blend an element into the page.</div>\n</div>`,
      css: `.row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 20px;\n  align-items: center;\n}\n\n.cutout {\n  width: 150px;\n  height: 150px;\n  display: grid;\n  place-items: center;\n  background: #0f766e;\n  color: #ffffff;\n  font-weight: 700;\n  clip-path: circle(42%);\n}\n\n.masked {\n  width: 210px;\n  padding: 16px;\n  background: #fef3c7;\n  border-radius: 12px;\n  color: #431407;\n  -webkit-mask-image: linear-gradient(to bottom, #000 55%, transparent 100%);\n  mask-image: linear-gradient(to bottom, #000 55%, transparent 100%);\n}`,
    },
  },
};

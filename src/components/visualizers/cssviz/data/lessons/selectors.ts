import { mdn, spec, type CssLesson } from './types';

const CASCADE_SPEC = spec('https://www.w3.org/TR/css-cascade-5/', 'CSS Cascading and Inheritance Level 5');

export const SELECTOR_LESSONS: Record<string, CssLesson> = {
  '/selectors': {
    bigIdea:
      'A CSS selector is a pattern that picks which elements a rule applies to. When several rules match the same element, the browser compares their specificity, then falls back to source order, so understanding selectors means understanding which rule wins.',
    analogy:
      'Think of addressing mail on a campus: “any student” (element) is broad, “members of the robotics club” (class) is narrower, and “student ID CS-2026-042” (ID) points to exactly one person. A more precise address wins when two instructions conflict.',
    tryIt:
      'Change `.card` to `#featured` in the CSS and press Run preview. Then add `!important` to the losing rule and notice how it overrides specificity — and why that is usually a warning sign.',
    keyTerms: [
      { term: 'Selector', plain: 'The pattern before the braces that chooses which elements to style.' },
      { term: 'Declaration', plain: 'A single property/value pair such as color: teal;.' },
      { term: 'Specificity', plain: 'A three-part weight (IDs, classes/attributes/pseudo-classes, elements) used to break ties.' },
      { term: 'Combinator', plain: 'A symbol such as a space, >, +, or ~ that describes the relationship between selectors.' },
    ],
    objectives: [
      'Write type, class, ID, attribute, and grouped selectors confidently.',
      'Compare specificity as (IDs, classes/attributes, elements) before checking source order.',
      'Use descendant and child combinators to target the right elements without over-qualifying every rule.',
    ],
    sections: [
      {
        title: 'Anatomy of a rule',
        body: 'A rule has a selector list followed by a declaration block. Every declaration ends with a semicolon, and grouped selectors share the same block. Keep selectors as simple as possible: a clear class usually beats a long chain of nested elements, because it is easier to reuse and has predictable specificity.',
        code: `.card {\n  padding: 1rem;\n  border: 1px solid #cbd5e1;\n}\n\n#featured.card {\n  border-color: #0f766e;\n  background: #ecfdf5;\n}`,
      },
      {
        title: 'Specificity decides close calls',
        body: 'Count IDs first, then classes, attributes, and pseudo-classes, then elements and pseudo-elements. (0, 1, 0) beats any number of classes, and (0, 0, 2) beats (0, 0, 1). If two selectors have the same specificity, the one written later wins. The universal selector * adds nothing, and :where() always contributes zero.',
        code: `/* (0, 0, 1) — one element */\np { color: #334155; }\n\n/* (0, 1, 0) — one class, so it wins */\n.lead { color: #0f766e; }\n\n/* (0, 1, 1) — class + element, beats .lead */\np.lead { color: #9a3412; }`,
      },
      {
        title: 'Combinators describe relationships',
        body: 'A space selects any descendant; > selects only a direct child; + selects the next sibling; ~ selects all following siblings. Prefer short relationships. If you find yourself writing `main .content > .card > .body p`, a dedicated class on the paragraph is usually clearer and less fragile when the HTML changes.',
        code: `nav a { text-decoration: none; }        /* any link inside nav */\n.menu > li { display: inline-block; }  /* direct children only */\nh2 + p { margin-top: 0.25rem; }       /* paragraph right after h2 */`,
      },
    ],
    pitfalls: [
      'Using IDs for styling, which makes later overrides require another ID or !important.',
      'Adding !important to win a conflict instead of understanding why the other rule won.',
      'Over-qualifying selectors such as `.card .card-body .card-text`, making styles brittle and hard to reuse.',
    ],
    checks: [
      {
        question: 'Which selector has the highest specificity?',
        options: ['.card .title', '#hero .title', 'article.card h2', 'main section p'],
        correctIndex: 1,
        explanation: '#hero .title has one ID and one class: (1, 1, 0). It beats two classes (0, 2, 0) and any number of element selectors.',
      },
      {
        question: 'Two selectors both have specificity (0, 1, 0). Which declaration applies?',
        options: [
          'The one that appears first in the stylesheet',
          'The one that appears last in the stylesheet',
          'The one with more properties in its block',
          'Neither — the browser ignores both',
        ],
        correctIndex: 1,
        explanation: 'When specificity is tied, source order decides: the later declaration wins.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 6,
    docs: [
      mdn('Web/CSS/CSS_selectors/Selectors_and_combinators', 'Selectors and combinators'),
      mdn('Web/CSS/Specificity', 'Specificity'),
      spec('https://www.w3.org/TR/selectors-4/', 'Selectors Level 4'),
    ],
    demo: {
      html: `<article class="card" id="featured">\n  <h2>Featured lesson</h2>\n  <p class="lead">Selectors choose which elements get these styles.</p>\n</article>`,
      css: `.card {\n  padding: 16px;\n  border: 2px solid #94a3b8;\n  border-radius: 12px;\n  color: #334155;\n}\n\n.lead {\n  color: #0f766e;\n}\n\n/* Try changing this selector to .card */\n#featured .lead {\n  color: #b45309;\n}`,
    },
  },

  '/cascade': {
    bigIdea:
      'The cascade is the algorithm CSS uses to resolve conflicting declarations. Origin and importance come first, then cascade layers, then specificity, then source order. Inheritance is separate: some properties flow from parent to child unless the child has its own rule.',
    analogy:
      'A family business has a chain of command. Company policy (origin) outranks a manager’s note (layers), which outranks the most specific instruction (specificity); inheritance is like a child adopting the family’s default habits unless they choose their own.',
    tryIt:
      'In the sandbox, add `color: crimson` to `.card` and watch the paragraph inherit it. Then set `color` directly on `.lead` and notice that a direct rule always beats inherited text.',
    keyTerms: [
      { term: 'Cascade', plain: 'The decision process that chooses one winning value among conflicting rules.' },
      { term: 'Origin', plain: 'Where a style comes from: browser defaults, user preferences, or author CSS.' },
      { term: 'Inheritance', plain: 'The automatic passing of inheritable properties such as color and font from parent to child.' },
      { term: 'revert / revert-layer', plain: 'Keywords that roll a value back to the previous origin or the previous cascade layer.' },
    ],
    objectives: [
      'Rank conflicts by origin, importance, layers, specificity, and source order.',
      'Predict which text and font properties will inherit to child elements.',
      'Use inherit, initial, unset, and revert intentionally instead of fighting inheritance.',
    ],
    sections: [
      {
        title: 'The cascade order',
        body: 'Author rules do not win just because they are specific. For normal declarations the order is: user-agent styles, user preferences, then author styles. Inside author styles, unlayered rules beat layered rules, later layers beat earlier layers, then specificity decides, then source order. For !important declarations the layer order reverses and browser/user important rules outrank author important rules. That is why accessibility preferences can override page styles.',
        code: `/* Lower priority: browser default heading styles */\n/* Higher priority: author styles */\nh1 {\n  color: #0f172a;\n  font-size: clamp(1.75rem, 4vw, 2.5rem);\n}`,
      },
      {
        title: 'Inheritance and explicit keywords',
        body: 'Properties such as color, font-family, and line-height inherit by default; box properties such as margin, padding, and border do not. Use inherit when a child should copy a parent value deliberately, initial to restore a property’s initial value, unset to do inherit-or-initial depending on the property, and revert to roll back to the previous origin.',
        code: `.card {\n  color: #7c2d12;\n  border: 2px solid currentColor;\n}\n\n.card button {\n  color: inherit; /* copies the card text color */\n  border: 1px solid currentColor;\n  background: transparent;\n}`,
      },
    ],
    pitfalls: [
      'Assuming the most specific rule always wins; origin, !important, and layers are checked earlier.',
      'Trying to style a parent by setting a property on a child — inherited values flow downwards, not upwards.',
      'Using initial on an inherited property expecting it to match the parent; initial resets to the specification default.',
    ],
    checks: [
      {
        question: 'Which check happens BEFORE specificity in the cascade?',
        options: [
          'The number of declarations in the rule',
          'Origin, importance, and cascade layer order',
          'Alphabetical order of property names',
          'Whether the selector uses a class or an attribute',
        ],
        correctIndex: 1,
        explanation: 'Origin/importance and cascade layers are resolved before specificity; specificity only breaks ties within the same layer.',
      },
      {
        question: 'A paragraph inside `.card` has no color rule of its own, while `.card` sets `color: teal`. What color is the paragraph text?',
        options: ['Browser default black, ignoring the card', 'Teal, because color inherits', 'Transparent, because no direct rule exists', 'The color of the nearest link'],
        correctIndex: 1,
        explanation: 'color is an inherited property, so the paragraph adopts teal from its parent unless it declares its own color.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 6,
    docs: [
      mdn('Web/CSS/CSS_cascade/Cascade', 'Cascade'),
      mdn('Web/CSS/Inheritance', 'Inheritance'),
      CASCADE_SPEC,
    ],
    demo: {
      html: `<div class="card">\n  <h2>Inherited text color</h2>\n  <p class="lead">This paragraph inherits color unless a direct rule sets it.</p>\n  <button type="button">Inherit button</button>\n</div>`,
      css: `.card {\n  padding: 16px;\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n  color: #7c2d12;\n}\n\n.lead {\n  line-height: 1.6;\n}\n\nbutton {\n  color: inherit;\n  border: 1px solid currentColor;\n  background: transparent;\n  padding: 6px 10px;\n}`,
    },
  },

  '/pseudo-classes': {
    bigIdea:
      'Pseudo-classes style an element in a particular state or position, such as when a link is hovered, a button has keyboard focus, or an item is the third child. Pseudo-elements style a virtual part of an element — a first line, a placeholder, or a generated before/after box.',
    analogy:
      'A pseudo-class is the receptionist asking “Are you currently a member?” before letting you in. A pseudo-element is a name badge attached to the front of your shirt — a new part created for styling.',
    tryIt:
      'Press Tab in the preview to see `:focus-visible` style the button, then change `:nth-child(2)` to `:nth-child(odd)` and watch which list items change.',
    keyTerms: [
      { term: 'Pseudo-class', plain: 'A keyword starting with one colon that selects an element in a state or position, like :hover or :first-child.' },
      { term: 'Pseudo-element', plain: 'A keyword starting with two colons that styles a generated or sub-part, like ::before or ::placeholder.' },
      { term: 'Focus-visible', plain: 'A focus state that matches when the browser decides a visible focus indicator helps, usually for keyboard users.' },
      { term: 'Structural pseudo-class', plain: 'A selector such as :nth-child or :first-of-type that matches based on position in the DOM.' },
    ],
    objectives: [
      'Style hover, focus-visible, active, and disabled states without extra classes.',
      'Generate decorative content before or after an element with ::before and ::after.',
      'Use structural selectors such as :nth-child, :first-child, and :not() accurately.',
    ],
    sections: [
      {
        title: 'States without extra classes',
        body: 'User-action pseudo-classes reflect live interaction. Always keep a visible :focus-visible style for keyboard users, and never remove outlines without replacing them. For links, the traditional order is :link, :visited, :hover, :focus-visible, :active so later states can override earlier ones when needed.',
        code: `.button {\n  background: #0f766e;\n  color: #ffffff;\n  padding: 0.6rem 1rem;\n  border-radius: 0.5rem;\n}\n\n.button:hover { background: #115e59; }\n.button:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }\n.button:disabled { opacity: 0.55; cursor: not-allowed; }`,
      },
      {
        title: 'Pseudo-elements create styleable parts',
        body: 'Pseudo-elements use double colons. ::before and ::after generate a box only when the content property is set, even if it is an empty string. Use them for decoration such as quotation marks, icons, or clearfix, not for essential text that screen readers might miss. ::placeholder, ::marker, and ::selection style existing sub-parts.',
        code: `.note::before {\n  content: "Note: ";\n  font-weight: 700;\n  color: #9a3412;\n}\n\nli::marker { color: #0f766e; }`,
      },
      {
        title: 'Position-based selectors',
        body: ':nth-child counts all siblings regardless of type, while :nth-of-type counts only siblings of the same element name. :not() excludes matches. These selectors are powerful for lists and tables, but if an item has special meaning, a class is clearer than a fragile position.',
        code: `li:nth-child(odd) { background: #f1f5f9; }\nli:first-child { font-weight: 700; }\n.card:not(.featured) { border-color: #cbd5e1; }`,
      },
    ],
    pitfalls: [
      'Relying on :hover for important controls; touch and keyboard users may never trigger it.',
      'Removing focus outlines with `outline: none` and giving keyboard users no replacement.',
      'Forgetting `content` on ::before or ::after, so no generated box appears.',
      'Confusing :nth-child with :nth-of-type when mixed elements share a parent.',
    ],
    checks: [
      {
        question: 'Which pseudo-class is best for showing a clear outline only when a keyboard user tabs to a button?',
        options: [':hover', ':active', ':focus-visible', ':visited'],
        correctIndex: 2,
        explanation: ':focus-visible matches keyboard focus where a visible indicator is needed, without showing a ring on every mouse click.',
      },
      {
        question: 'Why might `.note::before { color: red; }` show no visible change?',
        options: [
          '::before only works on links',
          'The content property is missing, so no generated box exists to color',
          'Pseudo-elements cannot be colored',
          'The selector needs an ID',
        ],
        correctIndex: 1,
        explanation: '::before and ::after require a content value (even content: "") before they generate a box.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 6,
    docs: [
      mdn('Web/CSS/Pseudo-classes', 'Pseudo-classes'),
      mdn('Web/CSS/Pseudo-elements', 'Pseudo-elements'),
      spec('https://www.w3.org/TR/selectors-4/#pseudo-classes', 'Selectors Level 4 · Pseudo-classes'),
    ],
    demo: {
      html: `<button class="button" type="button">Focus me with Tab</button>\n<ul class="steps">\n  <li>Selectors</li>\n  <li>Pseudo-classes</li>\n  <li>Pseudo-elements</li>\n</ul>`,
      css: `.button {\n  background: #0f766e;\n  color: #ffffff;\n  border: 0;\n  padding: 10px 14px;\n  border-radius: 8px;\n}\n\n.button:focus-visible {\n  outline: 3px solid #f59e0b;\n  outline-offset: 2px;\n}\n\n.steps li:nth-child(2) {\n  color: #9a3412;\n  font-weight: 700;\n}`,
    },
  },

  '/is-where-has': {
    bigIdea:
      ':is() and :where() let you group several selectors without repeating the rest of the rule. They differ in specificity: :is() takes the highest specificity of its arguments, while :where() always contributes zero. :has() lets a selector react to something inside an element, or after it, acting like a parent selector.',
    analogy:
      'Imagine a dressing rule for a club: “members of the chess, debate, or robotics club may enter” is :is(); :where() is the same rule written on a sticky note that carries no extra authority. :has() is a receptionist who checks whether a visitor is carrying a member’s pass before opening the gate.',
    tryIt:
      'Change `:where(.card)` to `.card` in the CSS and watch the border color stay the same, then edit the earlier `.card` rule to see how :where() lets simple rules override it. Finally click inside the input to trigger `.field:has(input:focus)`.',
    keyTerms: [
      { term: 'Forgiving selector list', plain: 'A list where an invalid selector is ignored instead of invalidating the whole rule.' },
      { term: 'Zero specificity', plain: ':where() adds no weight at all, so it never wins a specificity contest on its own.' },
      { term: 'Relational selector', plain: ':has() matches an element based on its descendants or following siblings.' },
    ],
    objectives: [
      'Shorten repetitive selector lists with :is() and :where().',
      'Choose :where() when you want easy overrides and :is() when you want the list to carry specificity.',
      'Use :has() for state-based styling such as highlighting a field when its input has focus or an error.',
    ],
    sections: [
      {
        title: 'Grouping with :is() and :where()',
        body: 'These functional pseudo-classes take a selector list and match elements that match any item in the list. They also accept combinators, which :matches-like older syntax could not. Since :where() has zero specificity, it is ideal for baseline defaults and resets that components should easily override.',
        code: `/* :is() takes the specificity of its strongest argument */\n:is(article, section, aside) h2 {\n  line-height: 1.2;\n}\n\n/* :where() contributes zero specificity */\n:where(article, section, aside) h2 {\n  margin-block: 0 0.5rem;\n}`,
      },
      {
        title: 'Relational styling with :has()',
        body: ':has() matches an element if any relative selector inside it matches. That enables patterns that used to require JavaScript or extra classes: highlight a form field when its input has focus, style a card differently when it contains an image, or label an invalid field with a red border. :has() cannot be nested inside another :has(), and pseudo-elements are not valid inside it.',
        code: `.field {\n  border: 1px solid #cbd5e1;\n  border-radius: 8px;\n  padding: 12px;\n}\n\n.field:has(input:focus) {\n  border-color: #0f766e;\n  outline: 2px solid #99f6e4;\n}\n\n.card:has(> img) {\n  padding-top: 0;\n}`,
      },
    ],
    pitfalls: [
      'Assuming :is() has zero specificity; only :where() does.',
      'Trying to use :has() inside another :has(), which is not allowed.',
      'Using complicated :has() chains for basic layout when a simple class or child selector would be clearer.',
    ],
    checks: [
      {
        question: 'Which pseudo-class always contributes zero specificity?',
        options: [':is()', ':where()', ':has()', ':not()'],
        correctIndex: 1,
        explanation: ':where() always has zero specificity, making it useful for baseline rules that should be easy to override.',
      },
      {
        question: 'A form field should get a coloured border while its text input is focused. Which selector expresses that?',
        options: [
          '.field input:focus .field',
          '.field:has(input:focus)',
          '.field:is(input:focus)',
          'input:focus + .field',
        ],
        correctIndex: 1,
        explanation: ':has() lets the parent .field react when a descendant input matches :focus.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 6,
    docs: [
      mdn('Web/CSS/:is', ':is()'),
      mdn('Web/CSS/:where', ':where()'),
      mdn('Web/CSS/:has', ':has()'),
    ],
    demo: {
      html: `<div class="card">\n  <label class="field">\n    Email address\n    <input type="email" placeholder="you@example.com">\n  </label>\n</div>`,
      css: `.card {\n  padding: 16px;\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n}\n\n/* :where() adds zero specificity */\n:where(.card) {\n  background: #f8fafc;\n}\n\n.field {\n  display: grid;\n  gap: 6px;\n  padding: 10px;\n  border: 2px solid #cbd5e1;\n  border-radius: 8px;\n}\n\n.field:has(input:focus) {\n  border-color: #0f766e;\n  background: #f0fdfa;\n}`,
    },
  },

  '/cascade-layers': {
    bigIdea:
      '@layer lets you declare the priority order of groups of CSS rules in advance. For normal declarations, a later layer beats an earlier layer regardless of selector specificity, which makes overrides predictable without escalating specificity or !important.',
    analogy:
      'Think of three folders stacked on a desk: reset, components, and utilities. When instructions conflict, the folder on top wins, even if a note in the bottom folder has a fancier heading.',
    tryIt:
      'Swap the first two layer names in the `@layer` statement and press Run preview. The button color changes because layer order wins before specificity is even considered.',
    keyTerms: [
      { term: '@layer', plain: 'A rule that puts the styles inside it into a named cascade layer.' },
      { term: 'Layer order', plain: 'The order in which layers are first declared; later layers win for normal rules.' },
      { term: 'Unlayered styles', plain: 'Rules outside any layer; they beat all layered normal rules.' },
      { term: 'revert-layer', plain: 'A value that rolls a property back to the result from the previous layer.' },
    ],
    objectives: [
      'Declare layer order once at the top of a stylesheet.',
      'Explain why unlayered normal rules beat layered rules.',
      'Use @layer to organise resets, components, and utilities without specificity wars.',
    ],
    sections: [
      {
        title: 'Declaring layer order up front',
        body: 'List layer names in a single `@layer` statement before any rules. The first layer has the lowest priority and the last has the highest, even if the last is declared later in the file. This lets you load framework or reset CSS into a low layer and keep your own components above it.',
        code: `@layer reset, base, components, utilities;\n\n@layer base {\n  .button { background: #475569; color: #ffffff; }\n}\n\n@layer components {\n  #cta.button { background: #0f766e; }\n}\n\n@layer utilities {\n  .bg-amber { background: #f59e0b !important; }\n}`,
      },
      {
        title: 'Unlayered styles and reversed importance',
        body: 'Any normal rule outside a layer sits above every layered normal rule, which is why unlayered styles are a common surprise when adopting layers. The order reverses for !important declarations: earlier layers’ important rules beat later layers, and layered important rules beat unlayered important rules. Use revert-layer inside a later layer to fall back to the value from an earlier layer.',
        code: `@layer base, theme;\n\n@layer base {\n  .card { color: #1e293b; padding: 1rem; }\n}\n\n@layer theme {\n  .card { color: #7c2d12; }\n  .card.muted { color: revert-layer; }\n}`,
      },
    ],
    pitfalls: [
      'Forgetting that unlayered rules outrank layered rules, then wondering why a low-specificity unlayered rule wins.',
      'Assuming a later @layer block wins when the layer name was already ordered earlier in the @layer statement.',
      'Using !important inside layers; importance reverses layer order and makes debugging harder.',
    ],
    checks: [
      {
        question: 'Given `@layer base, components;`, which normal declaration wins when both layers style the same button?',
        options: ['base, because it is declared first', 'components, because later layers win', 'The rule with the ID selector', 'Both apply equally'],
        correctIndex: 1,
        explanation: 'For normal declarations, layers declared later in the layer order win before specificity is considered.',
      },
      {
        question: 'How does a normal unlayered rule compare with a normal layered rule?',
        options: [
          'The layered rule always wins',
          'The unlayered rule wins regardless of specificity',
          'They are sorted only by source order',
          'Unlayered rules are ignored when layers exist',
        ],
        correctIndex: 1,
        explanation: 'Unlayered normal declarations sit above all layered normal declarations in the author origin.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 6,
    docs: [
      mdn('Web/CSS/@layer', '@layer'),
      mdn('Web/CSS/CSS_cascade/Layer', 'Cascade layers'),
      CASCADE_SPEC,
    ],
    demo: {
      html: `<button class="button" id="cta" type="button">Layer order decides my color</button>`,
      css: `/* Later layers beat earlier layers, regardless of specificity */\n@layer base, components;\n\n@layer components {\n  #cta.button {\n    background: #92400e;\n  }\n}\n\n@layer base {\n  .button {\n    background: #0f766e;\n    color: #ffffff;\n    border: 0;\n    padding: 12px 16px;\n    border-radius: 8px;\n    font: inherit;\n  }\n}`,
    },
  },
};

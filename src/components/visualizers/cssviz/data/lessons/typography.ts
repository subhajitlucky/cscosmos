import { mdn, spec, type CssLesson } from './types';

export const TYPOGRAPHY_LESSONS: Record<string, CssLesson> = {
  '/typography': {
    bigIdea:
      'Typography in CSS is about making text comfortable to read, not just choosing a font. Font size, line height, line length (measure), spacing, and wrapping work together; a generous line-height and a line length around 45–75 characters matter more than any decorative font.',
    analogy:
      'Setting type is like arranging a book page. If the lines are too long, your eye loses its place on the return sweep. If they are too tight, the page feels crowded. Good spacing makes reading almost effortless.',
    tryIt:
      'Change `line-height` on `.prose` from 1.75 to 1.15 and `max-width` from 62ch to 100ch, then back. Notice how quickly a wall of text becomes harder to scan.',
    keyTerms: [
      { term: 'Font stack', plain: 'A comma-separated list of fonts where the browser uses the first available one.' },
      { term: 'line-height', plain: 'The vertical space each line box occupies; unitless values scale with font size.' },
      { term: 'Measure', plain: 'The length of a line of text, often limited with ch units for readability.' },
      { term: 'text-wrap: balance', plain: 'Asks the browser to even out line lengths in short blocks like headings.' },
    ],
    objectives: [
      'Set a comfortable body size, line-height, and measure using rem and ch.',
      'Build a clear type hierarchy with headings, spacing, and limited weight variation.',
      'Use modern wrapping properties such as text-wrap: balance and pretty without harming accessibility.',
    ],
    sections: [
      {
        title: 'Readable body text defaults',
        body: 'Body copy at 1rem (usually 16px) with a unitless line-height between 1.5 and 1.7 is a reliable starting point. Limit measure with `max-width: 62ch` so lines stay comfortable on wide screens. Use a system font stack for instant rendering, and avoid pure black text on pure white: a dark slate such as #0f172a on #ffffff reduces glare while keeping strong contrast.',
        code: `body {\n  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;\n  font-size: 1rem;\n  line-height: 1.6;\n  color: #0f172a;\n  background: #ffffff;\n}\n\n.prose {\n  max-width: 62ch;\n}`,
      },
      {
        title: 'Hierarchy, rhythm, and wrapping',
        body: 'Create hierarchy with size and spacing before adding extra fonts. A fluid heading scale using clamp() keeps proportions across screens. `text-wrap: balance` produces even line breaks for short headings, while `text-wrap: pretty` helps avoid single-word orphan lines in paragraphs. Reserve letter-spacing tweaks for short labels or uppercase text; adding spacing to body copy hurts reading flow.',
        code: `h1 {\n  font-size: clamp(2rem, 1.2rem + 3vw, 3.25rem);\n  line-height: 1.1;\n  letter-spacing: -0.02em;\n  text-wrap: balance;\n}\n\np {\n  margin-block: 0 1em;\n  text-wrap: pretty;\n}\n\n.eyebrow {\n  font-size: 0.75rem;\n  letter-spacing: 0.12em;\n  text-transform: uppercase;\n}`,
      },
    ],
    pitfalls: [
      'Setting line-height in pixels, which prevents inherited text from scaling proportionally.',
      'Letting paragraphs span the full width of a desktop monitor, making lines hard to track.',
      'Using justified text on narrow columns without hyphenation, creating large awkward gaps between words.',
      'Using very light font weights or tiny sizes for body copy, failing contrast and readability needs.',
    ],
    checks: [
      {
        question: 'Which combination is most readable for body paragraphs on a wide desktop screen?',
        options: [
          'font-size: 14px; line-height: 1; width: 100%',
          'font-size: 1rem; line-height: 1.6; max-width: 62ch',
          'font-size: 12px; letter-spacing: 0.2em; text-align: justify',
          'font-size: 1rem; line-height: 1.6; max-width: 100vw',
        ],
        correctIndex: 1,
        explanation: 'A standard 16px body size, comfortable line-height, and a character-based measure give the eye an easy return sweep.',
      },
      {
        question: 'What does `text-wrap: balance` do?',
        options: [
          'Makes all text bold.',
          'Asks the browser to even out line lengths in short blocks such as headings.',
          'Forces every paragraph to a single line.',
          'Disables line breaks entirely.',
        ],
        correctIndex: 1,
        explanation: 'balance tries to keep lines in short text blocks visually even, which helps headlines avoid awkward single words.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/CSS_text', 'CSS text and typography'),
      mdn('Web/CSS/line-height', 'line-height'),
      mdn('Web/CSS/text-wrap', 'text-wrap'),
    ],
    demo: {
      html: `<article class="prose">\n  <h1>Readable type is a system</h1>\n  <p>Line length, line height, and font size work together. Change the measure to 100ch and notice how much harder it becomes to keep your place when your eye jumps back to the start of the next line.</p>\n  <p class="note">Typography is mostly about removing friction from reading.</p>\n</article>`,
      css: `.prose {\n  max-width: 62ch; /* try 100ch */\n  font-family: system-ui, sans-serif;\n  color: #0f172a;\n}\n\nh1 {\n  font-size: clamp(1.8rem, 4vw, 2.6rem);\n  line-height: 1.1;\n  letter-spacing: -0.02em;\n  text-wrap: balance;\n}\n\np {\n  font-size: 1rem;\n  line-height: 1.75; /* try 1.15 */\n  text-wrap: pretty;\n}\n\n.note {\n  font-size: 0.875rem;\n  color: #475569;\n}`,
    },
  },

  '/fonts': {
    bigIdea:
      'The @font-face rule tells the browser how to download and use a custom font, while font-family picks it from a fallback stack. Variable fonts bundle many weights and widths into one file, so you can use any value within a range without loading a separate file per weight. Good fallback metrics and font-display reduce layout shift and invisible text.',
    analogy:
      'Traditional web fonts are like buying a separate pair of shoes for every foot size. A variable font is an adjustable shoe that fits everything from weight 300 to 900 with one download.',
    tryIt:
      'Change the heading weight between 500 and 800 and see how the fallback stack renders it. Then reorder the font stack in `.card` to see the fallback behavior when a font is unavailable.',
    keyTerms: [
      { term: '@font-face', plain: 'A CSS rule that describes a font family and where its files live.' },
      { term: 'font-display', plain: 'Controls how text is shown while a custom font is loading: swap, fallback, optional, or block.' },
      { term: 'Variable font', plain: 'A single font file with continuous ranges for axes such as weight and width.' },
      { term: 'Fallback metrics', plain: 'size-adjust and ascent/descent overrides that make a fallback font match the web font’s box.' },
    ],
    objectives: [
      'Write a complete @font-face rule with woff2 and a sensible font-display value.',
      'Use variable font ranges such as font-weight: 300 900 and font-stretch.',
      'Build a fallback stack that keeps text visible and minimises layout shift.',
    ],
    sections: [
      {
        title: 'Loading fonts with @font-face',
        body: 'Define a custom family with `@font-face`, pointing `src` at a WOFF2 file and declaring `font-weight` and `font-style` so the browser can match and synthesise correctly. `font-display: swap` shows fallback text immediately and swaps when the font loads; `optional` avoids swap shifts by using the font only if it loads almost instantly. Always end the font stack with a generic family such as sans-serif or serif.',
        code: `@font-face {\n  font-family: "Brand Sans";\n  src: url("/fonts/brand-sans.woff2") format("woff2");\n  font-weight: 300 900;\n  font-style: normal;\n  font-display: swap;\n}\n\nbody {\n  font-family: "Brand Sans", system-ui, sans-serif;\n}`,
      },
      {
        title: 'Variable axes and fallback stability',
        body: 'With a variable font, declare the supported weight range in @font-face and then use regular properties like `font-weight: 650` or `font-stretch: 75%`. Those are easier for the browser to interpolate and animate than raw `font-variation-settings`. Reduce layout shift by matching fallback metrics with `size-adjust`, `ascent-override`, and `descent-override` on a fallback @font-face, or choose a system stack when brand customisation is not essential.',
        code: `@font-face {\n  font-family: "Brand Sans Fallback";\n  src: local("Arial");\n  size-adjust: 102%;\n  ascent-override: 92%;\n  descent-override: 24%;\n}\n\n.headline {\n  font-family: "Brand Sans", "Brand Sans Fallback", sans-serif;\n  font-weight: 720;\n  font-stretch: 90%;\n}`,
      },
    ],
    pitfalls: [
      'Using font-display: block for body text, leaving text invisible for seconds while the font downloads.',
      'Loading separate files for every weight when a single variable font would cover the range.',
      'Forgetting generic fallback families, so text drops to an unexpected default font.',
      'Using font-variation-settings for standard axes like weight and width when font-weight and font-stretch already handle them.',
    ],
    checks: [
      {
        question: 'Which font-display value shows fallback text immediately and swaps to the custom font once it loads?',
        options: ['block', 'swap', 'optional', 'none'],
        correctIndex: 1,
        explanation: 'swap uses the fallback font right away with zero invisible-text period, then switches when the custom font arrives.',
      },
      {
        question: 'What is the main advantage of a variable font?',
        options: [
          'It only works for headings, never body text.',
          'One file can serve a continuous range of weights, widths, or other axes instead of separate files per weight.',
          'It removes the need for a fallback font stack.',
          'It disables browser font smoothing automatically.',
        ],
        correctIndex: 1,
        explanation: 'A variable font stores multiple designs along axes in one file, reducing requests and allowing values like 650 weight.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 5,
    docs: [
      mdn('Web/CSS/@font-face', '@font-face'),
      mdn('Web/CSS/@font-face/font-display', 'font-display'),
      mdn('Web/CSS/CSS_fonts/Variable_fonts_guide', 'Variable fonts guide'),
    ],
    demo: {
      html: `<article class="card">\n  <p class="eyebrow">Font stack demo</p>\n  <h2>Adjustable weight, reliable fallbacks</h2>\n  <p>This preview uses system fonts so it works offline, while the CSS shows how a custom web font would slot into the same stack.</p>\n</article>`,
      css: `@font-face {\n  font-family: "Brand Sans";\n  src: url("/fonts/brand-sans.woff2") format("woff2");\n  font-weight: 300 900;\n  font-display: swap;\n}\n\n.card {\n  max-width: 520px;\n  padding: 20px;\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n  font-family: "Brand Sans", system-ui, sans-serif;\n}\n\n.eyebrow {\n  margin: 0 0 8px;\n  font-size: 12px;\n  letter-spacing: 0.12em;\n  text-transform: uppercase;\n  color: #0f766e;\n  font-weight: 700;\n}\n\nh2 {\n  margin: 0 0 10px;\n  font-weight: 750; /* try 450 */\n  font-stretch: 95%;\n  line-height: 1.15;\n}\n\np {\n  line-height: 1.65;\n  color: #334155;\n}`,
    },
  },
};

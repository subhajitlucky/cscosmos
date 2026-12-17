import {
  HTML_STANDARD,
  WCAG_22,
  WAI_TUTORIALS,
  mdnCss,
  mdnGuide,
  mdnHtml,
  type HtmlLesson,
} from './types';

export const FOUNDATION_LESSONS: Record<string, HtmlLesson> = {
  'box-model': {
    bigIdea:
      'Every element on a web page is a rectangular box made of four layers, from the inside out: content, padding, border, and margin. Once you can see those four layers, spacing problems stop being guesswork.',
    analogy:
      'Think of a framed photo in a parcel: the photo is the content, the mat around it is padding, the frame is the border, and the empty space kept around the parcel is margin.',
    tryIt:
      'Move the three sliders and watch the total box grow. Check that the outer width is always 128 + (2 × padding) + (2 × border) + (2 × margin) pixels.',
    keyTerms: [
      { term: 'Content box', plain: 'The area that holds the text or image itself.' },
      { term: 'Padding', plain: 'Space inside the border, between the border and the content.' },
      { term: 'Border', plain: 'The edge line drawn around the padding and content.' },
      { term: 'Margin', plain: 'Space outside the border that pushes other elements away.' },
      { term: 'box-sizing', plain: 'Controls whether width includes padding and border.' },
    ],
    objectives: [
      'Name the four layers of the CSS box model from inside out.',
      'Calculate how wide an element renders with padding, border, and margin.',
      'Explain what box-sizing: border-box changes and when to use it.',
    ],
    sections: [
      {
        title: 'The four layers, from inside out',
        body: 'Background colours fill the content box and padding, then stop at the border. Margin is always transparent: it separates one box from its neighbours rather than painting part of the box. Horizontal widths add up predictably — when width is set, the rendered width is width + left/right padding + left/right border + left/right margin.',
        code: `.card {\n  width: 320px;\n  padding: 24px;\n  border: 4px solid #1f2937;\n  margin: 16px;\n}\n/* Rendered width: 320 + 48 + 8 + 32 = 408px */`,
      },
      {
        title: 'Content-box versus border-box',
        body: 'By default, CSS uses content-box sizing: the width property sets only the content area, so adding padding makes the element wider than you asked for. Setting box-sizing: border-box makes width include padding and border, which keeps layouts predictable. Many teams apply border-box to every element as a reset.',
        code: `*, *::before, *::after {\n  box-sizing: border-box;\n}\n\n.card {\n  width: 320px; /* padding and border now sit inside 320px */\n  padding: 24px;\n  border: 4px solid #1f2937;\n}`,
      },
    ],
    pitfalls: [
      'Adding padding on a content-box element and expecting the rendered width to stay the same.',
      'Confusing padding (inside the border) with margin (outside it).',
      'Forgetting that vertical margins between block siblings can collapse into one shared gap.',
    ],
    checks: [
      {
        question: 'An element has width: 200px, padding: 20px, border: 5px, and margin: 10px with default box-sizing. What total width does its margin box occupy?',
        options: ['200px', '250px', '260px', '270px'],
        correctIndex: 3,
        explanation: '200 + (20 × 2) + (5 × 2) + (10 × 2) = 270px. All three outer layers add to the rendered width.',
      },
      {
        question: 'Which layer paints the element’s background colour?',
        options: ['Margin only', 'Content and padding, up to the border', 'Border and margin', 'Only the content box'],
        correctIndex: 1,
        explanation: 'The background fills the content and padding areas and is clipped at the border; margin is always transparent.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 5,
    docs: [
      mdnCss('CSS_box_model/Introduction_to_the_CSS_box_model', 'Introduction to the CSS box model'),
      mdnCss('box-sizing', 'box-sizing'),
      { label: 'CSS Box Model Module Level 3', href: 'https://www.w3.org/TR/css-box-3/' },
    ],
  },

  semantics: {
    bigIdea:
      'Semantic HTML means choosing each tag for what the content is, not for how it looks. A header tag says “this is an introduction,” while a div says nothing — so semantic tags give browsers, search engines, and assistive technology a map of your page.',
    analogy:
      'Moving house is easier when boxes are labelled “Kitchen” and “Books” instead of every box looking identical. The contents are the same; the labels make the boxes usable.',
    tryIt:
      'In the sandbox, replace the outer div wrappers with header, nav, main, and footer. The visual output may barely change, but the page outline becomes far clearer.',
    keyTerms: [
      { term: 'Semantic element', plain: 'A tag whose name describes its meaning, like <article> or <nav>.' },
      { term: 'Landmark', plain: 'A major page region that assistive technology can jump to.' },
      { term: 'Document outline', plain: 'The nested structure of headings and sections on a page.' },
    ],
    objectives: [
      'Choose a meaningful HTML element instead of a generic div.',
      'Recognise the main page landmarks: header, nav, main, and footer.',
      'Explain how semantics help screen-reader users, search engines, and future maintainers.',
    ],
    sections: [
      {
        title: 'Meaning before appearance',
        body: 'A div and an article can look identical with the same CSS, but only article tells the browser that this block is a self-contained piece of content. Search engines and screen readers can then treat it as a unit. Start by asking what the content represents, then style it afterwards.',
        code: `<!-- Generic: meaningful only to someone reading the CSS -->\n<div class="post">\n  <div class="title">Release notes</div>\n  <div class="body">Version 2 is live.</div>\n</div>\n\n<!-- Semantic: the structure is readable on its own -->\n<article>\n  <h2>Release notes</h2>\n  <p>Version 2 is live.</p>\n</article>`,
      },
      {
        title: 'Landmarks give everyone a map',
        body: 'Screen-reader users often jump between landmarks instead of listening from the top of the page. A header, one main region, a nav for major navigation, and a footer let them reach the content in seconds. Use div and span when you genuinely need a neutral wrapper for styling, not as a default.',
      },
    ],
    pitfalls: [
      'Using section as a fancy div without giving it a heading.',
      'Placing every link in a nav; nav should hold major navigation groups only.',
      'Adding ARIA roles to fix div soup instead of using the native element that already exists.',
    ],
    checks: [
      {
        question: 'You are marking up a standalone blog post that could be syndicated on its own. Which element best describes it?',
        options: ['<div class="post">', '<section>', '<article>', '<aside>'],
        correctIndex: 2,
        explanation: 'article represents a self-contained composition that makes sense independently of the rest of the page.',
      },
      {
        question: 'What is the main accessibility benefit of landmark elements such as main and nav?',
        options: [
          'They make the page load faster.',
          'They let assistive-technology users jump directly between page regions.',
          'They automatically style links as buttons.',
          'They remove the need for headings.',
        ],
        correctIndex: 1,
        explanation: 'Landmarks expose major regions so keyboard and screen-reader users can navigate by region rather than reading everything in order.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 5,
    docs: [
      mdnGuide('Glossary/Semantics', 'Semantics'),
      { label: 'W3C WAI · Page structure tutorial', href: 'https://www.w3.org/WAI/tutorials/page-structure/' },
      HTML_STANDARD,
    ],
  },

  accessibility: {
    bigIdea:
      'Accessibility means building pages that work for people with different abilities and situations: keyboard-only users, screen-reader users, people with low vision, and anyone on a slow connection. Good HTML does most of the work before ARIA is needed.',
    analogy:
      'Automatic doors and ramps are built for wheelchair users, but they also help people pushing prams, carrying suitcases, or walking with a sprain. Accessible design makes the experience better for everyone.',
    tryIt:
      'Press Tab repeatedly in the preview area to check that every interactive control can be reached, then open the Playground and run the starter accessibility checks on the code.',
    keyTerms: [
      { term: 'WCAG', plain: 'The Web Content Accessibility Guidelines; WCAG 2.2 AA is the common target.' },
      { term: 'Screen reader', plain: 'Software that reads page content and controls aloud for blind or low-vision users.' },
      { term: 'Keyboard focus', plain: 'The control that currently receives keyboard input, shown by a focus ring.' },
      { term: 'Alt text', plain: 'A short text alternative for an image.' },
      { term: 'ARIA', plain: 'Attributes that add accessible names, roles, or states when native HTML is not enough.' },
    ],
    objectives: [
      'Describe the four WCAG principles: perceivable, operable, understandable, and robust.',
      'Prefer native HTML controls and labels before reaching for ARIA.',
      'Write useful alt text and check that interactive controls are keyboard reachable.',
    ],
    sections: [
      {
        title: 'Start with native HTML',
        body: 'A real button is focusable, responds to Enter and Space, and announces its role automatically. A div with a click handler does none of that unless you rebuild it with tabindex, key handlers, and ARIA — and it is easy to get wrong. Native elements plus a correctly associated label solve most form accessibility in one line.',
        code: `<!-- Accessible image: describe its purpose, not "image" -->\n<img src="chart.png" alt="Monthly revenue rose 20% from May to June">\n\n<!-- Accessible form control -->\n<label for="email">Email address</label>\n<input id="email" name="email" type="email" autocomplete="email">`,
      },
      {
        title: 'The four WCAG principles',
        body: 'Perceivable means information is available through sight, sound, or touch — for example, captions or alt text. Operable means everything works by keyboard. Understandable means labels and messages are clear and predictable. Robust means markup is valid enough to work with current and future assistive technology.',
      },
      {
        title: 'When ARIA is needed',
        body: 'ARIA is for gaps native HTML cannot fill, such as marking which tab is selected or which menu is expanded. The first rule of ARIA is not to use ARIA if a native HTML element already does the job. When you do use it, test with a keyboard and a screen reader rather than assuming an attribute works.',
      },
    ],
    pitfalls: [
      'Writing alt="image" or alt="photo" instead of describing what the image conveys.',
      'Using placeholder text as the only label; it disappears as soon as the user types.',
      'Removing focus outlines with outline: none and giving keyboard users no visible indicator.',
      'Building clickable divs instead of buttons and links.',
    ],
    checks: [
      {
        question: 'Which markup gives a form field the most reliable accessible name?',
        options: [
          'A placeholder alone',
          'A <label for="email"> tied to an input with id="email"',
          'A nearby paragraph that mentions email',
          'An aria-label on a wrapping div',
        ],
        correctIndex: 1,
        explanation: 'A programmatically associated label is announced by screen readers, stays visible after typing, and enlarges the click target.',
      },
      {
        question: 'Why is a native <button> usually better than <div role="button" tabindex="0">?',
        options: [
          'It is always smaller in file size.',
          'It automatically supports keyboard activation and focus behaviour.',
          'It cannot be styled with CSS.',
          'It adds a gradient background.',
        ],
        correctIndex: 1,
        explanation: 'Native buttons are focusable and activate with Enter and Space without extra JavaScript, reducing the chance of keyboard bugs.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 7,
    docs: [
      WCAG_22,
      WAI_TUTORIALS,
      mdnGuide('Web/Accessibility/ARIA', 'ARIA'),
      mdnGuide('Learn_web_development/Core/Accessibility', 'Accessibility'),
    ],
  },

  html: {
    bigIdea:
      'The html element is the root container of the whole document: every other element lives inside it. Its lang attribute tells browsers, search engines, and screen readers which language the page is written in.',
    analogy:
      'If a document were a house, html would be the building itself — head is the utility room of settings and body is the rooms people walk through.',
    tryIt:
      'Change lang="en" to lang="fr" in the sandbox. Nothing looks different, which is the point: the attribute exists for translation tools, hyphenation, and screen-reader pronunciation.',
    keyTerms: [
      { term: 'Root element', plain: 'The single top-level element that contains every other element.' },
      { term: 'lang attribute', plain: 'A language code such as en, fr, or en-IN on the html element.' },
      { term: 'Document tree', plain: 'All elements viewed as a family tree of parents and children.' },
    ],
    objectives: [
      'Write the basic skeleton of an HTML document.',
      'Set the page language with the lang attribute.',
      'Explain why the html element must appear exactly once.',
    ],
    sections: [
      {
        title: 'The root of every page',
        body: 'An HTML document has one html element containing two children: a head for metadata and a body for visible content. Browsers will repair missing tags if you forget them, but writing the full skeleton keeps documents predictable and avoids quirks.',
        code: `<!DOCTYPE html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8">\n    <title>My first page</title>\n  </head>\n  <body>\n    <h1>Hello world</h1>\n  </body>\n</html>`,
      },
      {
        title: 'Why lang matters',
        body: 'Screen readers use lang to choose the right pronunciation rules — an English voice reading French text is hard to understand. Search engines use it for language targeting, and browsers use it for spell-checking and hyphenation. If one paragraph switches language, put lang on that element too.',
        code: `<html lang="en">\n  ...\n  <p>In French, “bonjour” is a greeting.</p>\n  <p lang="fr">Bonjour, comment allez-vous ?</p>\n</html>`,
      },
    ],
    pitfalls: [
      'Omitting the lang attribute, leaving screen readers to guess the language.',
      'Nesting a second html or body element inside the page.',
      'Writing an invalid language code such as lang="english" instead of lang="en".',
    ],
    checks: [
      {
        question: 'Which attribute on <html> helps a screen reader pronounce the page correctly?',
        options: ['dir', 'lang', 'charset', 'title'],
        correctIndex: 1,
        explanation: 'lang declares the document language, so screen readers can choose the appropriate voice and pronunciation rules.',
      },
      {
        question: 'How many html elements should a normal HTML document contain?',
        options: ['Exactly one', 'One per section', 'At least two — one for head and one for body', 'As many as needed'],
        correctIndex: 0,
        explanation: 'html is the single root element; head and body are its two children.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/html', '<html>'), { label: 'W3C WAI · Language tutorial', href: 'https://www.w3.org/WAI/tutorials/page-structure/language/' }, HTML_STANDARD],
  },

  head: {
    bigIdea:
      'The head element holds information about the page rather than content people read on the page: its title, character encoding, viewport settings, stylesheets, and scripts. It is the instruction sheet the browser reads before drawing anything.',
    analogy:
      'A parcel’s shipping label does not change what is inside the box, but it tells the carrier where the parcel goes and how to handle it.',
    tryIt:
      'Remove the viewport meta tag from a page in the Playground, then imagine the page on a phone: mobile browsers zoom out and shrink text. Put it back to let the page use the device width.',
    keyTerms: [
      { term: 'Metadata', plain: 'Data that describes the document instead of being displayed in it.' },
      { term: 'charset', plain: 'The character encoding; UTF-8 covers virtually every language and symbol.' },
      { term: 'Viewport', plain: 'The visible area of the page on the device.' },
    ],
    objectives: [
      'List the essential elements that belong in head.',
      'Order charset, viewport, title, styles, and scripts correctly.',
      'Recognise content that belongs in body instead of head.',
    ],
    sections: [
      {
        title: 'What belongs in the head',
        body: 'Every page needs a character encoding declaration, a viewport declaration for mobile, and a descriptive title. Stylesheets and scripts also live in head unless they intentionally belong at the end of body. Metadata such as description and Open Graph tags sit here too.',
        code: `<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Pricing — Acme Billing</title>\n  <meta name="description" content="Simple plans for small teams.">\n  <link rel="stylesheet" href="/styles.css">\n</head>`,
      },
      {
        title: 'Order and loading behaviour',
        body: 'Declare charset first so the browser decodes the rest of the document correctly. Next come viewport and title, then stylesheets, then scripts. External scripts block parsing unless they are marked defer or async, so prefer defer for scripts that need the DOM.',
      },
    ],
    pitfalls: [
      'Putting visible text or images in head; browsers move stray content into body.',
      'Forgetting the viewport meta tag, which makes mobile browsers assume a desktop-width page.',
      'Placing render-blocking scripts at the top of head when defer would do.',
    ],
    checks: [
      {
        question: 'Which element belongs inside <head>?',
        options: ['<h1>', '<meta charset="UTF-8">', '<main>', '<footer>'],
        correctIndex: 1,
        explanation: 'meta charset is document metadata and belongs in head; the others are visible content for body.',
      },
      {
        question: 'Why should <meta charset="UTF-8"> appear near the top of head?',
        options: [
          'So stylesheets load faster.',
          'So the browser decodes the rest of the document with the correct character set.',
          'It makes the page searchable.',
          'It fixes layout on mobile.',
        ],
        correctIndex: 1,
        explanation: 'Character encoding must be known early so accented letters, symbols, and non-Latin scripts are decoded correctly.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/head', '<head>'), mdnHtml('Viewport_meta_tag', 'Viewport meta tag'), HTML_STANDARD],
  },

  title: {
    bigIdea:
      'The title element gives every page a short, unique name. It appears in the browser tab, bookmarks, history, and search results, and it is the first thing many people read about your page.',
    analogy:
      'A title is like the label on a file folder: when ten folders are open, the label is how you find the one you want.',
    tryIt:
      'Replace “Document” with “Refund policy — Acme Billing”. Put the most specific words first so the tab and search result still make sense when truncated.',
    keyTerms: [
      { term: 'Document title', plain: 'The text inside the title element in head.' },
      { term: 'Unique title', plain: 'A title that distinguishes this page from every other page on the site.' },
      { term: 'Scannable title', plain: 'A title whose most specific words come first.' },
    ],
    objectives: [
      'Write a unique, descriptive title for each page.',
      'Explain the difference between the title element and an h1 heading.',
      'Order words in a title so it remains useful when shortened.',
    ],
    sections: [
      {
        title: 'Where the title appears',
        body: 'Browsers show it on tabs and window titles, bookmarks store it, and search engines use it as the clickable headline. A good pattern is “Specific page — Site name”, kept under roughly 60 characters so it is not cut off. The title is metadata; the h1 is the visible heading on the page.',
        code: `<title>Refund policy — Acme Billing</title>`,
      },
      {
        title: 'Writing a useful title',
        body: 'Lead with words that identify the page, avoid vague labels such as “Home” or “Page 1”, and keep titles distinct across the site. Avoid keyword stuffing: write for a person scanning ten open tabs, not for a search-engine robot.',
      },
    ],
    pitfalls: [
      'Using the same title on every page of a site.',
      'Leaving the default “Untitled” or “Document” title in place.',
      'Using a title as a substitute for the visible h1 heading.',
    ],
    checks: [
      {
        question: 'Which title is most useful for a page explaining how to reset a password on Acme?',
        options: ['Acme', 'Home', 'Reset your password — Acme', 'Password password account login help'],
        correctIndex: 2,
        explanation: 'It is unique, specific, leads with the task, and stays concise. The others are vague or stuffed with keywords.',
      },
      {
        question: 'Where does the title element belong?',
        options: ['Inside head', 'Inside body', 'Inside main', 'Inside the first h1'],
        correctIndex: 0,
        explanation: 'title is metadata and must be placed inside the head element.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/title', '<title>'), { label: 'WCAG 2.2 · Page Titled (2.4.2)', href: 'https://www.w3.org/WAI/WCAG22/Understanding/page-titled.html' }],
  },

  body: {
    bigIdea:
      'The body element contains everything people see and interact with on the page. A document has exactly one body, and inside it you arrange content into meaningful regions such as a header, main content area, and footer.',
    analogy:
      'If the document were a theatre, head would be the programme notes and backstage controls, while body is the stage where the performance happens.',
    tryIt:
      'Wrap the heading and paragraph in the sandbox inside main, and add a header above it. Notice that the visual result barely changes, but the structure becomes navigable.',
    keyTerms: [
      { term: 'Visible content', plain: 'Headings, paragraphs, images, forms, and controls shown in the browser window.' },
      { term: 'Landmark regions', plain: 'Major labelled areas like header, nav, main, and footer.' },
      { term: 'DOM', plain: 'The browser’s live tree of elements built from your HTML.' },
    ],
    objectives: [
      'Place all visible page content inside body.',
      'Organise body content with landmarks and a logical heading order.',
      'Avoid duplicate body elements and misplaced metadata.',
    ],
    sections: [
      {
        title: 'The visible document',
        body: 'Everything rendered in the browser viewport lives in body. Scripts and styles may appear here too, but they do not display. A clean body starts with a header, contains one main region for the page’s unique content, and ends with a footer.',
        code: `<body>\n  <header>\n    <h1>Acme Billing</h1>\n  </header>\n  <main>\n    <p>Welcome to your billing dashboard.</p>\n  </main>\n  <footer>\n    <p>© 2026 Acme</p>\n  </footer>\n</body>`,
      },
      {
        title: 'Structure inside body starts with landmarks',
        body: 'Browsers and assistive technology use header, nav, main, and footer to let people jump around. Keep one main element per page and put the content that is unique to that page inside it. Repeated site navigation belongs in header or nav, not in main.',
      },
    ],
    pitfalls: [
      'Placing a second body element inside the page.',
      'Putting site navigation and repeated headers inside main.',
      'Using multiple main elements on one page, which leaves assistive technology unsure where the primary content is.',
    ],
    checks: [
      {
        question: 'Which element should contain the page’s unique primary content?',
        options: ['<header>', '<main>', '<footer>', '<aside>'],
        correctIndex: 1,
        explanation: 'main holds the dominant content unique to the page, excluding repeated headers, sidebars, and footers.',
      },
      {
        question: 'Where should a visible page heading be placed?',
        options: ['Inside head', 'Inside body, usually within header or main', 'Inside the title element', 'Outside the html element'],
        correctIndex: 1,
        explanation: 'Headings are visible content, so they belong in body; head contains metadata such as the title.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/body', '<body>'), { label: 'W3C WAI · Page structure tutorial', href: 'https://www.w3.org/WAI/tutorials/page-structure/' }, HTML_STANDARD],
  },
};

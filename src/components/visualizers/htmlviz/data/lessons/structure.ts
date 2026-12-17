import {
  HTML_STANDARD,
  WAI_TUTORIALS,
  mdnHtml,
  type HtmlLesson,
} from './types';

export const STRUCTURE_LESSONS: Record<string, HtmlLesson> = {
  div: {
    bigIdea:
      'The div element is a generic block container with no built-in meaning. It is useful for grouping elements when you need a styling or scripting hook and no semantic element describes the group.',
    analogy:
      'A plain cardboard box with no label: handy for holding things together, but useless if someone else needs to know what is inside.',
    tryIt:
      'In the sandbox, swap the outer div for an article or section. The visuals stay the same, but the document structure becomes meaningful.',
    keyTerms: [
      { term: 'Generic container', plain: 'An element that carries no semantic meaning of its own.' },
      { term: 'Block-level', plain: 'Starts on a new line and takes up the available width by default.' },
      { term: 'Div soup', plain: 'Pages built almost entirely from nested divs with no meaningful structure.' },
    ],
    objectives: [
      'Use div only when a grouping element has no more specific meaning.',
      'Recognise when header, main, section, article, or nav should replace a div.',
      'Keep nested divs shallow enough to read and maintain.',
    ],
    sections: [
      {
        title: 'When div is the right tool',
        body: 'Reach for div when you need a neutral wrapper for CSS Grid or Flexbox, a themed container, or a JavaScript target such as a chart mount point. A div says nothing about its content, which is fine when its only job is layout. Give it a meaningful class name so the purpose is clear.',
        code: `<div class="pricing-grid">\n  <article class="plan">…</article>\n  <article class="plan">…</article>\n</div>`,
      },
      {
        title: 'Avoiding div soup',
        body: 'Before writing a div, ask what the content is: navigation? use nav; a standalone post? article; the main content? main; a thematic block? section with a heading. Replacing generic divs with semantic elements improves screen-reader navigation and search understanding without changing the visual design.',
      },
    ],
    pitfalls: [
      'Building entire pages from nested divs when semantic landmarks fit.',
      'Using div as a clickable button instead of a real button element.',
      'Nesting divs many levels deep for decoration, making styles fragile.',
    ],
    checks: [
      {
        question: 'When is a <div> the best choice?',
        options: [
          'For the page’s primary navigation',
          'For a self-contained blog post',
          'As a layout wrapper around a grid of plan cards',
          'For the main content region',
        ],
        correctIndex: 2,
        explanation: 'A layout-only wrapper has no more specific semantic element, so div is appropriate. The others map to nav, article, and main.',
      },
      {
        question: 'What does “div soup” describe?',
        options: [
          'A page styled with too many colours',
          'A page built from many nested divs with little or no semantic structure',
          'A navigation menu with too many links',
          'A form with too many inputs',
        ],
        correctIndex: 1,
        explanation: 'Div soup is the habit of using generic divs for every structure, leaving assistive technology and maintainers without meaning.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/div', '<div>'), WAI_TUTORIALS, HTML_STANDARD],
  },

  span: {
    bigIdea:
      'The span element is a generic inline container. It lets you select and style a small piece of text inside a sentence without starting a new line or adding meaning.',
    analogy:
      'A strip of highlighter over one word inside a sentence: the sentence keeps flowing, but that word is now easy to target.',
    tryIt:
      'Wrap a single word in span and give it a class in the sandbox. Then try wrapping a whole paragraph in span and see why div or p fits better.',
    keyTerms: [
      { term: 'Inline container', plain: 'An element that sits inside the flow of text without breaking the line.' },
      { term: 'Styling hook', plain: 'A class or attribute used to apply CSS or JavaScript to part of the content.' },
      { term: 'Phrasing content', plain: 'Text and inline elements that flow within a line.' },
    ],
    objectives: [
      'Use span to target part of a sentence for styling or scripting.',
      'Choose strong, em, code, or a link instead when the text has meaning.',
      'Avoid spans as substitutes for block containers or buttons.',
    ],
    sections: [
      {
        title: 'Targeting part of a line',
        body: 'span is invisible until you style it. Common uses include colouring a status word, wrapping an icon next to a label, or letting JavaScript update a count inside a sentence. Keep the class names descriptive so the purpose is obvious.',
        code: `<p>Status: <span class="status status--live">Live now</span></p>\n<p>You have <span id="unread-count">3</span> unread messages.</p>`,
      },
      {
        title: 'Meaningful inline elements come first',
        body: 'If the text is important, use strong; if it is stressed, use em; if it is code, use code; if it is a link, use a. span should not be used to simulate a button or block layout. A span containing a click handler is especially problematic because it is not focusable or announced as a control.',
      },
    ],
    pitfalls: [
      'Using span as a fake button with an onClick handler.',
      'Choosing span for important text instead of strong or em.',
      'Placing block elements such as div inside span, which creates invalid nesting.',
    ],
    checks: [
      {
        question: 'Which task is the best fit for <span>?',
        options: [
          'Making a sentence bold to show it is a warning',
          'Highlighting a user’s name inside a sentence with a CSS class',
          'Creating a clickable button',
          'Defining the main content of the page',
        ],
        correctIndex: 1,
        explanation: 'span is a neutral inline styling hook. Warnings use strong, controls use button, and main content uses main.',
      },
      {
        question: 'Which element is valid inside a <span>?',
        options: ['<div>', '<section>', '<strong>', '<main>'],
        correctIndex: 2,
        explanation: 'span accepts phrasing content such as strong. Block elements like div, section, and main cannot be nested inside it.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/span', '<span>'), HTML_STANDARD],
  },

  header: {
    bigIdea:
      'The header element introduces a page or a section: it typically holds a logo, heading, search box, or introductory text. A page can have several headers, one for the page itself and one inside each article or section.',
    analogy:
      'The masthead of a newspaper for the whole page, or the title strip at the top of a chapter for a section.',
    tryIt:
      'Add a header around the h1 in the sandbox, then place a second header inside an article below it. Both are valid because each introduces its own container.',
    keyTerms: [
      { term: 'Introductory content', plain: 'A heading, logo, strapline, or summary that opens a page or section.' },
      { term: 'Banner landmark', plain: 'The role exposed when a header is not nested inside article, aside, main, nav, or section.' },
      { term: 'Sectioning content', plain: 'Elements such as article, section, and aside that create their own header scope.' },
    ],
    objectives: [
      'Place a header around introductory content for a page or section.',
      'Use multiple headers correctly inside distinct articles or sections.',
      'Avoid putting a header around unrelated content just to create a top bar.',
    ],
    sections: [
      {
        title: 'Opening a page or a section',
        body: 'A header introduces what follows. At the top level it usually contains the site name, the page heading, and perhaps primary navigation. Inside an article it might contain the article title, author, and publication date. Headers are not limited to the visual top of the screen.',
        code: `<header>\n  <h1>Acme Billing</h1>\n  <p>Simple plans for small teams.</p>\n</header>\n\n<article>\n  <header>\n    <h2>New usage alerts</h2>\n    <p>Published <time datetime="2026-12-17">17 December 2026</time></p>\n  </header>\n  <p>You can now set a monthly spend cap.</p>\n</article>`,
      },
      {
        title: 'One page header, many section headers',
        body: 'A header that sits directly inside body is exposed as a banner landmark for the whole page. When nested inside article, section, aside, main, or nav, it introduces that smaller region instead. This lets every card or post have its own title block without creating duplicate page-level banners.',
      },
    ],
    pitfalls: [
      'Using header for a random horizontal strip that is not introductory content.',
      'Wrapping the entire page content in header and leaving nothing for main.',
      'Forgetting that a header nested inside main is not a banner landmark, which is correct for page sections.',
    ],
    checks: [
      {
        question: 'Which element can correctly contain a page-level header and a separate article header?',
        options: [
          'Only one header is allowed per page.',
          'Yes — each article or section can have its own header.',
          'Only if both headers use h1.',
          'Headers are only allowed inside main.',
        ],
        correctIndex: 1,
        explanation: 'header can introduce the page and also individual articles or sections, each in its own scope.',
      },
      {
        question: 'What kind of content belongs in a header?',
        options: [
          'The page footer links',
          'Introductory content such as a heading, logo, or summary',
          'Arbitrary paragraphs from the middle of an article',
          'A table of numerical data',
        ],
        correctIndex: 1,
        explanation: 'header is for introductory content or navigational aids that open a page or section.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/header', '<header>'), WAI_TUTORIALS, HTML_STANDARD],
  },

  nav: {
    bigIdea:
      'The nav element marks a major group of navigation links, such as the site menu, a table of contents, or pagination. It tells assistive technology that this block is a navigation landmark.',
    analogy:
      'A signpost at a crossroads: it points to the main destinations. Small inline links inside a paragraph are just directions mentioned in conversation, not signposts.',
    tryIt:
      'Wrap the two links in the sandbox inside nav and give it aria-label="Primary". Then add a second nav for footer links with a different label.',
    keyTerms: [
      { term: 'Navigation landmark', plain: 'A page region screen-reader users can jump to directly.' },
      { term: 'aria-label', plain: 'A short name that distinguishes one landmark from another.' },
      { term: 'Link group', plain: 'A collection of related destinations, such as a menu or breadcrumb trail.' },
    ],
    objectives: [
      'Wrap major navigation link groups in nav.',
      'Label multiple nav regions so they can be told apart.',
      'Keep ordinary in-text links out of nav.',
    ],
    sections: [
      {
        title: 'Major navigation only',
        body: 'Use nav for the primary site menu, a sidebar of section links, breadcrumbs, pagination, or a table of contents. Not every group of links needs nav: a sentence with two links, or a list of related articles in a footer column, is usually just a list. A nav should contain a list of links, and the links themselves should have clear text.',
        code: `<nav aria-label="Primary">\n  <ul>\n    <li><a href="/docs">Docs</a></li>\n    <li><a href="/pricing">Pricing</a></li>\n  </ul>\n</nav>`,
      },
      {
        title: 'Labelling multiple nav regions',
        body: 'When a page has more than one nav, give each a short accessible name with aria-label. A screen reader then announces “Primary navigation” and “Footer navigation” instead of two identical “navigation” landmarks. The label should describe the group’s purpose, not its visual position.',
      },
    ],
    pitfalls: [
      'Putting every link on the page inside a nav.',
      'Having two nav landmarks without labels, making them indistinguishable in a landmark list.',
      'Forgetting that nav is for links; do not put a whole header with search and buttons inside it unless they are navigation.',
    ],
    checks: [
      {
        question: 'Which content belongs in a <nav> element?',
        options: [
          'A single inline link inside a paragraph',
          'The site’s primary menu of page links',
          'A list of unrelated contact details',
          'The main article body',
        ],
        correctIndex: 1,
        explanation: 'nav is intended for major blocks of navigation links such as the primary menu.',
      },
      {
        question: 'A page has a primary menu and footer navigation. What should you add?',
        options: [
          'Nothing, since nav is already announced',
          'aria-label on each nav to name its purpose',
          'A second <main> element',
          'role="button" on the links',
        ],
        correctIndex: 1,
        explanation: 'Distinct labels let screen-reader users choose between the two navigation landmarks.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/nav', '<nav>'), { label: 'W3C WAI · Menu tutorial', href: 'https://www.w3.org/WAI/tutorials/menus/' }, HTML_STANDARD],
  },

  main: {
    bigIdea:
      'The main element wraps the primary content of the page — the part that is unique to this page and not repeated site-wide. There should be only one visible main region, and it should not include headers, sidebars, or footers.',
    analogy:
      'The main stage of a theatre: the performance happens here. The lobby signs, programme stall, and cloakroom sit outside it.',
    tryIt:
      'Wrap the heading and paragraphs in the sandbox with main. Add a header above it and a footer below it so the repeated page chrome sits outside.',
    keyTerms: [
      { term: 'Main landmark', plain: 'The accessibility landmark that contains the page’s dominant content.' },
      { term: 'Skip link', plain: 'A link that jumps keyboard users straight to main.' },
      { term: 'Unique content', plain: 'Information specific to this page, not repeated on every page of the site.' },
    ],
    objectives: [
      'Wrap each page’s unique primary content in main.',
      'Exclude repeated site navigation and footers from main.',
      'Connect a skip link to main so keyboard users can bypass navigation.',
    ],
    sections: [
      {
        title: 'The primary content region',
        body: 'main should contain the reason the visitor opened this page: an article, a lesson, a dashboard, a product listing, or a form. Repeated elements such as the site header, primary navigation, cookie banner, and footer belong outside it. Keep exactly one main visible at a time; an inactive dialog or route view might have another hidden main, but not two visible ones.',
        code: `<body>\n  <header>…site header…</header>\n  <main id="main">\n    <h1>Your account</h1>\n    <p>Manage your plan and payment details.</p>\n  </main>\n  <footer>…site footer…</footer>\n</body>`,
      },
      {
        title: 'Skip links and fast access',
        body: 'Pair main with a skip link as the first focusable element on the page. When a keyboard user presses Tab, the skip link appears and jumps focus to main, bypassing a long menu. The id on main is the target of that link, and main is exposed as a landmark for screen-reader users.',
        code: `<a class="skip-link" href="#main">Skip to main content</a>\n<main id="main" tabindex="-1">…</main>`,
      },
    ],
    pitfalls: [
      'Placing the site header, sidebar, or footer inside main.',
      'Using multiple main elements on one page so assistive technology cannot tell which is primary.',
      'Wrapping main around the whole page, including navigation.',
    ],
    checks: [
      {
        question: 'Which part of a page belongs inside <main>?',
        options: [
          'The site-wide navigation bar',
          'The unique article or lesson for this page',
          'The copyright footer',
          'The cookie consent banner shown on every page',
        ],
        correctIndex: 1,
        explanation: 'main contains the dominant content unique to the page; repeated chrome stays outside.',
      },
      {
        question: 'How many visible <main> elements should a page normally have?',
        options: ['One', 'Two — one for header and one for content', 'One per section', 'As many as needed'],
        correctIndex: 0,
        explanation: 'A page should expose a single main landmark for assistive technology and skip links.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/main', '<main>'), { label: 'W3C WAI · Page structure tutorial', href: 'https://www.w3.org/WAI/tutorials/page-structure/' }, HTML_STANDARD],
  },

  footer: {
    bigIdea:
      'The footer element closes a page or a section with information about it: author details, copyright, contact links, or related resources. A page can have several footers, one for the document and one for each article or section.',
    analogy:
      'The closing credits of a film or the small print at the end of a chapter: helpful context once the main content is done.',
    tryIt:
      'Add a footer inside the article in the sandbox with an author name and date, then think about how a second footer at the bottom of the page would differ.',
    keyTerms: [
      { term: 'Footer information', plain: 'Author, copyright, contact, or related links about the nearest page or section.' },
      { term: 'Contentinfo landmark', plain: 'The role exposed when footer is a direct child of body.' },
      { term: 'Sectioning content', plain: 'article, aside, main, nav, and section each give a nested footer its own scope.' },
    ],
    objectives: [
      'Place page-wide information such as copyright and contact links in a footer.',
      'Use nested footers for author or source details inside articles.',
      'Avoid putting primary content or navigation menus inside footer unnecessarily.',
    ],
    sections: [
      {
        title: 'Closing a page or a section',
        body: 'A footer at the end of body typically holds copyright, legal links, contact info, and secondary navigation. A footer inside an article or blockquote can hold the author or source. The element describes the closest ancestor sectioning content, so placement changes its meaning.',
        code: `<footer>\n  <p>© 2026 Acme Billing</p>\n  <nav aria-label="Footer">\n    <a href="/privacy">Privacy</a>\n    <a href="/terms">Terms</a>\n  </nav>\n</footer>`,
      },
      {
        title: 'Footer content should stay secondary',
        body: 'Footers are not a dumping ground for the main call to action or the primary navigation. Keep them for supporting information. If the footer contains a group of links, nav can be nested inside it with its own label. When footer is a direct child of body, browsers expose it as the contentinfo landmark.',
      },
    ],
    pitfalls: [
      'Putting the page’s main content or primary CTA in the footer.',
      'Using multiple body-level footers that both claim to be contentinfo.',
      'Assuming a footer is always visual — it can be placed at the end of any sectioning element.',
    ],
    checks: [
      {
        question: 'Which content is a natural fit for a page footer?',
        options: [
          'The main article text',
          'Copyright notice and privacy links',
          'The page’s h1 heading',
          'The primary navigation menu',
        ],
        correctIndex: 1,
        explanation: 'Footers hold closing information such as copyright, legal links, and contact details.',
      },
      {
        question: 'What is a footer inside an <article> used for?',
        options: [
          'It becomes a second page-level contentinfo landmark',
          'It closes that article with details such as author or date',
          'It is invalid HTML',
          'It replaces the article heading',
        ],
        correctIndex: 1,
        explanation: 'A nested footer describes its nearest sectioning parent, so it can carry article-specific details without creating another page footer.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/footer', '<footer>'), HTML_STANDARD],
  },

  article: {
    bigIdea:
      'The article element marks a self-contained composition that could stand on its own outside the page, such as a blog post, news story, forum reply, product review, or widget. If you could publish it separately and it would still make sense, article is a strong fit.',
    analogy:
      'A magazine tear-out: you can pull the article out and hand it to someone, and it still makes sense on its own.',
    tryIt:
      'Wrap a complete post — heading, date, paragraph — in article in the sandbox. Then add a second article for a related comment to see how they nest cleanly.',
    keyTerms: [
      { term: 'Self-contained content', plain: 'A complete unit that makes sense independently of its surroundings.' },
      { term: 'Composition', plain: 'A distinct piece of content such as a post, story, review, or reply.' },
      { term: 'Nested article', plain: 'An article inside another article, such as a comment on a post.' },
    ],
    objectives: [
      'Identify content that is self-contained enough to use article.',
      'Give each article its own heading and metadata.',
      'Use nested articles for replies or comments attached to a main post.',
    ],
    sections: [
      {
        title: 'Content that stands on its own',
        body: 'An article should still make sense if it were syndicated in an RSS feed or printed alone. Start it with a heading that names the piece, and include any metadata it needs, such as author and publication time. A product card inside a listing is often a valid article too, because each product is a self-contained item.',
        code: `<article>\n  <header>\n    <h2>Why semantic HTML matters</h2>\n    <p>By <span>Priya Shah</span> · <time datetime="2026-12-17">17 Dec 2026</time></p>\n  </header>\n  <p>Meaningful elements help both people and machines understand a page.</p>\n</article>`,
      },
      {
        title: 'Nesting and boundaries',
        body: 'Comments on a blog post can be nested articles inside the main article. That nesting tells assistive technology how the pieces relate. Avoid wrapping an entire page in one article, and avoid using article for layout boxes that are not independent content — a div or section is better there.',
      },
    ],
    pitfalls: [
      'Using article for purely decorative or layout containers.',
      'Creating articles with no heading, so assistive technology cannot identify them in an outline.',
      'Wrapping the whole page in article including the site header and footer.',
    ],
    checks: [
      {
        question: 'Which item best qualifies as an <article>?',
        options: [
          'The site’s navigation menu',
          'A self-contained customer review that could be shown on its own',
          'A decorative background container',
          'The page footer',
        ],
        correctIndex: 1,
        explanation: 'A review is a complete composition that makes sense independently, which is exactly what article represents.',
      },
      {
        question: 'How should a comment on a blog post be marked up?',
        options: [
          'As a second <main>',
          'As an <article> nested inside the main post’s <article>',
          'As an <aside> containing the entire post',
          'As a <header>',
        ],
        correctIndex: 1,
        explanation: 'Each comment is independently meaningful, so nesting an article inside the main article expresses the relationship.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/article', '<article>'), HTML_STANDARD],
  },

  section: {
    bigIdea:
      'The section element groups related content that forms a thematic part of a page, usually with a heading. It is not a generic wrapper: a section should have a clear topic you could name in a table of contents.',
    analogy:
      'A chapter in a book. Every chapter has a title and covers one theme; if a block has no title and no theme, it is just a box, not a chapter.',
    tryIt:
      'Add a heading inside the section in the sandbox and then list what the section covers. If you cannot write a short heading for it, consider using a div instead.',
    keyTerms: [
      { term: 'Thematic grouping', plain: 'A block of content that shares one topic or purpose.' },
      { term: 'Sectioning content', plain: 'Elements like section, article, and aside that start a new heading scope.' },
      { term: 'Accessible name', plain: 'The heading or label that announces what a section is about.' },
    ],
    objectives: [
      'Use section for thematic regions that have a heading.',
      'Tell section apart from div, article, and main.',
      'Recognise when aria-labelledby can connect a section to its heading.',
    ],
    sections: [
      {
        title: 'A heading tells you it is a section',
        body: 'A section is a thematic group of content, typically with a heading. Examples include chapters, tab panels, or groups of related settings. If you remove the heading, a reader would not know what the region is for, so section usually should not exist without one. A section nested inside article is part of that article’s structure, not a new standalone composition.',
        code: `<section aria-labelledby="shipping-heading">\n  <h2 id="shipping-heading">Shipping options</h2>\n  <p>Standard delivery takes 3–5 working days.</p>\n  <p>Express delivery arrives the next working day.</p>\n</section>`,
      },
      {
        title: 'section versus div and article',
        body: 'Use div when you only need a layout wrapper with no thematic meaning. Use article when the block is self-contained and could stand alone. Use section when the block is a named part of a larger whole. Adding a heading is not a reason to use section by itself — a heading can sit directly in main or inside a div if the content is not a distinct thematic unit.',
      },
    ],
    pitfalls: [
      'Using section as a synonym for div without a heading or theme.',
      'Using aria-label on every section instead of a visible heading.',
      'Nesting sections many levels deep, which flattens the heading outline.',
    ],
    checks: [
      {
        question: 'What should a <section> usually contain?',
        options: [
          'A heading that names its topic',
          'A cookie banner',
          'Nothing but images',
          'A second <body> element',
        ],
        correctIndex: 0,
        explanation: 'A section is a thematic grouping and normally starts with a heading so users can identify it.',
      },
      {
        question: 'You need a neutral wrapper around two cards for layout only. What should you use?',
        options: ['<section>', '<article>', '<div>', '<aside>'],
        correctIndex: 2,
        explanation: 'With no thematic meaning or standalone content, a div is the honest choice.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/section', '<section>'), HTML_STANDARD],
  },

  aside: {
    bigIdea:
      'The aside element marks content that is indirectly related to the main content, such as a sidebar, pull quote, glossary note, or related links. It should still make sense if removed from the page.',
    analogy:
      'A margin note beside a textbook paragraph: useful context, but the chapter reads fine without it.',
    tryIt:
      'Add an aside with a short related tip next to the article in the sandbox. Then ask whether the tip is essential to understanding the page — if yes, it belongs in main instead.',
    keyTerms: [
      { term: 'Tangential content', plain: 'Supporting material that is related but not essential to the main point.' },
      { term: 'Complementary landmark', plain: 'The role exposed when aside is a top-level page aside.' },
      { term: 'Pull quote', plain: 'A short highlighted quotation drawn from the main content.' },
    ],
    objectives: [
      'Place secondary, related content in aside without hiding essential information.',
      'Use aria-label or a heading to describe an aside’s purpose.',
      'Distinguish aside from main and section.',
    ],
    sections: [
      {
        title: 'Supporting content, not essential content',
        body: 'An aside is tangentially related to the content around it. Sidebars with related articles, author bios, advert slots, and call-out tips are common examples. When an aside is a direct child of body, it is exposed as a complementary landmark; nested inside an article, it relates specifically to that article. Give it a clear heading or label if its purpose is not obvious.',
        code: `<aside aria-labelledby="tip-heading">\n  <h2 id="tip-heading">Quick tip</h2>\n  <p>Test your page with the keyboard before testing it with a screen reader.</p>\n</aside>`,
      },
      {
        title: 'aside versus main and section',
        body: 'If the information is required to complete the task or understand the page, it belongs in main — not in aside. If it is a thematic part of the main flow, section fits better. Avoid using aside as a generic wrapper for every column in a layout; use div for pure positioning and aside only when the content is genuinely secondary.',
      },
    ],
    pitfalls: [
      'Putting critical instructions or warnings inside aside where users may skip them.',
      'Wrapping every sidebar column in aside even when the column holds primary content.',
      'Creating several body-level asides without labels so their landmarks are indistinguishable.',
    ],
    checks: [
      {
        question: 'Which content is a good fit for <aside>?',
        options: [
          'The main steps of a tutorial',
          'A short “related reading” list next to an article',
          'The page’s h1 heading',
          'A checkout form the user must complete',
        ],
        correctIndex: 1,
        explanation: 'Related reading is tangential and optional, which is exactly what aside represents.',
      },
      {
        question: 'Where should essential instructions for a task go?',
        options: [
          'In a visually hidden aside',
          'In a page-wide aside far from the task',
          'In main, close to the task',
          'Only in a tooltip on an icon',
        ],
        correctIndex: 2,
        explanation: 'Information required to understand or complete the task belongs in the main content, not in a tangential aside.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/aside', '<aside>'), HTML_STANDARD],
  },
};

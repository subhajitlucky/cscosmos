import {
  HTML_STANDARD,
  mdnHtml,
  type HtmlLesson,
} from './types';

export const TEXT_LESSONS: Record<string, HtmlLesson> = {
  h1: {
    bigIdea:
      'Headings h1 through h6 describe the structure of a page: h1 is the main title, h2 marks major sections, and h3 marks subsections. People and screen readers skim headings to understand what a page contains.',
    analogy:
      'A newspaper uses one big front-page headline, then smaller section titles and subheadings. The sizes reflect a hierarchy of ideas, not decoration.',
    tryIt:
      'Add an h2 under the h1 in the sandbox, then an h3 beneath that. Notice that the outline makes sense even before you add any styling.',
    keyTerms: [
      { term: 'Heading level', plain: 'The number in h1–h6 that shows rank in the outline.' },
      { term: 'h1', plain: 'The most important heading, usually naming the page or main topic.' },
      { term: 'Heading outline', plain: 'The nested list of headings screen readers can jump between.' },
    ],
    objectives: [
      'Give each page one clear h1 that names its main topic.',
      'Nest headings in order instead of skipping levels for visual size.',
      'Explain how screen-reader users navigate by headings.',
    ],
    sections: [
      {
        title: 'One main heading, then a logical outline',
        body: 'Start with an h1 that describes the page, then use h2 for the main sections and h3 for subsections inside them. Never choose h4 because it happens to look smaller — pick the level that matches the structure, then style it with CSS. Browsers and assistive technology rely on the order, not the font size.',
        code: `<h1>Getting started with HTML</h1>\n<h2>Elements and tags</h2>\n<h3>Attributes</h3>\n<h2>Document structure</h2>`,
      },
      {
        title: 'Headings are navigation',
        body: 'Many screen-reader users open a list of headings and jump straight to the section they need. When headings are missing or out of order, that shortcut disappears. Use real heading elements instead of bold paragraphs so the structure is programmatically available.',
      },
    ],
    pitfalls: [
      'Choosing heading levels by appearance instead of hierarchy, skipping from h1 to h4.',
      'Using <div class="title"> or <p><strong> as a fake heading.',
      'Having several unrelated h1 elements that compete to describe the page.',
    ],
    checks: [
      {
        question: 'A page has an <h1>, then wants a sub-subsection. Which heading level comes next in a clean outline?',
        options: ['<h4>', '<h2>', '<h3>', 'Another <h1>'],
        correctIndex: 2,
        explanation: 'Outline levels should descend step by step: h1, then h2, then h3 for a subsection inside the h2.',
      },
      {
        question: 'Why should you avoid picking <h4> just because you want smaller text?',
        options: [
          'h4 is deprecated.',
          'Heading levels describe hierarchy, while CSS controls size.',
          'Screen readers ignore h4.',
          'h4 cannot contain links.',
        ],
        correctIndex: 1,
        explanation: 'Use the heading level that matches the content outline and use CSS for visual size, so navigation stays logical.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/Heading_Elements', 'Heading elements'), { label: 'W3C WAI · Headings tutorial', href: 'https://www.w3.org/WAI/tutorials/page-structure/headings/' }, HTML_STANDARD],
  },

  p: {
    bigIdea:
      'The p element marks a paragraph of prose. Each paragraph is a block of text that belongs together, and browsers add space above and below it automatically.',
    analogy:
      'Paragraphs are the breathing pauses in a page of writing. A wall of text with no breaks is hard to read, while clear paragraphs let the eye rest.',
    tryIt:
      'Split the single long paragraph in the sandbox into two shorter p elements. Notice how the spacing appears without adding any line breaks or empty paragraphs.',
    keyTerms: [
      { term: 'Block-level element', plain: 'An element that starts on a new line and takes the available width.' },
      { term: 'Paragraph', plain: 'A self-contained run of prose that usually makes one point.' },
      { term: 'Whitespace collapsing', plain: 'Browsers turn runs of spaces and newlines in source code into one space.' },
    ],
    objectives: [
      'Wrap each distinct block of prose in its own p element.',
      'Use CSS margins rather than br or empty paragraphs for vertical spacing.',
      'Recognise which elements can validly sit inside a paragraph.',
    ],
    sections: [
      {
        title: 'Paragraphs structure text',
        body: 'Use one p per idea or speaking turn. Browsers collapse extra spaces and line breaks in your source, so pressing Enter inside a p does not create a visible break on the page. That is intentional: the text reflows to fit any screen width.',
        code: `<p>HTML describes the meaning of content.</p>\n<p>CSS controls how that content looks.</p>`,
      },
      {
        title: 'Spacing belongs in CSS',
        body: 'If paragraphs feel too close or too far apart, adjust margin on p in CSS. Avoid <br><br> or <p>&nbsp;</p> as spacing hacks: they pollute the document with meaningless elements and break down when the design changes. Paragraphs may contain only phrasing content, so do not nest a div, section, or another p inside one.',
      },
    ],
    pitfalls: [
      'Using <br><br> between paragraphs instead of separate p elements.',
      'Using an empty <p>&nbsp;</p> to create vertical space.',
      'Nesting block elements like <div> inside a p; the browser silently closes the paragraph early.',
    ],
    checks: [
      {
        question: 'What is the best way to create space between two paragraphs?',
        options: [
          'Add several <br> tags between them.',
          'Insert an empty <p>&nbsp;</p>.',
          'Use two <p> elements and adjust their margin in CSS.',
          'Put both blocks in one <p> with spaces.',
        ],
        correctIndex: 2,
        explanation: 'Separate paragraphs express the meaning; CSS margin controls the visual spacing.',
      },
      {
        question: 'What happens if you write <p>Hello <div>world</div></p>?',
        options: [
          'The div becomes part of the paragraph.',
          'The browser automatically closes the p before the div, producing unexpected structure.',
          'Nothing — it is valid HTML.',
          'The page fails to load.',
        ],
        correctIndex: 1,
        explanation: 'A p can only contain phrasing content. When the parser meets a block element like div, it closes the paragraph first.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/p', '<p>'), HTML_STANDARD],
  },

  br: {
    bigIdea:
      'The br element inserts a single line break inside text where the break is part of the content itself, such as a postal address or a poem. It is not a tool for spacing paragraphs apart.',
    analogy:
      'A line break is pressing Enter at the end of a line on an envelope: “12 Park Road” then “Leeds” then “LS1 4AB”. Each line is meaningful.',
    tryIt:
      'Replace the two br tags between the paragraphs in the sandbox with separate p elements. The page still has a break, but now the meaning is correct.',
    keyTerms: [
      { term: 'Void element', plain: 'An element with no closing tag, such as br, hr, img, or input.' },
      { term: 'Line break', plain: 'A forced move to the next line inside the same block of text.' },
      { term: 'Phrasing content', plain: 'Inline elements and text that can appear inside a paragraph.' },
    ],
    objectives: [
      'Recognise br as a void element that needs no closing tag.',
      'Use br only when the line break is meaningful to the content.',
      'Replace br-based layout spacing with paragraphs and CSS.',
    ],
    sections: [
      {
        title: 'When a line break is content',
        body: 'Addresses, song lyrics, and poems lose meaning if they reflow into one line, so br is appropriate there. In those cases add a class and style the line height for readability. A single br can also separate a signature from a message inside the same paragraph.',
        code: `<p class="address">\n  12 Park Road<br>\n  Leeds<br>\n  LS1 4AB\n</p>`,
      },
      {
        title: 'br is not a spacing tool',
        body: 'When the break separates two different thoughts, use two p elements. When you simply want a bigger gap, use margin in CSS. Stacks of <br><br><br> are a classic sign that structure or styling is doing the wrong job, and they behave differently across font sizes and screen readers.',
      },
    ],
    pitfalls: [
      'Using several <br> tags in a row to create vertical space.',
      'Using br between paragraphs instead of closing one p and opening another.',
      'Adding a closing </br> tag, which is invalid; br is a void element.',
    ],
    checks: [
      {
        question: 'Which situation is the most appropriate use of <br>?',
        options: [
          'Adding space between two paragraphs',
          'Formatting the lines of a postal address',
          'Making a heading wrap on small screens',
          'Creating a bulleted list',
        ],
        correctIndex: 1,
        explanation: 'br is for line breaks that are part of the content, such as address lines or poetry. Everything else belongs in CSS or separate blocks.',
      },
      {
        question: 'Which markup is valid?',
        options: ['<br></br>', '<br />', 'Both are common; HTML treats br as a void element', '<break>'],
        correctIndex: 2,
        explanation: 'br is a void element. HTML accepts both <br> and the XHTML-style <br />, though <br> is the standard HTML form.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/br', '<br>'), HTML_STANDARD],
  },

  hr: {
    bigIdea:
      'The hr element marks a thematic break between paragraphs — a shift to a new topic or scene. Browsers draw it as a horizontal line by default, but its real job is to describe a change in meaning.',
    analogy:
      'Think of the short divider between scenes in a novel. It tells the reader “we are moving somewhere new” without needing a chapter title.',
    tryIt:
      'Place an hr between the two paragraphs in the sandbox, then remove it and compare. The line separates ideas; it is not just decoration.',
    keyTerms: [
      { term: 'Thematic break', plain: 'A boundary between sections that signals a change of topic.' },
      { term: 'Void element', plain: 'An element with no closing tag.' },
      { term: 'Separator role', plain: 'The accessibility role browsers expose for an hr.' },
    ],
    objectives: [
      'Use hr to mark a genuine thematic shift between blocks of content.',
      'Restyle hr with CSS borders without changing its meaning.',
      'Avoid using hr simply to add whitespace.',
    ],
    sections: [
      {
        title: 'A change of topic',
        body: 'Place hr between two paragraphs or scenes that belong to the same page but discuss different things. Assistive technology exposes it as a separator, so screen-reader users hear that a boundary was crossed. If the content deserves a heading, use a heading and a new section instead.',
        code: `<p>The first release focused on speed.</p>\n<hr>\n<p>The second release focused on accessibility.</p>`,
      },
      {
        title: 'Styling a thematic break',
        body: 'The default hr looks different in every browser because it is drawn with a border. Style it consistently with border: 0 and border-top, and give it a sensible margin. It stays a semantic break no matter how it looks.',
        code: `hr {\n  border: 0;\n  border-top: 1px solid #d1d5db;\n  margin: 2rem 0;\n}`,
      },
    ],
    pitfalls: [
      'Using hr purely to create blank space between elements.',
      'Adding several hr elements as decoration.',
      'Using hr as a replacement for a heading when a new section begins.',
    ],
    checks: [
      {
        question: 'What does <hr> mean semantically?',
        options: ['Draw a decorative line', 'Insert a blank line', 'A thematic break between topics', 'Start a new page'],
        correctIndex: 2,
        explanation: 'hr represents a paragraph-level thematic break; the line is just its default presentation.',
      },
      {
        question: 'You need more vertical space between a heading and a paragraph. What should you use?',
        options: ['An <hr> element', 'Several <br> tags', 'CSS margin', 'An empty paragraph'],
        correctIndex: 2,
        explanation: 'Pure visual spacing belongs in CSS. hr and br carry semantic meaning that would be wrong here.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/hr', '<hr>'), HTML_STANDARD],
  },

  strong: {
    bigIdea:
      'The strong element marks text that is genuinely important, serious, or urgent. Browsers make it bold by default, but the meaning — importance — is what matters to screen readers and search tools.',
    analogy:
      'In a spoken announcement, strong is the raised voice saying “this part matters”. Bold is how that emphasis looks on the page.',
    tryIt:
      'Wrap “Do not share this code” in strong inside the sandbox, then compare it with wrapping the same words in b. The rendering looks the same; the meaning does not.',
    keyTerms: [
      { term: 'Strong importance', plain: 'Content that is more important than its surroundings, such as warnings.' },
      { term: 'Phrasing content', plain: 'Inline content permitted inside paragraphs and headings.' },
      { term: 'Semantic emphasis', plain: 'Meaning conveyed by the tag, not only by its visual style.' },
    ],
    objectives: [
      'Use strong for important words, warnings, and key instructions.',
      'Explain the difference between strong and b.',
      'Keep emphasis meaningful instead of bolding entire blocks of text.',
    ],
    sections: [
      {
        title: 'Importance, not just bold',
        body: 'Use strong around the words that would be stressed if the sentence were read aloud with urgency. A warning label, a required field note, or a critical step are good candidates. If the text is merely a keyword or lead-in that you want to stand out visually, b or a CSS class is more accurate.',
        code: `<p><strong>Warning:</strong> changing this setting signs out every device.</p>\n<p>Use the <strong>Save draft</strong> button to keep your work.</p>`,
      },
      {
        title: 'strong versus b',
        body: 'Both render bold in a default browser stylesheet. The difference is semantics: strong means “this matters”, while b means “draw attention here without implying extra importance”. Screen readers may change voice for strong, and translation tools may treat it as emphasis.',
      },
    ],
    pitfalls: [
      'Wrapping whole paragraphs in strong so everything shouts and nothing stands out.',
      'Using b for warnings or required notes where importance matters.',
      'Relying on bold alone for critical instructions without clear wording.',
    ],
    checks: [
      {
        question: 'Which element best marks a serious warning inside a paragraph?',
        options: ['<b>', '<strong>', '<em>', '<code>'],
        correctIndex: 1,
        explanation: 'strong conveys strong importance, which matches a warning and may be announced with emphasis by assistive technology.',
      },
      {
        question: 'What is the main difference between <strong> and <b>?',
        options: [
          'strong adds a line break; b does not.',
          'They look different in every browser.',
          'strong conveys importance; b only draws visual attention.',
          'b is announced by screen readers; strong is ignored.',
        ],
        correctIndex: 2,
        explanation: 'They usually render the same, but strong carries semantic importance, while b is a stylistic offset with no extra meaning.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/strong', '<strong>'), HTML_STANDARD],
  },

  em: {
    bigIdea:
      'The em element marks stress emphasis: words whose emphasis changes the meaning of the sentence. Browsers show it in italics, and screen readers may stress it when speaking.',
    analogy:
      'Try saying “I never said she took the book” five times, stressing a different word each time. The words stay the same, but the meaning shifts completely.',
    tryIt:
      'Move the em tag to a different word in the sandbox sentence and read each version aloud. Notice how stress changes what the sentence implies.',
    keyTerms: [
      { term: 'Stress emphasis', plain: 'Emphasis that alters the meaning or intonation of a sentence.' },
      { term: 'Phrasing content', plain: 'Inline content allowed inside paragraphs.' },
      { term: 'Spoken stress', plain: 'The vocal emphasis a screen reader may apply to em.' },
    ],
    objectives: [
      'Use em to mark spoken stress that changes a sentence’s meaning.',
      'Distinguish em from i and from CSS italics.',
      'Nest em sparingly to show stronger emphasis.',
    ],
    sections: [
      {
        title: 'Stress changes meaning',
        body: 'Place em around the word the speaker would stress, not around the whole sentence. “I <em>never</em> said she took it” means the denial is about the act of saying; “I never said <em>she</em> took it” points at a different person. That is why em is useful for quotes, corrections, and contrast.',
        code: `<p>I <em>never</em> said she took the book.</p>\n<p>The deadline is <em>Friday</em>, not Thursday.</p>`,
      },
      {
        title: 'em versus i',
        body: 'i marks an alternate voice or mood — a technical term, a ship name, a foreign word, or an inner thought — without adding stress. Use em when the word would be emphasised in speech, and use CSS font-style when italics are purely visual.',
      },
    ],
    pitfalls: [
      'Using em to italicise titles or foreign words where i or no tag is more appropriate.',
      'Emphasising entire sentences or paragraphs.',
      'Using multiple nested em elements when a single emphasis would read better.',
    ],
    checks: [
      {
        question: 'Which tag should mark the stressed word in “The exam is on Tuesday, not Monday”?',
        options: ['<strong> around the whole sentence', '<em> around “Tuesday”', '<i> around “Monday”', '<b> around “exam”'],
        correctIndex: 1,
        explanation: 'The contrast hinges on which day it is, so em on “Tuesday” captures the stress emphasis.',
      },
      {
        question: 'When is <i> the better choice than <em>?',
        options: [
          'When you want to shout a warning.',
          'When you mark a foreign phrase or technical term in an alternate voice.',
          'Whenever you want bold text.',
          'When creating a button label.',
        ],
        correctIndex: 1,
        explanation: 'i is for an alternate voice or mood such as a foreign phrase, without implying spoken stress.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/em', '<em>'), HTML_STANDARD],
  },

  blockquote: {
    bigIdea:
      'The blockquote element marks a quotation taken from another source as a block of text. It often includes a footer with a cite element naming the source.',
    analogy:
      'A framed pull-quote in a magazine: it stands apart from the article’s own voice and shows that these are someone else’s words.',
    tryIt:
      'Add a <footer> with a citation inside the blockquote in the sandbox. The quote becomes traceable rather than anonymous.',
    keyTerms: [
      { term: 'Block quotation', plain: 'A longer quotation set apart from the surrounding text.' },
      { term: 'cite attribute', plain: 'A URL naming the source; it is metadata and is not displayed.' },
      { term: 'Attribution', plain: 'The visible credit naming who said or wrote the quote.' },
    ],
    objectives: [
      'Mark quotations with blockquote instead of using indentation hacks.',
      'Attribute quotes visibly with cite or a link in a footer.',
      'Explain that the cite attribute takes a URL and is not shown on the page.',
    ],
    sections: [
      {
        title: 'Marking a quotation',
        body: 'Use blockquote for a quotation that stands as its own block. Keep the quotation’s own paragraphs inside it. Browsers indent blockquotes by default, but the indent is only presentation — the element exists to say “this came from elsewhere”.',
        code: `<blockquote>\n  <p>Simplicity is prerequisite for reliability.</p>\n  <footer>— <cite>Edsger W. Dijkstra</cite></footer>\n</blockquote>`,
      },
      {
        title: 'Attribution and the cite attribute',
        body: 'The cite attribute on blockquote takes a URL pointing to the source, such as a speech transcript or article. Browsers do not display that URL, and screen readers do not read it, so always add a visible attribution too. Use the cite element for the title of a work or the name of its author.',
      },
    ],
    pitfalls: [
      'Using blockquote just to indent a paragraph.',
      'Expecting the cite attribute to show a visible citation.',
      'Putting an entire article inside blockquote instead of a relevant excerpt.',
    ],
    checks: [
      {
        question: 'Which markup correctly attributes a quote visibly?',
        options: [
          '<blockquote cite="https://example.com/speech">…</blockquote>',
          '<blockquote><p>…</p><footer>— <cite>Ada Lovelace</cite></footer></blockquote>',
          '<div class="quote">…</div>',
          '<q>…</q>',
        ],
        correctIndex: 1,
        explanation: 'The cite attribute is hidden metadata; a visible footer with cite actually tells readers who said it.',
      },
      {
        question: 'What does the cite attribute on <blockquote> contain?',
        options: ['The author’s name as plain text', 'A URL pointing to the source', 'The publication year', 'The quoted text again'],
        correctIndex: 1,
        explanation: 'The cite attribute is defined to take a URL for the source; the author’s name belongs in visible text using cite.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/blockquote', '<blockquote>'), mdnHtml('Element/cite', '<cite>'), HTML_STANDARD],
  },

  code: {
    bigIdea:
      'The code element marks a short piece of computer code inside running text, such as a function name, tag, or CSS property. Browsers display it in a monospace font so it stands out from prose.',
    analogy:
      'Like writing a filename in a different typeface in a manual: “Open <code>settings.json</code>” tells you instantly which word is literal technical text.',
    tryIt:
      'Wrap a tag or property name in code inside a sentence in the sandbox. Then wrap a multi-line snippet in pre + code to keep its formatting.',
    keyTerms: [
      { term: 'Inline code', plain: 'A short code fragment inside a sentence, marked with code.' },
      { term: 'Monospace font', plain: 'A font where every character has the same width.' },
      { term: 'pre + code', plain: 'The standard pairing for a multi-line block of code.' },
    ],
    objectives: [
      'Mark inline code identifiers with the code element.',
      'Combine pre and code for multi-line code blocks.',
      'Escape angle brackets so code samples display instead of being parsed as HTML.',
    ],
    sections: [
      {
        title: 'Inline code snippets',
        body: 'Wrap only the literal code part, not the surrounding sentence: “Call <code>fetch()</code> to request data.” The element itself does not preserve line breaks or extra spaces, so long snippets would collapse into a single line. Use CSS on code to give it a subtle background and padding if desired.',
        code: `<p>Call <code>fetch()</code> to request data from an API.</p>\n<p>The <code>href</code> attribute holds the link destination.</p>`,
      },
      {
        title: 'Blocks, escaping, and keyboard input',
        body: 'For multi-line code, wrap a code element inside pre so whitespace and newlines survive. Escape < as &lt; and > as &gt; so the browser displays tags instead of treating them as markup. Use kbd for keys the user presses and samp for program output, rather than stretching code to cover everything.',
        code: `<pre><code>&lt;button type="button"&gt;Save&lt;/button&gt;</code></pre>\n<p>Press <kbd>Ctrl</kbd> + <kbd>S</kbd> to save.</p>`,
      },
    ],
    pitfalls: [
      'Using code alone for a multi-line block and losing all the line breaks.',
      'Forgetting to escape angle brackets, so the code runs or disappears.',
      'Using code for keyboard keys or UI labels instead of kbd or plain text.',
    ],
    checks: [
      {
        question: 'What is the correct structure for a multi-line code sample?',
        options: ['<code> alone', '<pre><code>…</code></pre>', '<p><code>…</code></p>', '<samp><pre>…</pre></samp>'],
        correctIndex: 1,
        explanation: 'pre preserves whitespace and line breaks; code marks the content as computer code.',
      },
      {
        question: 'How do you display the literal text <h1> inside a code sample?',
        options: ['Write <h1> unchanged', 'Write &lt;h1&gt;', 'Wrap it in <strong>', 'Put it inside an img alt attribute'],
        correctIndex: 1,
        explanation: 'Angle brackets must be escaped as &lt; and &gt; so the browser renders them as text instead of parsing an element.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/code', '<code>'), mdnHtml('Element/pre', '<pre>'), HTML_STANDARD],
  },

  pre: {
    bigIdea:
      'The pre element displays preformatted text: every space and line break you type is preserved, and the browser uses a monospace font. It is most often paired with code for code blocks, terminal output, or ASCII diagrams.',
    analogy:
      'Most HTML text is like water poured into a glass — it reshapes to fit the container. pre is like a carved block: the exact arrangement of spaces stays fixed.',
    tryIt:
      'Add extra spaces and a blank line inside the pre in the sandbox. Then remove pre and watch the browser collapse them into single spaces.',
    keyTerms: [
      { term: 'Preformatted text', plain: 'Text whose spaces and line breaks are preserved exactly.' },
      { term: 'Monospace', plain: 'A font with equal character widths, which keeps columns aligned.' },
      { term: 'Overflow', plain: 'What happens when a long line is wider than its container.' },
    ],
    objectives: [
      'Use pre to preserve whitespace and line breaks.',
      'Pair pre with code for code blocks and add scrolling for long lines.',
      'Avoid using pre for ordinary paragraphs.',
    ],
    sections: [
      {
        title: 'Whitespace is preserved',
        body: 'Inside pre, newlines and repeated spaces stay visible, which makes it possible to align columns or show exact terminal output. A single newline immediately after the opening pre tag is ignored by the parser, so you can start writing on the next line without creating an extra blank line.',
        code: `<pre>Name     Score\nAda      98\nGrace    95</pre>`,
      },
      {
        title: 'pre plus code for code blocks',
        body: 'By itself, pre only says “whitespace matters”; it does not say the content is code. Pair it with code for source listings. Long lines can overflow on small screens, so give the pre a horizontal scroll container and keep it keyboard focusable.',
        code: `<pre tabindex="0" role="region" aria-label="Example CSS"><code>.card {\n  padding: 1rem;\n}</code></pre>`,
      },
    ],
    pitfalls: [
      'Choosing pre for normal prose, which prevents text from wrapping naturally.',
      'Forgetting to escape < and > in code samples.',
      'Letting long lines overflow the page on mobile instead of scrolling inside the block.',
    ],
    checks: [
      {
        question: 'What does <pre> change about how text is rendered?',
        options: [
          'It makes text bold.',
          'It preserves spaces and line breaks exactly as written.',
          'It translates text into code.',
          'It prevents text from being selected.',
        ],
        correctIndex: 1,
        explanation: 'pre keeps whitespace and newlines intact and normally switches to a monospace font.',
      },
      {
        question: 'Why pair <code> inside <pre> for a code listing?',
        options: [
          'pre preserves formatting, while code says the content is computer code.',
          'It is the only way to get bold text.',
          'It automatically runs the code.',
          'It disables screen readers for the block.',
        ],
        correctIndex: 0,
        explanation: 'Each element contributes one meaning: pre keeps the layout, and code identifies the content as code.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/pre', '<pre>'), HTML_STANDARD],
  },

  b: {
    bigIdea:
      'The b element draws visual attention to a word or phrase without claiming it is more important. Browsers render it bold, and it is useful for things like keywords in a summary or product names in a review.',
    analogy:
      'A highlighter used on a poster to make a word catch the eye — it does not mean the word is a warning or a stronger idea, just that it should stand out.',
    tryIt:
      'Compare b and strong in the sandbox with the same sentence. They look alike, so decide which meaning fits: visual attention or real importance.',
    keyTerms: [
      { term: 'Stylistic offset', plain: 'Visual attention without extra importance or emphasis.' },
      { term: 'Phrasing content', plain: 'Inline content allowed inside paragraphs.' },
      { term: 'Lead sentence', plain: 'A short opening phrase that summarises what follows.' },
    ],
    objectives: [
      'Use b for visual attention where importance is not implied.',
      'Choose strong instead when the content is genuinely important.',
      'Use CSS when bold styling carries no meaning at all.',
    ],
    sections: [
      {
        title: 'Visual offset, not importance',
        body: 'Common uses of b are keywords in an abstract, a product name in a review, or a lead-in word in a list. Read the sentence aloud with neutral stress — if forcing emphasis would feel wrong, b is the honest choice. The visual result is bold text, but the document does not claim urgency.',
        code: `<p><b>Note:</b> the office closes at 5pm on Fridays.</p>\n<p>We tested the <b>TrailRunner 3</b> for two weeks.</p>`,
      },
      {
        title: 'b versus strong',
        body: 'strong says “this matters”; b says “look here”. A warning, required step, or critical value should use strong so screen readers and translation tools can reflect its importance. If you only need bold letters and no semantic meaning, a CSS class is often cleaner than either tag.',
      },
    ],
    pitfalls: [
      'Using b for warnings and required information where strong conveys the right meaning.',
      'Using b to fake headings instead of h2 or h3.',
      'Bolding large blocks of text until nothing stands out.',
    ],
    checks: [
      {
        question: 'Which is the best use of <b>?',
        options: [
          '“<b>Danger:</b> high voltage”',
          '“<b>Chapter 2</b>” as the page’s main heading',
          'A product name inside a review paragraph for visual attention',
          'The only label on a required form field',
        ],
        correctIndex: 2,
        explanation: 'b fits a stylistic keyword such as a product name. Warnings need strong, and headings need real heading elements.',
      },
      {
        question: 'What does <b> imply to assistive technology?',
        options: [
          'Strong importance that should be spoken louder',
          'A heading level',
          'A stylistic offset with no extra importance',
          'A hyperlink',
        ],
        correctIndex: 2,
        explanation: 'b is defined as a stylistic offset; it does not add importance or emphasis semantics.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/b', '<b>'), HTML_STANDARD],
  },

  i: {
    bigIdea:
      'The i element marks text in an alternate voice or mood: a technical term, a foreign word, a ship’s name, or an inner thought. Browsers typically italicise it, but it does not add stress emphasis.',
    analogy:
      'Like a stage direction in italics or a scientific name in a textbook: it signals a change of voice, not a raised voice.',
    tryIt:
      'Wrap a foreign phrase in i inside the sandbox sentence. Then wrap a word you would stress aloud in em and compare the two meanings.',
    keyTerms: [
      { term: 'Alternate voice', plain: 'Text set apart because it comes from another context, language, or speaker.' },
      { term: 'Idiomatic text', plain: 'Words used in a special way, such as a thought or a name.' },
      { term: 'Italic presentation', plain: 'The default slanted appearance, which CSS can change.' },
    ],
    objectives: [
      'Use i for foreign words, technical terms, thoughts, or names of works and vessels.',
      'Distinguish i from em, which marks stress.',
      'Avoid using i as a general-purpose italics or icon tag.',
    ],
    sections: [
      {
        title: 'An alternate voice',
        body: 'Use i when the text belongs to a different voice or category than the surrounding prose. In these cases the italics are a convention, not emphasis. Adding the lang attribute on a foreign phrase also helps screen readers pronounce it correctly.',
        code: `<p>The term <i lang="la">et al.</i> means “and others”.</p>\n<p>She named the boat <i>Morning Star</i>.</p>\n<p>Why did the experiment fail? <i>Maybe the sensor was loose</i>, she thought.</p>`,
      },
      {
        title: 'i versus em',
        body: 'If stressing a word would change what the sentence means, use em. If you are signalling a foreign phrase, a scientific name, or a character’s thought, use i. Neither element should be used for icons — a real button with an SVG and accessible label is the right tool there.',
      },
    ],
    pitfalls: [
      'Using i for stress or emphasis where em is correct.',
      'Using <i class="icon"> as an icon font hack without an accessible name.',
      'Italicising an entire paragraph, which is tiring to read.',
    ],
    checks: [
      {
        question: 'Which sentence uses <i> correctly?',
        options: [
          'I <i>really</i> mean it.',
          'The ship <i>Endeavour</i> left port at dawn.',
          '<i>Warning:</i> keep away from water.',
          'Click <i>Save</i> to continue.',
        ],
        correctIndex: 1,
        explanation: 'A ship’s name is a classic alternate-voice use of i. The first sentence needs em; the warning needs strong; the button label needs no italic semantics.',
      },
      {
        question: 'Which element marks stress that changes the meaning of a sentence?',
        options: ['<i>', '<em>', '<b>', '<u>'],
        correctIndex: 1,
        explanation: 'em explicitly marks stress emphasis; i marks an alternate voice or mood without implied stress.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/i', '<i>'), HTML_STANDARD],
  },

  u: {
    bigIdea:
      'The u element marks text with a non-textual annotation, such as a misspelled word or a proper name in Chinese. Browsers underline it by default, but underlines are strongly associated with links, so use u rarely.',
    analogy:
      'A proofreader’s wavy underline beneath a typo: it points at a textual annotation, not at something you can click.',
    tryIt:
      'View the underlined word in the sandbox. If it looks like a link to you, that is the usability problem u creates when overused.',
    keyTerms: [
      { term: 'Unarticulated annotation', plain: 'A note about the text that is not spelled out in words, such as a spelling mark.' },
      { term: 'Misleading affordance', plain: 'A visual cue that makes users expect something that is not there, like a non-clickable underline.' },
      { term: 'text-decoration', plain: 'The CSS property that draws underlines; can be changed or removed.' },
    ],
    objectives: [
      'Describe the narrow semantic purpose of the u element.',
      'Avoid using u for links, emphasis, or headings.',
      'Style annotations with CSS when underlining is not appropriate.',
    ],
    sections: [
      {
        title: 'Unarticulated notes',
        body: 'The HTML specification defines u as text that is offset for a non-textual reason, such as a flagged misspelling in an editor or a proper name in Chinese. It is a narrow case. If the annotation can be written in words, use a visible note or mark instead.',
        code: `<p>The word <u class="misspelled">recieve</u> is flagged as a possible spelling error.</p>`,
      },
      {
        title: 'Avoid link confusion',
        body: 'People expect underlined text to be clickable, so using u for emphasis makes links harder to recognise. Use a for links, strong or em for emphasis, and CSS only for decorative presentation. If you keep u for an annotation, consider a different visual treatment such as a dotted underline or tooltip.',
      },
    ],
    pitfalls: [
      'Using u to create fake links or fake buttons.',
      'Underlining text for emphasis instead of using strong or em.',
      'Leaving an underlined non-link that keyboard and mouse users try to click.',
    ],
    checks: [
      {
        question: 'Which is the most appropriate use of <u>?',
        options: [
          'Marking a clickable link',
          'Emphasising an important warning',
          'Flagging a misspelled word in an editing tool',
          'Making a heading stand out',
        ],
        correctIndex: 2,
        explanation: 'u is for non-textual annotations such as spelling marks. Links belong in a, warnings in strong, headings in h1–h6.',
      },
      {
        question: 'Why can underlining ordinary text be an accessibility problem?',
        options: [
          'Screen readers cannot read underlined text.',
          'Underlines are not supported in all browsers.',
          'Users may mistake it for a link, causing confusion and wasted clicks.',
          'It makes the text too small.',
        ],
        correctIndex: 2,
        explanation: 'Underline is a strong convention for links, so underlining non-interactive text creates a misleading affordance.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/u', '<u>'), HTML_STANDARD],
  },

  small: {
    bigIdea:
      'The small element marks side comments and fine print, such as copyright notices, legal disclaimers, or licensing terms. Browsers show it one step smaller, but its value is the meaning: secondary, auxiliary information.',
    analogy:
      'The fine print at the bottom of a poster or invoice: still useful, clearly less central than the main message.',
    tryIt:
      'Wrap the copyright line in small in the sandbox. Then try using it on the main heading — you will see why it is the wrong tool for general sizing.',
    keyTerms: [
      { term: 'Side comment', plain: 'Information that qualifies or accompanies main content without being central to it.' },
      { term: 'Fine print', plain: 'Legal, copyright, or licensing text usually presented smaller.' },
      { term: 'Secondary content', plain: 'Supporting text that is not the main point of the page.' },
    ],
    objectives: [
      'Use small for legal fine print and side comments.',
      'Avoid using small as a generic “make text smaller” tag.',
      'Set visual size with CSS when size is the only goal.',
    ],
    sections: [
      {
        title: 'Fine print with meaning',
        body: 'Side comments are often attached to a block of content: a licence note under an image, a copyright line in a footer, or a disclaimer after an offer. Wrapping those notes in small communicates that they are secondary. They remain readable by default and should never be made unreadably tiny.',
        code: `<p>Annual plan, billed today.</p>\n<p><small>Renews automatically unless cancelled before the renewal date.</small></p>\n<footer><small>© 2026 Acme Billing</small></footer>`,
      },
      {
        title: 'When it is just size',
        body: 'If you want to make a label or caption smaller purely for visual hierarchy, use a class or contextual CSS instead. small carries a semantic claim about the content being a side note; using it on primary text can misrepresent its importance, and nested small elements can get too small to read.',
      },
    ],
    pitfalls: [
      'Wrapping main body text in small to fit more on screen.',
      'Using small on a warning or critical instruction.',
      'Nesting small inside small, shrinking text below readable sizes.',
    ],
    checks: [
      {
        question: 'Which line is the best fit for <small>?',
        options: [
          'The page’s main heading',
          'A copyright notice in the footer',
          'A required field error message',
          'The primary call-to-action button',
        ],
        correctIndex: 1,
        explanation: 'Copyright notices are classic side comments or fine print, which is exactly what small represents.',
      },
      {
        question: 'You want a short caption under a photo to look smaller. What should you use?',
        options: [
          'The small element automatically',
          'A heading element',
          'CSS font-size on the caption class',
          'Nested small elements',
        ],
        correctIndex: 2,
        explanation: 'When the only goal is visual size, CSS is the right tool. small should communicate that content is fine print.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/small', '<small>'), HTML_STANDARD],
  },

  time: {
    bigIdea:
      'The time element marks a specific date or time and can carry a machine-readable datetime attribute. People see a friendly label like “next Friday”; browsers, search engines, and calendar tools read the exact value.',
    analogy:
      'A concert ticket shows “Doors 7pm” in friendly words, while the barcode stores the exact date and time. time + datetime is the human label plus the barcode.',
    tryIt:
      'Give the time element a datetime value such as 2026-12-18T15:00. The visible text can stay “Friday at 3pm”, while machines get the unambiguous timestamp.',
    keyTerms: [
      { term: 'datetime attribute', plain: 'A machine-readable date or time in ISO 8601 format.' },
      { term: 'Temporal content', plain: 'A date, time, or duration that refers to a point in time.' },
      { term: 'ISO 8601', plain: 'The international format for dates and times, like 2026-12-18 or 15:00.' },
    ],
    objectives: [
      'Mark dates and times with the time element.',
      'Write valid datetime values in ISO 8601 format.',
      'Explain how machine-readable dates help search, calendars, and assistive technology.',
    ],
    sections: [
      {
        title: 'Human text versus machine value',
        body: 'The text between the time tags is what people read. The datetime attribute holds the equivalent precise value. This is useful for events, opening hours, blog post dates, and deadlines, where “tomorrow” or “3pm” is ambiguous without context.',
        code: `<p>Doors open at <time datetime="2026-12-18T19:00">7pm on Friday</time>.</p>\n<p>Published on <time datetime="2026-12-17">17 December 2026</time>.</p>`,
      },
      {
        title: 'Writing a valid datetime',
        body: 'Use four-digit year-month-day for dates, add T plus 24-hour time for a local date-time, and include a timezone offset like +05:30 when the moment must be unambiguous across regions. If the content is only a human-friendly phrase with no precise value, you can omit datetime.',
      },
    ],
    pitfalls: [
      'Writing an invalid datetime such as “18/12/2026” instead of an ISO 8601 value.',
      'Using time for a duration or a vague phrase like “soon”.',
      'Omitting datetime when the visible text is ambiguous, like “Friday” with no date.',
    ],
    checks: [
      {
        question: 'Which datetime value is valid for 18 December 2026 at 3:30pm?',
        options: ['18-12-2026 15:30', '2026-12-18T15:30', 'Friday 3:30pm', '2026/12/18 3:30 PM'],
        correctIndex: 1,
        explanation: 'ISO 8601 uses year-month-day with a T between date and 24-hour time: 2026-12-18T15:30.',
      },
      {
        question: 'Why use the time element instead of a plain span for a date?',
        options: [
          'It makes the date bold automatically.',
          'It gives machines a clear, structured value to process.',
          'It turns the date into a clickable link.',
          'It prevents the date from being translated.',
        ],
        correctIndex: 1,
        explanation: 'time with datetime exposes a machine-readable timestamp, which helps search engines, calendars, and assistive tools.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/time', '<time>'), HTML_STANDARD],
  },
};

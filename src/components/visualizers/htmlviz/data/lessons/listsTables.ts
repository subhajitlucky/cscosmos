import {
  HTML_STANDARD,
  WAI_TUTORIALS,
  mdnHtml,
  type HtmlLesson,
} from './types';

export const LISTS_TABLES_LESSONS: Record<string, HtmlLesson> = {
  ul: {
    bigIdea:
      'The ul element marks an unordered list: a collection of items where the order does not matter, such as features, ingredients, or navigation links. Browsers show each item with a bullet by default.',
    analogy:
      'A shopping basket: you can list bread, milk, and eggs in any order and the meaning stays the same.',
    tryIt:
      'Change the list to put each item on its own li inside ul, then inspect the preview. Try removing the bullets with CSS list-style: none while keeping the semantic list.',
    keyTerms: [
      { term: 'Unordered list', plain: 'A list where sequence does not change the meaning.' },
      { term: 'List item', plain: 'One entry inside a list, marked with li.' },
      { term: 'List semantics', plain: 'The structure browsers expose so screen readers announce item counts.' },
    ],
    objectives: [
      'Build an unordered list with direct li children.',
      'Recognise content where order does not matter.',
      'Style list bullets without removing the list semantics.',
    ],
    sections: [
      {
        title: 'When order does not matter',
        body: 'Use ul for groups of equivalent items: feature bullets, related links, navigation menus, or tags. Its only permitted direct children are li, script, and template elements. Screen readers announce the list and how many items it contains, which gives users a quick sense of size before they read it.',
        code: `<ul>\n  <li>Free delivery on orders over £30</li>\n  <li>30-day returns</li>\n  <li>Two-year warranty</li>\n</ul>`,
      },
      {
        title: 'Styling without losing structure',
        body: 'Remove bullets with list-style: none and add custom spacing or markers through CSS. If you also remove padding, remember that Safari may drop list semantics in some cases; adding role="list" back to the ul is a common safeguard. Use a list for navigation instead of a pile of divs and links.',
        code: `ul.features {\n  list-style: none;\n  padding: 0;\n  display: grid;\n  gap: 0.5rem;\n}`,
      },
    ],
    pitfalls: [
      'Putting divs or plain text directly inside ul instead of li elements.',
      'Using ul for visual layout columns rather than a real list of items.',
      'Using an ordered list when the sequence has no meaning.',
    ],
    checks: [
      {
        question: 'Which content is best marked up as a <ul>?',
        options: [
          'Steps to bake a cake that must happen in order',
          'A list of product features in no particular order',
          'A two-column page layout',
          'The page footer copyright',
        ],
        correctIndex: 1,
        explanation: 'Features are a set of equivalent items where order does not change meaning, which fits ul.',
      },
      {
        question: 'Which elements can be direct children of a <ul>?',
        options: ['<li> only (plus script/template)', '<p> and <li>', '<div> and <li>', 'Any phrasing content'],
        correctIndex: 0,
        explanation: 'A ul exists to hold list items, so each entry must be wrapped in an li.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/ul', '<ul>'), HTML_STANDARD],
  },

  ol: {
    bigIdea:
      'The ol element marks an ordered list where sequence matters, such as steps in a recipe, search results ranked by relevance, or a legal procedure. Browsers number the items by default.',
    analogy:
      'A recipe card: “1. Preheat the oven, 2. Mix the batter, 3. Bake for 25 minutes.” Reordering the lines changes the instructions.',
    tryIt:
      'Switch the sandbox list between ol and ul and notice how the marker changes. Then add start="3" to see how numbering can continue from an earlier list.',
    keyTerms: [
      { term: 'Ordered list', plain: 'A list whose sequence changes the meaning.' },
      { term: 'start attribute', plain: 'Sets the number the list counts from.' },
      { term: 'reversed attribute', plain: 'Makes the list count downwards, useful for countdowns.' },
    ],
    objectives: [
      'Use ol when the order of items matters.',
      'Control numbering with start, reversed, and value attributes.',
      'Nest lists correctly for outlines or sub-steps.',
    ],
    sections: [
      {
        title: 'When sequence matters',
        body: 'Choose ol for instructions, rankings, legal clauses, or anything where swapping two items would change the meaning. Screen readers announce it as an ordered list and may read the item number, so the order is available even without visual styling. If the numbers are only decoration and the items are interchangeable, use ul instead.',
        code: `<ol>\n  <li>Preheat the oven to 180°C.</li>\n  <li>Mix the flour and sugar.</li>\n  <li>Bake for 25 minutes.</li>\n</ol>`,
      },
      {
        title: 'Numbering controls',
        body: 'Use start to continue numbering after an interruption, reversed for a countdown, and value on an individual li to set a specific number. For nested sub-steps, place a new ol inside the relevant li so the outline stays valid and assistive technology can navigate the levels.',
        code: `<ol start="3">\n  <li>Bake for 25 minutes.</li>\n  <li>Cool before serving.</li>\n</ol>\n\n<ol reversed>\n  <li>Launch</li>\n  <li>Beta testing</li>\n  <li>Prototype</li>\n</ol>`,
      },
    ],
    pitfalls: [
      'Typing numbers manually into paragraphs instead of using an ol.',
      'Using ol for navigation menus where order is not meaningful.',
      'Placing non-li elements directly inside ol.',
    ],
    checks: [
      {
        question: 'Which content should use an <ol> rather than a <ul>?',
        options: [
          'A list of ingredients',
          'Step-by-step checkout instructions',
          'A list of related articles',
          'A group of feature highlights',
        ],
        correctIndex: 1,
        explanation: 'Checkout steps must happen in order, so an ordered list preserves that meaning.',
      },
      {
        question: 'What does the reversed attribute on <ol> do?',
        options: [
          'Reverses the text direction from right to left',
          'Makes the list count down instead of up',
          'Hides the numbers',
          'Sorts items alphabetically',
        ],
        correctIndex: 1,
        explanation: 'reversed makes an ordered list count downwards, which is useful for countdowns or top-N rankings.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/ol', '<ol>'), HTML_STANDARD],
  },

  li: {
    bigIdea:
      'The li element represents one item in a list. It can only appear as a direct child of ul, ol, or menu, and it may contain text or richer block content such as paragraphs, links, or a nested list.',
    analogy:
      'One line on a checklist. The list gives the line meaning, and the line holds whatever details that item needs.',
    tryIt:
      'Turn the first list item into a nested list in the sandbox: add a new ul inside the li. Notice that the inner list stays inside its parent item.',
    keyTerms: [
      { term: 'List item', plain: 'A single entry inside an ordered or unordered list.' },
      { term: 'Nested list', plain: 'A list placed inside a list item to show sub-items.' },
      { term: 'value attribute', plain: 'Sets the number of a single item inside an ordered list.' },
    ],
    objectives: [
      'Wrap every list entry in an li element.',
      'Nest a list inside an li for sub-items.',
      'Use the value attribute to override one number in an ordered list.',
    ],
    sections: [
      {
        title: 'One item, any content',
        body: 'An li can hold text and block elements, which makes it suitable for richer list entries such as cards with headings and paragraphs. Always place li directly inside the list element; wrapping it in a div breaks the list structure that screen readers announce. In an ordered list, value overrides the item’s number without renumbering the rest manually.',
        code: `<ul>\n  <li>\n    <strong>Free delivery</strong>\n    <p>On orders over £30.</p>\n  </li>\n  <li>\n    <strong>Easy returns</strong>\n    <ul>\n      <li>30 days for unused items</li>\n      <li>Free return label</li>\n    </ul>\n  </li>\n</ul>`,
      },
      {
        title: 'Overriding numbers safely',
        body: 'In an ordered list, the value attribute on a single li sets that item’s number without renumbering the rest manually. This is useful when a list continues after an interruption or when one step needs a specific label. Use it sparingly: if the whole list starts at a different number, start on the ol is clearer, and if items are regularly renumbered by hand, reconsider whether ol is the right element.',
        code: `<ol>\n  <li>Gather your documents</li>\n  <li value="5">Submit the form</li>\n  <li>Wait for confirmation</li>\n</ol>`,
      },
    ],
    pitfalls: [
      'Using li outside a list element, which is invalid.',
      'Wrapping li in a div inside ul, breaking the list-to-item relationship.',
      'Manually numbering ordered list items instead of using ol and value.',
    ],
    checks: [
      {
        question: 'Which parent elements are valid for an <li>?',
        options: ['Any block element', '<ul>, <ol>, or <menu>', 'Only <ul>', '<div> or <section>'],
        correctIndex: 1,
        explanation: 'li is defined as a list item and must be a direct child of ul, ol, or menu.',
      },
      {
        question: 'How do you add sub-items to a list entry?',
        options: [
          'Place a new ul or ol inside the li for that item',
          'Use a <br> and hyphens',
          'Place a second ul directly after the li inside the parent ul',
          'Use nested <p> elements',
        ],
        correctIndex: 0,
        explanation: 'Nesting the sub-list inside the parent li keeps the hierarchy valid and understandable.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/li', '<li>'), HTML_STANDARD],
  },

  table: {
    bigIdea:
      'The table element displays data in rows and columns, such as prices, schedules, or comparison charts. It is for tabular data only — never for page layout — and works best with a caption, header cells, and clear structure.',
    analogy:
      'A spreadsheet or train timetable: each row is a record and each column is one kind of value across all records.',
    tryIt:
      'Add a <caption> and change the first-row cells to th in the sandbox. Then look at how each column becomes labelled by its header.',
    keyTerms: [
      { term: 'Tabular data', plain: 'Values that make sense when read by row and column.' },
      { term: 'Header cell', plain: 'A th cell that labels a row or column of data.' },
      { term: 'thead, tbody, tfoot', plain: 'Optional groups for header rows, body rows, and footer totals.' },
    ],
    objectives: [
      'Decide when content truly needs a table.',
      'Structure tables with caption, thead, tbody, th, and td.',
      'Make wide tables scroll inside a wrapper without breaking page layout.',
    ],
    sections: [
      {
        title: 'Data first, layout never',
        body: 'Use a table when readers need to compare values across rows and columns. For page layout, use CSS Grid or Flexbox. A data table should include a caption that describes what it contains, and header cells with scope so screen readers can announce “Tuesday, 9:00” rather than a stream of unlabelled numbers.',
        code: `<table>\n  <caption>Opening hours</caption>\n  <thead>\n    <tr>\n      <th scope="col">Day</th>\n      <th scope="col">Open</th>\n      <th scope="col">Close</th>\n    </tr>\n  </thead>\n  <tbody>\n    <tr>\n      <th scope="row">Monday</th>\n      <td>09:00</td>\n      <td>17:00</td>\n    </tr>\n  </tbody>\n</table>`,
      },
      {
        title: 'Wide tables on small screens',
        body: 'Tables can be wider than a phone screen. Wrap the table in a div with overflow-x: auto and make the wrapper keyboard focusable with tabindex="0" and an aria-label so keyboard users can scroll it. Avoid shrinking text until it is unreadable or turning the table into divs, which destroys the row and column relationships.',
        code: `<div class="table-scroll" role="region" aria-label="Opening hours" tabindex="0">\n  <table>…</table>\n</div>\n\n<style>\n  .table-scroll { overflow-x: auto; }\n</style>`,
      },
    ],
    pitfalls: [
      'Using tables to lay out page sections or forms.',
      'Omitting header cells, leaving screen-reader users without column context.',
      'Letting wide tables overflow the viewport instead of scrolling inside a wrapper.',
    ],
    checks: [
      {
        question: 'Which content belongs in an HTML <table>?',
        options: [
          'A three-column page layout',
          'A comparison of monthly prices across three plans',
          'A photo gallery',
          'A navigation bar',
        ],
        correctIndex: 1,
        explanation: 'Prices compared by plan and month are real row-and-column data, which is what tables are for.',
      },
      {
        question: 'What is the purpose of <th scope="col">?',
        options: [
          'It styles a column with a background colour',
          'It marks a header cell that labels an entire column',
          'It freezes the column while scrolling',
          'It merges two cells in the column',
        ],
        correctIndex: 1,
        explanation: 'scope="col" tells assistive technology that this header cell names the column beneath it.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 6,
    docs: [mdnHtml('Element/table', '<table>'), { label: 'W3C WAI · Tables tutorial', href: 'https://www.w3.org/WAI/tutorials/tables/' }, HTML_STANDARD],
  },

  tr: {
    bigIdea:
      'The tr element defines a single row in a table. It contains the row’s header or data cells (th or td), and rows are usually grouped inside thead, tbody, or tfoot.',
    analogy:
      'One horizontal line in a spreadsheet: the row label on the left, then one value for each column.',
    tryIt:
      'Add a second tr to tbody in the sandbox with the same number of cells, then compare the rendered rows.',
    keyTerms: [
      { term: 'Table row', plain: 'A horizontal group of cells that belong together.' },
      { term: 'Row group', plain: 'thead, tbody, or tfoot, which bundle related rows.' },
      { term: 'Cell', plain: 'A th or td inside a row.' },
    ],
    objectives: [
      'Build table rows with the correct number of cells.',
      'Group rows into thead, tbody, and tfoot.',
      'Avoid placing text or non-cell elements directly inside tr.',
    ],
    sections: [
      {
        title: 'A row of cells',
        body: 'Every tr should contain only th and td elements. Keep the number of cells consistent across rows unless colspan or rowspan deliberately merges cells. Browsers insert an implicit tbody if you omit it, but writing tbody explicitly makes the table structure clear in source code and easier to style.',
        code: `<table>\n  <thead>\n    <tr><th scope="col">Plan</th><th scope="col">Price</th></tr>\n  </thead>\n  <tbody>\n    <tr><th scope="row">Starter</th><td>£0</td></tr>\n    <tr><th scope="row">Team</th><td>£12</td></tr>\n  </tbody>\n</table>`,
      },
      {
        title: 'Grouping rows by purpose',
        body: 'Put column labels in thead, data records in tbody, and totals or footnotes in tfoot. Screen readers and print styles can then use those groups. If you need to sort or filter rows in a data table, update the DOM inside the same tbody rather than rebuilding one cell at a time.',
      },
    ],
    pitfalls: [
      'Putting text directly inside tr without a td or th.',
      'Adding a header row and a body row with mismatched cell counts, which shifts columns.',
      'Using nested tables to create layout grids.',
    ],
    checks: [
      {
        question: 'Which elements can be direct children of a <tr>?',
        options: ['<td> and <th>', 'Only <td>', '<div> and <span>', '<li> and <td>'],
        correctIndex: 0,
        explanation: 'A table row contains data cells and header cells; any text must sit inside a td or th.',
      },
      {
        question: 'Which element should wrap the data rows of a table?',
        options: ['<thead>', '<tbody>', '<tfoot>', '<section>'],
        correctIndex: 1,
        explanation: 'tbody groups the main data rows, while thead holds column headings and tfoot holds totals or notes.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/tr', '<tr>'), WAI_TUTORIALS, HTML_STANDARD],
  },

  td: {
    bigIdea:
      'The td element is a standard data cell in a table. Each cell holds one value for the intersection of its row and column, and screen readers use nearby header cells to explain what that value means.',
    analogy:
      'One filled-in box on a paper form’s grid: the column heading at the top and the row label on the left tell you what the number represents.',
    tryIt:
      'Change one value in a td in the sandbox and notice that the header cells stay in place. Each td is one value, not a container for layout.',
    keyTerms: [
      { term: 'Data cell', plain: 'A cell holding a value, marked with td.' },
      { term: 'colspan / rowspan', plain: 'Attributes that merge a cell across columns or rows.' },
      { term: 'Header association', plain: 'The link assistive technology makes between a td and its th labels.' },
    ],
    objectives: [
      'Place data values in td cells within a tr.',
      'Use colspan and rowspan only for genuine data merges.',
      'Provide a clear empty state instead of leaving ambiguous blank cells.',
    ],
    sections: [
      {
        title: 'One cell, one value',
        body: 'Put each value in its own td so rows and columns line up. If a value is missing, write “—”, “N/A”, or an explanatory note rather than leaving a blank cell that could be mistaken for a rendering bug. The first cell of a data row is often a th with scope="row" to label the row, while the remaining values use td.',
        code: `<tr>\n  <th scope="row">Tuesday</th>\n  <td>09:00</td>\n  <td>17:00</td>\n</tr>`,
      },
      {
        title: 'Merging cells carefully',
        body: 'colspan and rowspan let a cell span multiple columns or rows, which is useful for grouped headings or a value that applies to several rows. Keep merges simple and verify with a screen reader, because complex spans make it harder for users to track which headers apply. Never use colspan just to fake spacing.',
      },
    ],
    pitfalls: [
      'Leaving blank td cells when a value is unknown or not applicable.',
      'Using colspan to create layout spacing instead of merging real data.',
      'Putting interactive controls in a td without a clear accessible label for that row.',
    ],
    checks: [
      {
        question: 'Which element should hold a data value such as “£12” in a pricing table?',
        options: ['<th>', '<td>', '<tr>', '<caption>'],
        correctIndex: 1,
        explanation: 'td marks a data cell; th is reserved for header cells that label rows or columns.',
      },
      {
        question: 'A table cell applies to three rows. Which attribute expresses that?',
        options: ['colspan="3"', 'rowspan="3"', 'scope="3"', 'span="3"'],
        correctIndex: 1,
        explanation: 'rowspan extends a cell across multiple rows; colspan extends it across columns.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/td', '<td>'), HTML_STANDARD],
  },

  th: {
    bigIdea:
      'The th element marks a header cell that labels a row or column of data. Browsers bold and centre it by default, but its real job is to tell screen readers which row or column a value belongs to.',
    analogy:
      'The label strip at the top of a spreadsheet column or the left edge of a row: it gives meaning to every number in that line.',
    tryIt:
      'In the sandbox, switch the first cell of the data row from td to th and add scope="row". Then think about how a screen reader now announces that row.',
    keyTerms: [
      { term: 'Header cell', plain: 'A cell that labels other data cells in its row or column.' },
      { term: 'scope', plain: 'Specifies whether a header applies to a col, row, colgroup, or rowgroup.' },
      { term: 'headers attribute', plain: 'An explicit list of header cell ids for complex tables.' },
    ],
    objectives: [
      'Use th for row and column labels rather than for visual bolding.',
      'Set scope to col or row on simple tables.',
      'Style header cells for readability without losing their semantics.',
    ],
    sections: [
      {
        title: 'Header cells label data',
        body: 'Put column headings in th elements inside the header row and set scope="col". For tables where each row starts with a label, like a schedule, make the first cell a th with scope="row". Screen readers can then announce “Tuesday, opens, 09:00”, giving context that raw numbers lack.',
        code: `<table>\n  <thead>\n    <tr><th scope="col">Plan</th><th scope="col">Monthly price</th></tr>\n  </thead>\n  <tbody>\n    <tr><th scope="row">Team</th><td>£12</td></tr>\n  </tbody>\n</table>`,
      },
      {
        title: 'Styling headers',
        body: 'Header cells are often left-aligned for text and right-aligned for numbers to match the data below. Override the default centring and bold with CSS when needed, but keep the th element. For very complex tables with merged headers, ids and the headers attribute on td can spell out relationships, though simplifying the table is usually better.',
      },
    ],
    pitfalls: [
      'Using th only to make text bold inside a table.',
      'Omitting scope on headers in a table with both row and column headers.',
      'Using td for column labels so assistive technology cannot identify the headers.',
    ],
    checks: [
      {
        question: 'What does <th scope="col"> indicate?',
        options: [
          'The cell is a data value in a column.',
          'The cell is a header that labels everything in its column.',
          'The column should be hidden on mobile.',
          'The column has a coloured background.',
        ],
        correctIndex: 1,
        explanation: 'scope="col" marks the th as the header for its column, which screen readers use to announce data cells.',
      },
      {
        question: 'In a schedule table where the first cell of each row is the day name, what should that cell be?',
        options: [
          'A td styled bold',
          'A th with scope="row"',
          'A caption',
          'A div inside the tr',
        ],
        correctIndex: 1,
        explanation: 'The day names label each row, so they are row headers: th with scope="row".',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/th', '<th>'), { label: 'W3C WAI · Tables tutorial', href: 'https://www.w3.org/WAI/tutorials/tables/' }, HTML_STANDARD],
  },

  caption: {
    bigIdea:
      'The caption element gives a table a visible title that describes what the data is about. It must be the first child of the table, and screen readers announce it so users can decide whether the table is relevant before exploring it.',
    analogy:
      'The title printed above a printed timetable: “Northbound trains, weekday service”. You know what the grid means before reading a single row.',
    tryIt:
      'Add a caption to the table in the sandbox, then switch the table between “Monthly prices” and “Annual prices” to see how the title sets expectations.',
    keyTerms: [
      { term: 'Table caption', plain: 'A short title that describes a table’s contents.' },
      { term: 'First child', plain: 'The caption must appear immediately inside table, before any rows or row groups.' },
      { term: 'Accessible name', plain: 'The announced title that identifies the table to assistive technology.' },
    ],
    objectives: [
      'Add a descriptive caption as the first child of each data table.',
      'Distinguish a caption from a heading placed before the table.',
      'Write captions that state the table’s subject and scope.',
    ],
    sections: [
      {
        title: 'A title inside the table',
        body: 'caption is part of the table itself: place it immediately after the opening table tag and before thead or tbody. Because it is programmatically associated with the table, screen-reader users hear the caption when they enter the table and can use it in a list of tables. A heading placed before the table is useful too, but it is not announced as the table’s caption.',
        code: `<table>\n  <caption>Monthly prices in GBP, including VAT</caption>\n  <thead>\n    <tr><th scope="col">Plan</th><th scope="col">Price</th></tr>\n  </thead>\n  <tbody>\n    <tr><th scope="row">Team</th><td>£12</td></tr>\n  </tbody>\n</table>`,
      },
      {
        title: 'Writing a useful caption',
        body: 'State what the rows and columns describe and include units when they are not obvious: “Quarterly revenue in millions, 2024–2026” is more useful than “Data”. Keep it concise and avoid repeating the entire surrounding sentence. Position the caption visually with CSS caption-side if needed, but keep it as the first child in the markup.',
      },
    ],
    pitfalls: [
      'Placing caption after the table rows or outside the table.',
      'Using a generic caption such as “Table 1” with no description.',
      'Using the caption element on a layout table or for unrelated text.',
    ],
    checks: [
      {
        question: 'Where must <caption> be placed?',
        options: [
          'Immediately before the <table> element',
          'As the first child of <table>',
          'Inside the first <tr>',
          'After </table>',
        ],
        correctIndex: 1,
        explanation: 'caption belongs inside table and must be its first child so it is associated with the table.',
      },
      {
        question: 'Which caption is most helpful for a table of delivery times?',
        options: [
          'Table 1',
          'Data',
          'Standard delivery times by region, in working days',
          'Click here to see more',
        ],
        correctIndex: 2,
        explanation: 'It describes the subject, columns, and units, so users know what the table shows before exploring it.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/caption', '<caption>'), WAI_TUTORIALS, HTML_STANDARD],
  },
};

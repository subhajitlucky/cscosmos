import {
  HTML_STANDARD,
  WAI_TUTORIALS,
  mdnGuide,
  mdnHtml,
  type HtmlLesson,
} from './types';

export const FORMS_LESSONS: Record<string, HtmlLesson> = {
  form: {
    bigIdea:
      'The form element collects user input and sends it to a server when submitted. Its action attribute says where the data goes, its method attribute says how it is sent, and every control needs a name attribute for its value to be included.',
    analogy:
      'A paper form and a post box. The form collects the answers, action is the address on the envelope, and method decides whether the answers go on the outside of the envelope (GET) or sealed inside (POST).',
    tryIt:
      'Change method="get" to method="post" in the sandbox. Then check that each input has both an id for its label and a name for the server, and add a submit button.',
    keyTerms: [
      { term: 'action', plain: 'The URL where the form data is sent on submit.' },
      { term: 'method', plain: 'GET puts data in the URL; POST sends it in the request body.' },
      { term: 'name attribute', plain: 'The key under which a control’s value is submitted.' },
      { term: 'fieldset and legend', plain: 'Elements that group related controls and give the group a caption.' },
    ],
    objectives: [
      'Build a form with action, method, labelled controls, and a submit button.',
      'Choose GET for searches and POST for changes or private data.',
      'Group related controls with fieldset and legend.',
    ],
    sections: [
      {
        title: 'How a form submits',
        body: 'When a submit button is pressed, the browser collects every successful control that has a name attribute and sends name=value pairs to the action URL. With method="get", the pairs are appended to the URL, which is right for search forms because the result is bookmarkable. With method="post", they travel in the request body, which is required for logins, payments, and anything that changes data.',
        code: `<form action="/search" method="get">\n  <label for="q">Search courses</label>\n  <input id="q" name="q" type="search">\n  <button type="submit">Search</button>\n</form>`,
      },
      {
        title: 'Labels and grouping',
        body: 'Every control needs a visible label connected with for and id. When several controls belong together, such as a set of radio buttons or an address block, wrap them in fieldset and describe the group with a legend. Use type="email", autocomplete, and required to help users and browsers validate input without writing extra script.',
        code: `<form action="/checkout" method="post">\n  <fieldset>\n    <legend>Delivery address</legend>\n    <label for="street">Street</label>\n    <input id="street" name="street" autocomplete="street-address" required>\n  </fieldset>\n  <button type="submit">Place order</button>\n</form>`,
      },
    ],
    pitfalls: [
      'Forgetting the name attribute, so a control’s value never reaches the server.',
      'Using method="get" for passwords or personal data, which exposes it in the URL.',
      'Omitting a submit button or labelling, making the form impossible to complete by keyboard or screen reader.',
      'Using placeholder text instead of a label.',
    ],
    checks: [
      {
        question: 'Which form method should a login form use?',
        options: ['GET, because it is fast', 'POST, because credentials must not appear in the URL', 'PUT, because it updates data', 'Either — the browser encrypts the URL'],
        correctIndex: 1,
        explanation: 'POST sends data in the request body, keeping passwords out of URLs, browser history, and logs.',
      },
      {
        question: 'Which attribute must a form control have for its value to be submitted?',
        options: ['id', 'name', 'placeholder', 'title'],
        correctIndex: 1,
        explanation: 'The browser submits name=value pairs. id connects a label to the control but is not the submitted key.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 6,
    docs: [mdnHtml('Element/form', '<form>'), mdnGuide('Learn_web_development/Extensions/Forms', 'Learn forms'), HTML_STANDARD],
  },

  input: {
    bigIdea:
      'The input element is the most versatile form control. Its type attribute changes both how it looks and how it behaves: text, email, password, number, checkbox, radio, range, date, file, and more. Every input needs a label and a name.',
    analogy:
      'A Swiss Army knife: the same handle with different attachments. Switching type from text to email or date gives the browser a different tool for input and validation.',
    tryIt:
      'Change the input in the sandbox from type="text" to type="email" and add required. Then try type="checkbox" and see how different the control looks and behaves.',
    keyTerms: [
      { term: 'type', plain: 'Selects the kind of control: text, email, password, checkbox, radio, range, date, file, and others.' },
      { term: 'name', plain: 'The key used when the form is submitted.' },
      { term: 'value', plain: 'The current or initial value of the control.' },
      { term: 'autocomplete', plain: 'A hint that helps browsers fill common fields like name, email, and address.' },
    ],
    objectives: [
      'Choose the input type that matches the expected data.',
      'Connect every input to a label with for and id.',
      'Use autocomplete and validation attributes to reduce typing errors.',
    ],
    sections: [
      {
        title: 'Choosing the right type',
        body: 'Using a specific type gives users the right on-screen keyboard on mobile, built-in validation, and clearer screen-reader announcements. type="email" checks for an @ sign, type="password" masks characters, type="number" and type="range" restrict values, and type="checkbox" or type="radio" collect choices. Do not use type="text" for everything and validate later with JavaScript.',
        code: `<label for="email">Email address</label>\n<input id="email" name="email" type="email" autocomplete="email" required>\n\n<label for="age">Age</label>\n<input id="age" name="age" type="number" min="13" max="120">\n\n<input id="newsletter" name="newsletter" type="checkbox">\n<label for="newsletter">Send me the monthly newsletter</label>`,
      },
      {
        title: 'Names, values, and grouping',
        body: 'Each control needs a unique id so its label can point at it, and a name so it is submitted. Radio buttons in the same group share one name, and each has its own value. Use fieldset and legend to label the group. Checkboxes can share a name and each submits only when checked; add value to say what is sent.',
        code: `<fieldset>\n  <legend>Contact preference</legend>\n  <input id="pref-email" type="radio" name="contact" value="email" checked>\n  <label for="pref-email">Email</label>\n  <input id="pref-phone" type="radio" name="contact" value="phone">\n  <label for="pref-phone">Phone</label>\n</fieldset>`,
      },
    ],
    pitfalls: [
      'Using a placeholder as the only label.',
      'Omitting name, so the value is not submitted with the form.',
      'Using type="number" for values like phone numbers or postal codes that can start with zeros.',
      'Forgetting that each radio button and checkbox needs its own associated label.',
    ],
    checks: [
      {
        question: 'Which input type is best for a field where users enter their email address?',
        options: ['type="text"', 'type="email"', 'type="url"', 'type="password"'],
        correctIndex: 1,
        explanation: 'type="email" gives mobile users an email keyboard and enables built-in validation.',
      },
      {
        question: 'What happens if a form control has an id and label but no name attribute?',
        options: [
          'It submits using the id as the key.',
          'Its value is not included when the form is submitted.',
          'The form cannot be submitted at all.',
          'The browser generates a random name.',
        ],
        correctIndex: 1,
        explanation: 'Only successful controls with a name contribute their name=value pair to the submitted data.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 5,
    docs: [mdnHtml('Element/input', '<input>'), mdnHtml('Attributes/autocomplete', 'autocomplete'), HTML_STANDARD],
  },

  button: {
    bigIdea:
      'The button element creates a clickable control that is keyboard focusable and announces itself as a button. Its type attribute decides what it does: submit (default inside a form), reset, or button for a custom action.',
    analogy:
      'A doorbell with a label. Pressing it should do one clear thing, and its label tells you what that is. Inside a form, an unlabelled doorbell might ring the wrong bell — type="submit" is the default.',
    tryIt:
      'In the sandbox, try the buttons inside a form. Add type="button" to the first and give it a script alert. Then add type="submit" to the second and see how the browser treats it differently.',
    keyTerms: [
      { term: 'type', plain: 'One of submit, reset, or button; submit is the default inside a form.' },
      { term: 'Accessible name', plain: 'The visible text (or aria-label for icon-only buttons) that names the action.' },
      { term: 'Submit button', plain: 'A button that validates and submits its form when activated.' },
    ],
    objectives: [
      'Always set an explicit type on buttons.',
      'Give icon-only buttons an accessible name with aria-label.',
      'Never nest interactive elements inside a button.',
    ],
    sections: [
      {
        title: 'The default submit surprise',
        body: 'A button inside a form behaves as type="submit" if you do not say otherwise. A button meant to open a dialog or add an extra row will submit the entire form unless you write type="button". Setting type explicitly on every button avoids a whole class of bugs. Use type="submit" for the primary action and type="reset" only when clearing the form is genuinely useful.',
        code: `<form action="/orders" method="post">\n  <button type="button" onclick="addLineItem()">Add another item</button>\n  <button type="submit">Place order</button>\n</form>`,
      },
      {
        title: 'Accessible names and icons',
        body: 'A button’s accessible name comes from its text content. If a button only shows an icon, add aria-label="Close dialog" or visually hidden text so screen-reader users hear what it does. Do not put links, inputs, or other buttons inside a button, and never build a clickable div when a button will do. Disabled buttons should be avoided when possible; if you disable one, explain nearby why it is unavailable.',
      },
    ],
    pitfalls: [
      'Omitting type inside a form and triggering an unintended submit.',
      'Building a button from a div with a click handler and forgetting keyboard support.',
      'Leaving an icon-only button with no accessible name.',
      'Putting a link inside a button.',
    ],
    checks: [
      {
        question: 'What is the default type of a <button> inside a <form>?',
        options: ['button', 'submit', 'reset', 'none'],
        correctIndex: 1,
        explanation: 'Inside a form, a button without a type attribute acts as a submit button. Set type="button" for other actions.',
      },
      {
        question: 'How should an icon-only close button be labelled for screen readers?',
        options: [
          'Add title="x" only.',
          'Add aria-label="Close dialog" (or visually hidden text).',
          'Rely on the X icon’s SVG path.',
          'Add placeholder="Close".',
        ],
        correctIndex: 1,
        explanation: 'Icon-only controls need a programmatic label such as aria-label; the icon itself conveys nothing to assistive technology.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/button', '<button>'), WAI_TUTORIALS, HTML_STANDARD],
  },

  label: {
    bigIdea:
      'The label element gives a form control its visible, programmatic name. Connected with for="id" or by wrapping the control, it is read by screen readers, enlarges the click target, and makes the form usable by touch and keyboard.',
    analogy:
      'A name tag on a door: without it, visitors have to guess what is behind the door. A label tells everyone what the control is for, and clicking the tag opens the door.',
    tryIt:
      'Click the label text in the sandbox preview and watch focus move to the input. Then try wrapping the input inside the label instead of using for and id — both associations are valid.',
    keyTerms: [
      { term: 'for attribute', plain: 'The id of the form control this label describes.' },
      { term: 'Implicit label', plain: 'A label that wraps its input directly, without needing for and id.' },
      { term: 'Accessible name', plain: 'The text announced for the control, usually taken from its label.' },
      { term: 'fieldset and legend', plain: 'Used to name a group of related controls such as radio buttons.' },
    ],
    objectives: [
      'Associate every label with its control using for and id.',
      'Use fieldset and legend to label groups of controls.',
      'Explain why placeholder text is not a replacement for a label.',
    ],
    sections: [
      {
        title: 'Associating a label',
        body: 'The most flexible pattern is a label with for pointing to the input’s id. Screen readers announce the label when the input receives focus, and clicking the label focuses the input or toggles a checkbox. Wrapping works too, but the for/id pattern keeps styling simpler when the label and input are laid out separately.',
        code: `<label for="full-name">Full name</label>\n<input id="full-name" name="name" type="text" autocomplete="name">\n\n<!-- Wrapping form -->\n<label>\n  <input type="checkbox" name="terms">\n  I accept the terms\n</label>`,
      },
      {
        title: 'Labels for groups',
        body: 'A group of radio buttons or checkboxes needs a name for the group as a whole. Wrap the group in fieldset and put the question or group title in a legend. Each individual option still gets its own label. If a design truly hides the label, use a visually hidden label or aria-label rather than dropping it.',
        code: `<fieldset>\n  <legend>How should we contact you?</legend>\n  <input id="contact-email" type="radio" name="contact" value="email">\n  <label for="contact-email">Email</label>\n  <input id="contact-phone" type="radio" name="contact" value="phone">\n  <label for="contact-phone">Phone</label>\n</fieldset>`,
      },
    ],
    pitfalls: [
      'Using placeholder text as the only label; it vanishes when typing and has poor contrast.',
      'Writing a label next to an input without linking it through for/id or wrapping.',
      'Pointing for at an id that does not exist or is duplicated.',
      'Leaving each radio button without its own label.',
    ],
    checks: [
      {
        question: 'Which markup correctly labels an input with id="email"?',
        options: [
          '<label for="email">Email</label> <input id="email" type="email">',
          '<label id="email">Email</label> <input type="email">',
          '<input type="email" placeholder="Email">',
          '<div class="label">Email</div> <input type="email">',
        ],
        correctIndex: 0,
        explanation: 'The label’s for attribute matches the input’s id, creating a programmatic and clickable association.',
      },
      {
        question: 'What is the correct element for naming a group of radio buttons?',
        options: ['<caption>', '<legend> inside <fieldset>', '<label for="group">', '<h6>'],
        correctIndex: 1,
        explanation: 'fieldset groups related controls, and its legend names the group; each radio still gets its own label.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/label', '<label>'), { label: 'W3C WAI · Forms tutorial', href: 'https://www.w3.org/WAI/tutorials/forms/' }, HTML_STANDARD],
  },

  select: {
    bigIdea:
      'The select element creates a drop-down list of options. It gives you a familiar, keyboard-accessible picker for choosing one or more values from a known set, without writing a custom menu.',
    analogy:
      'A printed restaurant menu: you choose one dish from a fixed list. If you wanted to invent your own dish, a menu would be the wrong tool — that is what a text input is for.',
    tryIt:
      'Add the selected attribute to the second option in the sandbox and see which choice appears first. Then set size="3" to turn the dropdown into a visible list box.',
    keyTerms: [
      { term: 'option', plain: 'One choice inside a select element.' },
      { term: 'selected', plain: 'Marks which option is chosen initially.' },
      { term: 'multiple', plain: 'Allows more than one option to be selected at once.' },
      { term: 'size', plain: 'How many options are visible at once instead of a dropdown.' },
    ],
    objectives: [
      'Build a labelled select with options and a sensible default.',
      'Choose select for known choices and inputs or datalist for free text or suggestions.',
      'Understand why native select is safer than a custom div dropdown.',
    ],
    sections: [
      {
        title: 'When to use select',
        body: 'Use select when users pick from a short, known list: country, plan, time zone, or quantity. Give it a label, a name, and a first option such as “Choose a plan” with an empty value so you can detect an unanswered field. Each option should have a value the server understands, while its text stays human-friendly.',
        code: `<label for="plan">Billing plan</label>\n<select id="plan" name="plan" required>\n  <option value="">Choose a plan</option>\n  <option value="starter">Starter — £0</option>\n  <option value="team" selected>Team — £12</option>\n  <option value="business">Business — £39</option>\n</select>`,
      },
      {
        title: 'Native menus versus custom widgets',
        body: 'Native select controls work with keyboards, screen readers, and mobile pickers out of the box. A custom dropdown built from divs must recreate focus management, arrow keys, Escape, type-ahead, and ARIA states, and most implementations miss something. If users need to type a value that is not in the list, use an input with a datalist instead of forcing them into a select.',
      },
    ],
    pitfalls: [
      'No associated label, leaving the select unannounced.',
      'Using a select for a free-form value such as a city when users need to type their own.',
      'Rebuilding a select as divs with click handlers and broken keyboard behaviour.',
      'Omitting a blank placeholder option when a choice is required.',
    ],
    checks: [
      {
        question: 'When is a select element a poor choice?',
        options: [
          'Choosing a country from a list of 20',
          'Choosing a plan from three fixed options',
          'Entering a city when users may live anywhere in the world',
          'Selecting a delivery time slot',
        ],
        correctIndex: 2,
        explanation: 'If users need to type an arbitrary value, an input is appropriate; a select only offers fixed options.',
      },
      {
        question: 'Why prefer native <select> over a custom div dropdown?',
        options: [
          'It is easier to style with gradients.',
          'It already supports keyboard navigation and screen-reader semantics.',
          'It can hold more than 100 options.',
          'It automatically submits without a form.',
        ],
        correctIndex: 1,
        explanation: 'Native controls come with focus, keyboard, and ARIA behaviour that custom widgets must rebuild and often get wrong.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/select', '<select>'), mdnHtml('Element/option', '<option>'), { label: 'W3C WAI · Forms tutorial', href: 'https://www.w3.org/WAI/tutorials/forms/' }, HTML_STANDARD],
  },

  textarea: {
    bigIdea:
      'The textarea element creates a multi-line text field for comments, messages, bios, or addresses. Unlike input, it needs an opening and closing tag, and its initial value goes between them.',
    analogy:
      'A single-line input is a sticky note; textarea is a full sheet of lined paper. You use it when the answer needs several lines.',
    tryIt:
      'Put a default message between the opening and closing textarea tags in the sandbox. Then resize the box in the preview — the resize handle is part of the native control.',
    keyTerms: [
      { term: 'rows and cols', plain: 'Attributes that suggest the visible height and width in character units.' },
      { term: 'Initial value', plain: 'Text placed between the opening and closing tags.' },
      { term: 'maxlength', plain: 'Limits the number of characters a user can enter.' },
      { term: 'resize', plain: 'The CSS property that allows or blocks dragging the corner to resize.' },
    ],
    objectives: [
      'Create a labelled multi-line field with textarea.',
      'Set an initial value between the tags rather than with a value attribute.',
      'Size the box with CSS and keep resizing available where it helps.',
    ],
    sections: [
      {
        title: 'Multi-line input',
        body: 'The textarea element accepts text on multiple lines, and its content is whatever sits between the opening and closing tags. rows and cols set a rough initial size, but CSS width and min-height give more predictable layouts across fonts and screens. Always pair it with a visible label and a name for submission.',
        code: `<label for="feedback">What could we improve?</label>\n<textarea id="feedback" name="feedback" rows="5" maxlength="1000">\nThe guide was clear, but I would like more examples.\n</textarea>`,
      },
      {
        title: 'Sizing and validation',
        body: 'Let users resize the textarea vertically so they can reread long answers; only disable resize when layout truly requires it. maxlength prevents overly long submissions, but show a helpful note rather than silently cutting text. If you need rich text, build an accessible editor with proper ARIA rather than trying to force formatting into plain textarea.',
      },
    ],
    pitfalls: [
      'Using a value attribute, which does not set the textarea’s content.',
      'Forgetting the closing tag, which swallows the rest of the form.',
      'Locking height and disabling resize so users cannot review long text.',
      'Using placeholder alone instead of a label.',
    ],
    checks: [
      {
        question: 'How do you give a textarea an initial value?',
        options: [
          'With a value attribute',
          'Put the text between the opening and closing tags',
          'With a placeholder attribute',
          'With a default attribute',
        ],
        correctIndex: 1,
        explanation: 'Unlike input, textarea is a container element; its default content goes between the tags.',
      },
      {
        question: 'Which pair of attributes gives a textarea a sensible starting size?',
        options: ['width and height', 'rows and cols', 'size and max', 'lines and chars'],
        correctIndex: 1,
        explanation: 'rows and cols suggest the visible height and width in characters; CSS can refine the exact dimensions.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/textarea', '<textarea>'), WAI_TUTORIALS, HTML_STANDARD],
  },

  optgroup: {
    bigIdea:
      'The optgroup element groups related options inside a select list under a shared heading. The heading is set with the label attribute, and the group’s options remain choices while the group label itself cannot be selected.',
    analogy:
      'A restaurant menu divided into “Starters”, “Mains”, and “Desserts”. The section headings organise the dishes but are not dishes you can order.',
    tryIt:
      'Wrap the options in the sandbox select inside two optgroup elements with labels. Then add disabled to one group to see how a whole category can be unavailable.',
    keyTerms: [
      { term: 'optgroup', plain: 'A group of related option elements inside a select.' },
      { term: 'label attribute', plain: 'The text shown as the group heading; required on optgroup.' },
      { term: 'disabled', plain: 'Disables every option in the group at once.' },
    ],
    objectives: [
      'Group related options under meaningful optgroup labels.',
      'Explain why the group label is not a selectable option.',
      'Disable an entire group when none of its choices apply.',
    ],
    sections: [
      {
        title: 'Grouping options',
        body: 'When a select has more than a handful of choices, grouping helps users scan it. Each optgroup carries its heading in the label attribute and may contain only option elements. Screen readers announce the group name when moving through options, so “Fruit” followed by “Apple” is clearer than a flat list of produce.',
        code: `<label for="snack">Choose a snack</label>\n<select id="snack" name="snack">\n  <optgroup label="Fruit">\n    <option value="apple">Apple</option>\n    <option value="banana">Banana</option>\n  </optgroup>\n  <optgroup label="Nuts">\n    <option value="almonds">Almonds</option>\n    <option value="walnuts">Walnuts</option>\n  </optgroup>\n</select>`,
      },
      {
        title: 'Disabled groups and limits',
        body: 'Adding disabled to an optgroup disables all its options while keeping the heading visible, which is useful for showing a category that is temporarily unavailable. Do not nest optgroups inside each other, and keep group labels short. If options are not selectable choices — for example, headings in a navigation menu — use a real heading or separator instead of an optgroup.',
      },
    ],
    pitfalls: [
      'Writing text directly in optgroup instead of using its label attribute.',
      'Nesting optgroup inside another optgroup.',
      'Using optgroup when you merely want a non-selectable divider between options.',
    ],
    checks: [
      {
        question: 'Which attribute provides the visible heading for an <optgroup>?',
        options: ['title', 'name', 'label', 'aria-label'],
        correctIndex: 2,
        explanation: 'optgroup uses the label attribute for its group heading, which browsers display and screen readers announce.',
      },
      {
        question: 'What is a valid child of <optgroup>?',
        options: ['<option> only', 'Any phrasing content', '<li> elements', 'Nested <optgroup> elements'],
        correctIndex: 0,
        explanation: 'An optgroup groups option elements; arbitrary text or nested groups are invalid.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/optgroup', '<optgroup>'), HTML_STANDARD],
  },

  datalist: {
    bigIdea:
      'The datalist element supplies a list of suggested values for an input through the input’s list attribute. Users can pick a suggestion or type anything else, so it works like autocomplete rather than a fixed dropdown.',
    analogy:
      'The suggestion bar above a search box: it offers likely completions but never stops you from typing something completely different.',
    tryIt:
      'Type in the input in the sandbox preview. The browser may show the datalist suggestions as you type; pick one, then type a value not on the list to confirm it is still allowed.',
    keyTerms: [
      { term: 'list attribute', plain: 'On an input, the id of the datalist that supplies suggestions.' },
      { term: 'option value', plain: 'Each suggested value inside the datalist.' },
      { term: 'Suggestions vs choices', plain: 'Datalist suggests; select restricts input to listed options.' },
    ],
    objectives: [
      'Connect an input to a datalist using matching list and id values.',
      'Decide between datalist, select, and a plain input.',
      'Account for browser differences in how suggestions are displayed.',
    ],
    sections: [
      {
        title: 'Suggestions without restrictions',
        body: 'Give the input a list attribute matching the datalist’s id. Each option inside datalist sets a suggested value. Because the user can still type a new value, datalist is a good fit for cities, browsers, or product names where the list helps but is not exhaustive. If the answer must be one of the listed values, use select instead.',
        code: `<label for="browser">Preferred browser</label>\n<input id="browser" name="browser" list="browser-options">\n<datalist id="browser-options">\n  <option value="Chrome"></option>\n  <option value="Firefox"></option>\n  <option value="Safari"></option>\n</datalist>`,
      },
      {
        title: 'Support and accessibility',
        body: 'Browsers differ in how they render datalist suggestions, especially on mobile and Safari, so never rely on an exact appearance. The input still needs a proper label and validation; datalist is a convenience, not a guarantee. In modern browsers the input and suggestions are exposed as a combobox, but test with a keyboard and screen reader if the field is critical.',
      },
    ],
    pitfalls: [
      'Using datalist when only listed values should be accepted; select is the right tool there.',
      'Mismatching the input’s list value and the datalist’s id.',
      'Assuming every browser shows suggestions identically.',
      'Omitting a label because suggestions seem self-explanatory.',
    ],
    checks: [
      {
        question: 'What happens when a user types a value not listed in a datalist?',
        options: [
          'The input rejects the value.',
          'The value is still accepted; datalist only suggests.',
          'The form cannot be submitted.',
          'The browser adds the value to the datalist.',
        ],
        correctIndex: 1,
        explanation: 'Datalist provides autocomplete suggestions while leaving the input free to accept any text.',
      },
      {
        question: 'Which markup connects an input to its datalist?',
        options: [
          '<input id="city" list="cities"> with <datalist id="cities">',
          '<input name="cities"> with <datalist name="city">',
          '<input datalist="cities"> with <datalist id="cities">',
          '<input for="cities"> with <datalist list="city">',
        ],
        correctIndex: 0,
        explanation: 'The input’s list attribute must match the id of the datalist element.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 5,
    docs: [mdnHtml('Element/datalist', '<datalist>'), mdnHtml('Element/input', '<input list>'), HTML_STANDARD],
  },

  output: {
    bigIdea:
      'The output element displays the result of a calculation or script, such as a total or score. Its for attribute lists the ids of the inputs that contributed, and its content is updated by JavaScript as those inputs change.',
    analogy:
      'The display window on a calculator: the buttons you press are inputs, and the number shown in the window is the output.',
    tryIt:
      'Move the sliders in the sandbox and watch the total update. Notice how the output element is tied to both inputs through the for attribute.',
    keyTerms: [
      { term: 'for attribute', plain: 'A space-separated list of input ids that affect this result.' },
      { term: 'Calculated result', plain: 'A value produced from other inputs rather than typed directly.' },
      { term: 'Live region', plain: 'Content that assistive technology announces when it changes.' },
    ],
    objectives: [
      'Use output to present a calculated result inside a form.',
      'Connect outputs to their source inputs with for.',
      'Update the output with textContent so screen readers notice changes.',
    ],
    sections: [
      {
        title: 'Showing a calculation result',
        body: 'Place output inside or near the form and give it a name or id so your script can find it. The for attribute lists the ids of the inputs that feed the calculation, which documents the relationship. Update the element’s textContent in an input event handler so the displayed result follows the inputs immediately. output is not a replacement for a submit button or a field the user edits.',
        code: `<form oninput="total.value = quantity.valueAsNumber * price.valueAsNumber">\n  <label for="quantity">Quantity</label>\n  <input id="quantity" name="quantity" type="number" value="1" min="0">\n  <label for="price">Price</label>\n  <input id="price" name="price" type="number" value="12" min="0">\n  <p>Total: <output name="total" for="quantity price">£12</output></p>\n</form>`,
      },
      {
        title: 'Announcing updates',
        body: 'The output element has an implicit status role in modern browsers, which means assistive technology may announce changes politely without interrupting the user. If you are updating it rapidly, avoid flooding announcements by debouncing or only announcing on blur for long forms. Do not use output for static labels or for editable content — use span for static text and input or textarea for fields.',
      },
    ],
    pitfalls: [
      'Using output for static text that never changes.',
      'Forgetting the for attribute, leaving the relationship to inputs undocumented.',
      'Updating the output with innerHTML from untrusted input, which can introduce script injection.',
      'Expecting output to submit its value automatically; name lets it be submitted, but most results are derived.',
    ],
    checks: [
      {
        question: 'Which element is designed to show the result of a calculation from other form inputs?',
        options: ['<samp>', '<output>', '<label>', '<caption>'],
        correctIndex: 1,
        explanation: 'output represents the result of a calculation or script; samp is for sample program output.',
      },
      {
        question: 'What is the purpose of the for attribute on <output>?',
        options: [
          'It sets the output’s font size.',
          'It lists the ids of inputs that contribute to the result.',
          'It associates a label with the output for clicking.',
          'It submits the form automatically.',
        ],
        correctIndex: 1,
        explanation: 'for connects the output to the inputs that affect it, documenting the relationship in markup.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 5,
    docs: [mdnHtml('Element/output', '<output>'), HTML_STANDARD],
  },
};

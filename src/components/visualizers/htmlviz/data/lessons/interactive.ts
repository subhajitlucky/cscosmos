import {
  HTML_STANDARD,
  WCAG_22,
  WAI_TUTORIALS,
  mdnGuide,
  mdnHtml,
  type HtmlLesson,
} from './types';

export const INTERACTIVE_LESSONS: Record<string, HtmlLesson> = {
  details: {
    bigIdea:
      'The details element creates a native disclosure widget: a small control the user can open and close to reveal extra content, with no JavaScript required. Its visible label is supplied by a summary element.',
    analogy:
      'A fold-out panel on a paper map or a FAQ leaflet: the question is visible, and you unfold it only when you want the answer.',
    tryIt:
      'Toggle the summary in the sandbox preview, then add the open attribute to details so the content starts expanded. Try two details blocks side by side to see that each toggles independently.',
    keyTerms: [
      { term: 'Disclosure widget', plain: 'A control that shows or hides extra content on demand.' },
      { term: 'open attribute', plain: 'A boolean attribute that makes details start expanded.' },
      { term: 'name attribute', plain: 'Gives several details elements the same group so only one can be open at a time.' },
    ],
    objectives: [
      'Build a no-JavaScript disclosure with details and summary.',
      'Control the initial state with the open attribute.',
      'Explain how keyboard users open and close the widget.',
    ],
    sections: [
      {
        title: 'Native disclosure, no JavaScript',
        body: 'Place a summary as the first child of details; everything after it is the hidden content. Clicking or tapping the summary toggles the panel, and keyboard users can focus the summary and press Enter or Space. Browsers expose the expanded or collapsed state automatically, which is hard to replicate correctly with custom divs.',
        code: `<details>\n  <summary>What is the refund window?</summary>\n  <p>You can request a full refund within 30 days of purchase.</p>\n</details>\n\n<details open>\n  <summary>Shipping times</summary>\n  <p>Standard delivery takes 3–5 working days.</p>\n</details>`,
      },
      {
        title: 'Grouping panels and styling',
        body: 'When details elements share a name attribute, browsers treat them as an exclusive accordion: opening one closes the others. Style the summary with padding, cursor: pointer, and the ::marker pseudo-element rather than removing the disclosure triangle, so users can still tell the panel is interactive. Do not hide essential step-by-step instructions inside a collapsed panel by default.',
      },
    ],
    pitfalls: [
      'Building a custom clickable div accordion when details already provides the behaviour.',
      'Putting summary somewhere other than the first child of details.',
      'Hiding the disclosure marker without adding another clear visual cue.',
    ],
    checks: [
      {
        question: 'Which element provides the visible clickable label for a details panel?',
        options: ['<label>', '<summary>', '<legend>', '<caption>'],
        correctIndex: 1,
        explanation: 'summary must be the first child of details and supplies the disclosure label.',
      },
      {
        question: 'How can you make a details panel start open when the page loads?',
        options: [
          'Add the open attribute to details.',
          'Add checked to summary.',
          'Wrap it in a dialog.',
          'Use CSS display: block.',
        ],
        correctIndex: 0,
        explanation: 'The boolean open attribute makes details render expanded initially.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/details', '<details>'), WAI_TUTORIALS, HTML_STANDARD],
  },

  summary: {
    bigIdea:
      'The summary element is the visible trigger and label for a details panel. It must be the first child of details, and it is what keyboard and screen-reader users focus to expand or collapse the content.',
    analogy:
      'The tab on a pull-out drawer: it names what is inside and gives your hand something to grab.',
    tryIt:
      'In the sandbox, click the summary or press Tab to focus it, then press Enter. Edit the summary text to see how it becomes the accessible name of the disclosure control.',
    keyTerms: [
      { term: 'Disclosure trigger', plain: 'The focusable control that opens and closes details.' },
      { term: 'First child', plain: 'The summary must appear immediately inside details before any other content.' },
      { term: '::marker', plain: 'The CSS pseudo-element that styles the default disclosure triangle.' },
    ],
    objectives: [
      'Write a clear, descriptive summary label for every details panel.',
      'Keep summary as the first child of details.',
      'Style the disclosure marker without removing the interaction cue.',
    ],
    sections: [
      {
        title: 'The trigger and its accessible name',
        body: 'The text inside summary becomes the accessible name announced for the disclosure control. Write it as a question or clear label — “What is the refund window?” is far better than “Click here”. If a details element has no summary, browsers display a generic label such as “Details”, which gives users no idea what will open.',
        code: `<details>\n  <summary>What payment methods do you accept?</summary>\n  <p>We accept major debit and credit cards, and bank transfer for annual plans.</p>\n</details>`,
      },
      {
        title: 'One summary per details',
        body: 'Only the first summary child is the disclosure trigger; additional summaries are treated as ordinary content. Keep the label short enough to scan but specific enough to set expectations. Do not wrap interactive elements such as links or buttons inside summary, because activating them conflicts with toggling the panel.',
      },
    ],
    pitfalls: [
      'Placing summary outside details or after other content inside it.',
      'Using vague labels such as “More” or “Click here”.',
      'Putting a link or button inside summary.',
    ],
    checks: [
      {
        question: 'Where must <summary> appear?',
        options: [
          'Anywhere inside details',
          'As the first child of details',
          'Inside the head element',
          'Immediately after the closing details tag',
        ],
        correctIndex: 1,
        explanation: 'summary is only recognised as the disclosure label when it is the first child of details.',
      },
      {
        question: 'Which summary label is most helpful?',
        options: ['More', 'Click here', 'What is the refund window?', 'Details'],
        correctIndex: 2,
        explanation: 'A specific question tells the user what will appear and works well as the control’s accessible name.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 3,
    docs: [mdnHtml('Element/summary', '<summary>'), HTML_STANDARD],
  },

  dialog: {
    bigIdea:
      'The dialog element creates a native dialog box or modal window. Opened with showModal(), it moves focus inside, makes the rest of the page inert, closes with Escape, and provides a backdrop — all without a third-party modal library.',
    analogy:
      'A stage spotlight: while a dialog is open, the rest of the theatre dims and attention stays on the scene in the spotlight until it closes.',
    tryIt:
      'In the sandbox, click the button to open the modal. Press Escape or choose Cancel to close it, and notice that focus returns to the button that opened it.',
    keyTerms: [
      { term: 'Modal dialog', plain: 'A dialog that blocks interaction with the rest of the page until it is dismissed.' },
      { term: 'showModal()', plain: 'The JavaScript method that opens a dialog as a modal with backdrop and focus handling.' },
      { term: 'method="dialog"', plain: 'A form attribute that closes the parent dialog when a submit button is pressed.' },
      { term: 'Accessible name', plain: 'A title, usually via aria-labelledby, so screen readers announce what the dialog is.' },
    ],
    objectives: [
      'Create a native modal dialog with showModal() and close it from a form.',
      'Give the dialog an accessible name with aria-labelledby.',
      'Explain the focus and Escape-key behaviour that native dialog provides.',
    ],
    sections: [
      {
        title: 'Native modal dialogs',
        body: 'Mark up the dialog content directly in the page and open it with dialog.showModal(). The browser adds a backdrop, traps keyboard focus inside the dialog, closes on Escape, and returns focus to the triggering control. The open attribute alone only shows the dialog inline without modal behaviour, so use showModal() for confirmations and focused tasks.',
        code: `<dialog id="confirm-dialog" aria-labelledby="confirm-title">\n  <h2 id="confirm-title">Delete this draft?</h2>\n  <p>This cannot be undone.</p>\n  <form method="dialog">\n    <button value="cancel">Cancel</button>\n    <button value="delete">Delete draft</button>\n  </form>\n</dialog>\n\n<button type="button" onclick="confirmDialog.showModal()">Delete draft</button>`,
      },
      {
        title: 'Labelling and closing well',
        body: 'Every dialog needs an accessible name: point aria-labelledby at its heading or use aria-label. Use a form with method="dialog" so the close buttons work natively, and listen for the close event if you need to act on the chosen value. Do not put the page’s only copy of critical information inside a dialog that cannot be reopened, and let the native close button handle dismissal.',
        code: `const dialog = document.querySelector('#confirm-dialog');\ndialog.addEventListener('close', () => {\n  if (dialog.returnValue === 'delete') {\n    deleteDraft();\n  }\n});`,
      },
    ],
    pitfalls: [
      'Adding only the open attribute and expecting modal focus trapping and Escape handling.',
      'Forgetting an accessible name such as aria-labelledby on the dialog.',
      'Rebuilding a custom modal with divs and broken focus management instead of using dialog.',
    ],
    checks: [
      {
        question: 'Which method opens a dialog as a true modal with focus trapping and a backdrop?',
        options: ['open()', 'showModal()', 'setAttribute("open", "")', 'display: block'],
        correctIndex: 1,
        explanation: 'showModal() gives the dialog modal behaviour, including inert background content and Escape handling.',
      },
      {
        question: 'How should you give a dialog an accessible name?',
        options: [
          'Rely on the first paragraph inside it.',
          'Use aria-labelledby pointing to its heading, or aria-label.',
          'Add placeholder text to the dialog.',
          'Set a title attribute on the backdrop.',
        ],
        correctIndex: 1,
        explanation: 'aria-labelledby (or aria-label) gives the dialog a programmatic name that screen readers announce on open.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 6,
    docs: [mdnHtml('Element/dialog', '<dialog>'), mdnGuide('Web/API/HTMLDialogElement/showModal', 'HTMLDialogElement.showModal()'), WCAG_22, HTML_STANDARD],
  },
};

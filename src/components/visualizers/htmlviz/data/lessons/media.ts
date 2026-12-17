import {
  HTML_STANDARD,
  WCAG_22,
  mdnHtml,
  type HtmlLesson,
} from './types';

export const MEDIA_LESSONS: Record<string, HtmlLesson> = {
  a: {
    bigIdea:
      'The anchor element turns text or an image into a hyperlink that navigates to another page, a section on the same page, a file, or an email address. Its destination lives in the href attribute, and its text should make sense on its own.',
    analogy:
      'A signpost pointing down a road. The words on the sign tell you where you will end up; “click here” would be a blank signpost.',
    tryIt:
      'Edit the link text in the sandbox from “Click here” to “Read the refund policy”. Then tab to the link to see its focus ring and notice how the purpose is clear without the surrounding sentence.',
    keyTerms: [
      { term: 'href', plain: 'The hyperlink destination: a URL, #fragment, email address, or file.' },
      { term: 'Link text', plain: 'The visible words that become the link’s accessible name.' },
      { term: 'Fragment link', plain: 'A link like #section that jumps to an element with that id on the same page.' },
      { term: 'rel attribute', plain: 'Describes the relationship between pages, such as noopener or noreferrer.' },
    ],
    objectives: [
      'Create links with the a element and a clear href destination.',
      'Write link text that makes sense when read out of context.',
      'Warn users before opening links in a new tab.',
    ],
    sections: [
      {
        title: 'Anatomy of a link',
        body: 'The href attribute is what makes an a element interactive: without it, the text is just a placeholder and is not focusable. The content between the tags can be text or an image, but it must describe the destination. Link to pages and sections rather than using JavaScript click handlers on divs or spans.',
        code: `<a href="/pricing">View pricing plans</a>\n<a href="#shipping">Jump to shipping options</a>\n<a href="mailto:hello@example.com">Email support</a>`,
      },
      {
        title: 'Link text and new tabs',
        body: 'Screen-reader users often navigate by pulling up a list of all links on the page, so every link needs meaningful text. Avoid “click here” or “read more” on their own; include the subject: “Read the refund policy”. If a link opens in a new tab with target="_blank", add rel="noopener noreferrer" and mention the new tab in the text or an accessible label.',
        code: `<a href="/report.pdf" target="_blank" rel="noopener noreferrer">\n  Annual report (opens in a new tab)\n</a>`,
      },
    ],
    pitfalls: [
      'Attaching click handlers to div or span instead of using a real anchor.',
      'Using vague link text such as “Click here” or “Read more”.',
      'Opening new tabs without warning, which can confuse people using screen readers or back navigation.',
      'Leaving href off an a element and expecting it to be keyboard focusable.',
    ],
    checks: [
      {
        question: 'Which link text is most accessible when a screen reader lists all links on the page?',
        options: ['Click here', 'Read more', 'Read the 2026 refund policy', 'Link'],
        correctIndex: 2,
        explanation: 'The link names its destination out of context, so users can decide whether to follow it from a link list.',
      },
      {
        question: 'What does target="_blank" do, and what should accompany it?',
        options: [
          'It downloads the file; no other attribute is needed.',
          'It opens the link in a new tab; add rel="noopener noreferrer" and warn the user.',
          'It opens a modal window; add aria-modal.',
          'It reloads the current page; add autofocus.',
        ],
        correctIndex: 1,
        explanation: 'target="_blank" opens a new browsing context. Pair it with rel="noopener noreferrer" and a clear warning for users.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 4,
    docs: [mdnHtml('Element/a', '<a>'), { label: 'WCAG 2.2 · Link Purpose (2.4.4)', href: 'https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context.html' }, HTML_STANDARD],
  },

  img: {
    bigIdea:
      'The img element embeds an image into the page. It needs a src for the image file, an alt attribute describing what the image conveys, and ideally width and height so the layout does not jump while it loads.',
    analogy:
      'Imagine describing a photo to a friend on the phone. The alt text is the short description you would give — not “a photo” but what the photo shows or why it matters here.',
    tryIt:
      'Rewrite the alt text in the sandbox so it explains the image’s purpose: what does a visitor need to know if they cannot see it? Then try alt="" on a purely decorative image.',
    keyTerms: [
      { term: 'src', plain: 'The URL of the image file to display.' },
      { term: 'alt text', plain: 'A text alternative read by screen readers and shown if the image fails to load.' },
      { term: 'Decorative image', plain: 'An image that adds no information, marked with alt="" so it is skipped.' },
      { term: 'Layout shift', plain: 'Content jumping as images load without reserved space.' },
    ],
    objectives: [
      'Write alt text that describes the image’s purpose in context.',
      'Mark decorative images with an empty alt attribute.',
      'Reserve image space with width and height, and use modern loading attributes.',
    ],
    sections: [
      {
        title: 'The alt attribute decides meaning',
        body: 'Every img needs an alt attribute. Describe what matters in context: on a recipe page, alt="A golden loaf cooling on a rack" helps; on a decorative divider, alt="" is correct. For an image inside a link, alt should describe the link destination, not the picture. Do not start with “image of” or “picture of” — screen readers already announce it as an image.',
        code: `<!-- Informative image -->\n<img src="chart.png" alt="Monthly revenue rose 20% from May to June">\n\n<!-- Decorative image -->\n<img src="divider.svg" alt="">\n\n<!-- Linked logo -->\n<a href="/"><img src="logo.svg" alt="Acme home"></a>`,
      },
      {
        title: 'Loading and layout stability',
        body: 'Give images width and height attributes so the browser reserves the right aspect ratio before the file downloads, reducing layout shift. Add loading="lazy" to images below the fold so they do not compete with above-the-fold content. Use srcset and sizes when the same image should be delivered at different resolutions.',
        code: `<img\n  src="hero-800.jpg"\n  srcset="hero-400.jpg 400w, hero-800.jpg 800w, hero-1600.jpg 1600w"\n  sizes="(max-width: 600px) 100vw, 800px"\n  width="800" height="450"\n  alt="Team planning on a whiteboard">`,
      },
    ],
    pitfalls: [
      'Omitting alt entirely or writing alt="image".',
      'Giving decorative images long descriptions instead of alt="".',
      'Loading full-size images on every screen without width, height, or responsive sources.',
      'Using meaningful text baked into an image with no text alternative.',
    ],
    checks: [
      {
        question: 'A decorative background swirl adds no information. What should its alt attribute be?',
        options: ['alt="decorative swirl"', 'alt=""', 'Omit alt completely', 'alt="background"'],
        correctIndex: 1,
        explanation: 'An empty alt tells screen readers to skip a purely decorative image; omitting alt makes the file name get read instead.',
      },
      {
        question: 'Why add width and height attributes to an img?',
        options: [
          'They compress the image file automatically.',
          'They reserve space so the page does not jump while the image loads.',
          'They make the image keyboard focusable.',
          'They are required for screen readers to read alt text.',
        ],
        correctIndex: 1,
        explanation: 'Known dimensions let the browser calculate the aspect ratio early, reducing layout shift as images load.',
      },
    ],
    difficulty: 'Beginner',
    minutes: 5,
    docs: [mdnHtml('Element/img', '<img>'), { label: 'W3C WAI · Images tutorial', href: 'https://www.w3.org/WAI/tutorials/images/' }, HTML_STANDARD],
  },

  video: {
    bigIdea:
      'The video element embeds a video player directly in the page. It supports native controls, multiple source formats, a poster image, captions through track elements, and fallback text for browsers that cannot play video.',
    analogy:
      'A built-in DVD player: it comes with play, pause, and volume buttons, a cover image on the front, and optional subtitles so more people can follow along.',
    tryIt:
      'Add controls to the video in the sandbox so the player is usable, then add a poster attribute for the preview image. Notice the fallback text that appears only if playback is unsupported.',
    keyTerms: [
      { term: 'controls', plain: 'Shows the browser’s play, pause, volume, and fullscreen buttons.' },
      { term: 'source', plain: 'A child element offering one video file format to the browser.' },
      { term: 'track', plain: 'A timed text file, such as captions or subtitles, attached to the video.' },
      { term: 'poster', plain: 'An image shown before playback begins.' },
    ],
    objectives: [
      'Embed a video with native controls and multiple source formats.',
      'Provide captions with the track element and a text transcript where needed.',
      'Avoid autoplaying video with sound and provide a fallback message.',
    ],
    sections: [
      {
        title: 'Native playback controls',
        body: 'Without controls, visitors cannot play, pause, or adjust volume unless you build a custom interface. Keep native controls unless you have a strong reason to replace them, because they are already keyboard accessible and familiar. Use multiple source children so browsers can pick a format they support, and include fallback text inside the video element for older browsers.',
        code: `<video controls width="640" poster="preview.jpg">\n  <source src="demo.webm" type="video/webm">\n  <source src="demo.mp4" type="video/mp4">\n  <track kind="captions" src="captions.vtt" srclang="en" label="English" default>\n  Your browser does not support the video tag.\n  <a href="demo.mp4">Download the video</a>.\n</video>`,
      },
      {
        title: 'Captions and alternatives',
        body: 'Captions help deaf and hard-of-hearing users, people watching without sound, and anyone in a noisy room. Add a captions track with kind="captions", a WebVTT file, and a matching srclang. For recorded talks or tutorials, publish a transcript too so people can read or search the content. If you autoplay for atmosphere, keep it muted and never autoplay speech.',
      },
    ],
    pitfalls: [
      'Omitting controls so the video cannot be played or paused.',
      'Autoplaying video with sound, which startles and distracts users.',
      'Publishing video with speech but no captions or transcript.',
      'Using video alone to convey essential information with no text alternative.',
    ],
    checks: [
      {
        question: 'Which attribute gives visitors the browser’s built-in play, pause, and volume controls?',
        options: ['autoplay', 'controls', 'loop', 'poster'],
        correctIndex: 1,
        explanation: 'controls displays the native playback interface. autoplay starts playback, and poster is just the preview image.',
      },
      {
        question: 'How do you add captions to a video element?',
        options: [
          'Put the caption text in the alt attribute.',
          'Add a track child with kind="captions" and a WebVTT source.',
          'Use a caption element inside video.',
          'Add subtitles="true".',
        ],
        correctIndex: 1,
        explanation: 'Timed text is attached through the track element; kind="captions" marks it as captions for the audio.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 6,
    docs: [mdnHtml('Element/video', '<video>'), mdnHtml('Element/track', '<track>'), { label: 'W3C WAI · Audio and video', href: 'https://www.w3.org/WAI/media/av/' }, HTML_STANDARD],
  },

  picture: {
    bigIdea:
      'The picture element lets you offer several image candidates and lets the browser choose the best one based on screen size, pixel density, or supported formats. It always ends with an img element, which supplies the fallback image and the alt text.',
    analogy:
      'A wardrobe with a light jacket, a raincoat, and a heavy coat. You pick the one that suits the weather; the basic outfit underneath is always there.',
    tryIt:
      'Resize the preview in the sandbox after adding two source elements with different media conditions, and watch the wide or narrow crop appear. Then check that the img fallback still has alt text.',
    keyTerms: [
      { term: 'Art direction', plain: 'Choosing a different crop or composition for different screen sizes or layouts.' },
      { term: 'source', plain: 'A candidate image inside picture, optionally with media and type conditions.' },
      { term: 'Fallback img', plain: 'The required img element that actually displays the chosen image and carries alt.' },
    ],
    objectives: [
      'Use picture for art direction or next-generation image formats.',
      'Always include an img fallback with alt text.',
      'Order source conditions so the most specific match wins.',
    ],
    sections: [
      {
        title: 'Why picture exists',
        body: 'When you only need a larger file for bigger screens, img with srcset and sizes is usually enough. picture is for cases where the image itself should change: a cropped portrait version on mobile and a wide landscape version on desktop, or offering AVIF or WebP with a JPEG fallback. The browser checks each source in order and uses the first one it supports and whose media condition matches.',
        code: `<picture>\n  <source\n    media="(min-width: 800px)"\n    srcset="hero-wide.avif 1600w, hero-wide.jpg 1600w"\n    type="image/avif">\n  <source\n    media="(max-width: 799px)"\n    srcset="hero-square.avif 800w, hero-square.jpg 800w"\n    type="image/avif">\n  <img src="hero-wide.jpg" width="1600" height="900" alt="Team reviewing a prototype board">\n</picture>`,
      },
      {
        title: 'Formats, conditions, and alt text',
        body: 'Sources are evaluated in order, so put the most constrained or most modern candidates first. The img child is not optional: it renders the selected source and holds the alt text, width, and height. When you only need resolution switching with the same picture, skip picture and use srcset and sizes on img directly for simpler markup.',
      },
    ],
    pitfalls: [
      'Using picture for simple resolution switching that img srcset already handles.',
      'Omitting the fallback img element or leaving it without alt.',
      'Putting the fallback or looser conditions before more specific sources.',
    ],
    checks: [
      {
        question: 'Which element inside picture actually displays the chosen image and carries the alt text?',
        options: ['<source>', '<img>', '<picture-alt>', '<figure>'],
        correctIndex: 1,
        explanation: 'picture is only a chooser; the nested img renders the selected candidate and provides the accessible text.',
      },
      {
        question: 'When is picture a better choice than a plain img with srcset?',
        options: [
          'Whenever you have more than one image file',
          'When the image crop or composition should change at different screen sizes or when offering alternate formats',
          'When you want to animate the image',
          'When you need the image to be keyboard focusable',
        ],
        correctIndex: 1,
        explanation: 'picture handles art direction and format fallbacks; plain srcset on img is enough for resolution switching of the same image.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 6,
    docs: [mdnHtml('Element/picture', '<picture>'), mdnHtml('Element/img', 'Responsive images'), HTML_STANDARD],
  },

  source: {
    bigIdea:
      'The source element offers one candidate resource to a parent picture, audio, or video element. The browser picks the first source it can use, which lets you provide multiple formats or breakpoints without JavaScript.',
    analogy:
      'A menu of formats handed to the browser: “Here is WebM, here is MP4, here is AVIF.” It picks the first dish it can digest.',
    tryIt:
      'Add a second source to the video in the sandbox with a different type and notice the order. Then remove the type attribute and think about how the browser has to guess.',
    keyTerms: [
      { term: 'type attribute', plain: 'A MIME type such as video/webm or image/avif that lets the browser skip unsupported files.' },
      { term: 'media attribute', plain: 'A media query used inside picture sources to choose based on viewport.' },
      { term: 'srcset', plain: 'A set of image candidates and pixel-density or width descriptors inside picture source.' },
      { term: 'Void element', plain: 'source has no closing tag and cannot contain text.' },
    ],
    objectives: [
      'Offer multiple media formats with source and type.',
      'Order source candidates from most preferred to fallback.',
      'Use picture source attributes correctly without forgetting the img fallback.',
    ],
    sections: [
      {
        title: 'How the browser chooses',
        body: 'Inside video or audio, each source provides a src and a type. The browser checks the type first and skips sources it knows it cannot play, then tries the next; that is why grouping formats together matters. Place the preferred modern format first and the widest-compatibility fallback last. A source never shows anything on its own — it must be inside a media parent.',
        code: `<video controls>\n  <source src="clip.webm" type="video/webm">\n  <source src="clip.mp4" type="video/mp4">\n  Your browser cannot play this video.\n</video>`,
      },
      {
        title: 'source inside picture',
        body: 'In picture, source uses srcset (not src), optionally with media and type. The media query decides whether the source applies; type lets the browser skip a format it does not support. Always end picture with an img carrying alt text. Because selection happens in order, list format-specific or narrower art-direction candidates before broader fallbacks.',
        code: `<picture>\n  <source type="image/avif" srcset="photo.avif">\n  <source type="image/webp" srcset="photo.webp">\n  <img src="photo.jpg" width="1200" height="800" alt="Sunrise over the harbour">\n</picture>`,
      },
    ],
    pitfalls: [
      'Putting source outside a picture, video, or audio element.',
      'Omitting the type attribute when offering multiple formats, so the browser may download a format it cannot play before falling back.',
      'Placing the fallback source first so newer formats are never reached.',
      'Using src on picture sources instead of srcset.',
    ],
    checks: [
      {
        question: 'Why include the type attribute on a video <source>?',
        options: [
          'It sets the video’s title.',
          'It tells the browser the file format so it can skip sources it cannot play.',
          'It turns on captions.',
          'It compresses the video.',
        ],
        correctIndex: 1,
        explanation: 'The MIME type lets the browser choose a compatible source without downloading files it cannot decode.',
      },
      {
        question: 'Which attributes does <source> use inside <picture>?',
        options: [
          'src and controls',
          'srcset, with optional media and type',
          'href and target',
          'poster and track',
        ],
        correctIndex: 1,
        explanation: 'Picture sources use srcset to list candidates and may add media queries and type hints.',
      },
    ],
    difficulty: 'Intermediate',
    minutes: 5,
    docs: [mdnHtml('Element/source', '<source>'), HTML_STANDARD],
  },
};

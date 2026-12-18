import { mdn, spec, type CssLesson } from './types';

export const MOTION_LESSONS: Record<string, CssLesson> = {
  '/transitions': {
    bigIdea:
      'A CSS transition smoothly animates a property from its old value to a new value when something changes, such as hover, focus, or a class toggle. You choose which properties animate, how long it takes, how the speed changes over time, and whether there is a delay.',
    analogy:
      'A light switch flips instantly; a dimmer dial glides from dark to bright. A transition is the dimmer: the destination is still controlled by the state change, but the journey between values is smoothed out.',
    tryIt:
      'Hover or focus the button in the preview. Change `transition-duration` from 200ms to 800ms, then swap `ease-out` for `linear` to feel how timing changes the interaction.',
    keyTerms: [
      { term: 'transition-property', plain: 'The CSS property or properties that should animate.' },
      { term: 'transition-duration', plain: 'How long the animation from start to finish takes.' },
      { term: 'Timing function', plain: 'An easing curve such as ease-out or cubic-bezier() that shapes speed over time.' },
      { term: 'transition-delay', plain: 'How long to wait before starting the transition.' },
    ],
    objectives: [
      'Write transition shorthands for property, duration, timing, and delay.',
      'Animate transform and opacity efficiently instead of layout-heavy properties.',
      'Respect reduced-motion preferences and keep transitions fast enough to feel responsive.',
    ],
    sections: [
      {
        title: 'What transitions can and cannot do',
        body: 'Transitions need a starting value and a changed ending value: hover, focus, a toggled class, or a media query triggers the change. They animate between two states, so they cannot create keyframed multi-step stories or animate an element as it enters the DOM (use @keyframes or a starting class for that). Properties like `display` and `height: auto` do not transition smoothly in older approaches; prefer `transform`, `opacity`, `color`, and `background-color`.',
        code: `.button {\n  background-color: #0f766e;\n  color: #ffffff;\n  transition: background-color 180ms ease-out, transform 180ms ease-out;\n}\n\n.button:hover {\n  background-color: #115e59;\n  transform: translateY(-2px);\n}\n\n.button:active {\n  transform: translateY(0);\n}`,
      },
      {
        title: 'Easing and reduced motion',
        body: '`ease-out` starts fast and slows down, which feels natural for elements entering or lifting. `cubic-bezier()` lets you design a custom curve, and `steps()` produces discrete frames. Add a small delay to stagger items, but keep UI feedback under about 250–300ms so it never feels sluggish. Wrap motion in `prefers-reduced-motion: no-preference` or provide a reduced-motion override that removes transforms and shortens durations.',
        code: `.card {\n  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);\n}\n\n@media (prefers-reduced-motion: no-preference) {\n  .card:hover {\n    transform: translateY(-4px);\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after {\n    transition-duration: 0.01ms !important;\n  }\n}`,
      },
    ],
    pitfalls: [
      'Writing `transition: all 1s`, which animates every changing property and makes behavior unpredictable.',
      'Putting the transition only on the `:hover` rule, so the animation plays going in but snaps back abruptly when leaving.',
      'Relying on hover for essential information; touch and keyboard users may never hover.',
      'Forgetting reduced-motion preferences for movement-heavy transitions.',
    ],
    checks: [
      {
        question: 'Why is `transition: all 0.3s` usually discouraged?',
        options: [
          'The all keyword is invalid CSS.',
          'It animates every changing property, which can cause unexpected motion and poor performance.',
          'It only works on color properties.',
          'It disables hover states completely.',
        ],
        correctIndex: 1,
        explanation: 'Listing only the properties you intend to animate is predictable and avoids accidentally animating layout properties.',
      },
      {
        question: 'Where should the transition declaration go so an element animates both into and out of its hover state?',
        options: [
          'Only inside the :hover rule',
          'On the base element rule, so the transition applies in both directions',
          'Inside a @keyframes block',
          'On the html element only',
        ],
        correctIndex: 1,
        explanation: 'The transition defined on the base rule remains in effect when the hover state is removed, so the return trip is animated too.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/CSS_transitions/Using_CSS_transitions', 'Using CSS transitions'),
      mdn('Web/CSS/transition', 'transition'),
      spec('https://www.w3.org/TR/css-transitions-1/', 'CSS Transitions Level 1'),
    ],
    demo: {
      html: `<div class="stage">\n  <button class="button" type="button">Hover or focus me</button>\n</div>`,
      css: `.stage {\n  display: grid;\n  place-items: center;\n  min-height: 180px;\n  background: #f8fafc;\n  border-radius: 12px;\n}\n\n.button {\n  padding: 12px 18px;\n  border: 0;\n  border-radius: 10px;\n  background: #0f766e;\n  color: #ffffff;\n  font: inherit;\n  font-weight: 700;\n  cursor: pointer;\n  transition: background-color 200ms ease-out, transform 200ms ease-out;\n}\n\n.button:hover {\n  background: #115e59;\n  transform: translateY(-3px);\n}\n\n.button:focus-visible {\n  outline: 3px solid #b45309;\n  outline-offset: 3px;\n}`,
    },
  },

  '/animations': {
    bigIdea:
      'CSS animations use @keyframes to describe a sequence of styles over time and the animation property to run it. Unlike transitions, animations can start on their own, loop, reverse, pause between states, and coordinate multiple keyframe stops.',
    analogy:
      'A transition is a reaction to a change, like a door swinging when pushed. An animation is a choreography script: it tells the door exactly how to open, hold, close, and repeat, whether or not anyone pushes it.',
    tryIt:
      'Change `animation-iteration-count` from `infinite` to `2` and watch the pulse stop after two cycles. Then set `animation-fill-mode: forwards` and see where it ends.',
    keyTerms: [
      { term: '@keyframes', plain: 'A named sequence of from/to or percentage stops describing an animation.' },
      { term: 'animation-duration', plain: 'How long one cycle of the animation takes.' },
      { term: 'animation-fill-mode', plain: 'Controls whether styles from the first or last keyframe persist before and after the animation runs.' },
      { term: 'animation-timing-function', plain: 'The easing curve applied between keyframes.' },
    ],
    objectives: [
      'Define @keyframes and apply them with the animation shorthand.',
      'Control looping, direction, delay, play state, and fill mode.',
      'Keep animations compositor-friendly and disable non-essential loops for reduced motion.',
    ],
    sections: [
      {
        title: 'Keyframes and timing',
        body: 'Percentages inside `@keyframes` mark points along one cycle. The animation shorthand order is `name duration timing-function delay iteration-count direction fill-mode play-state`, though named properties are clearer when there are many values. Animate `transform` and `opacity` for smoothness; animating `width`, `height`, `top`, or `left` triggers layout work on every frame.',
        code: `@keyframes rise {\n  from { opacity: 0; transform: translateY(12px); }\n  to   { opacity: 1; transform: translateY(0); }\n}\n\n.card {\n  animation: rise 320ms ease-out 80ms both;\n}`,
      },
      {
        title: 'Fill modes and accessible motion',
        body: '`animation-fill-mode: both` applies the first keyframe during the delay and keeps the final keyframe after the animation ends, preventing a visible snap back. If an element should be hidden before the animation starts, set that in CSS with `animation-fill-mode: backwards` plus a delay. Pause or remove infinite decorative animations for users with `prefers-reduced-motion: reduce`; for spinners, switch to a static loading indicator or a much slower opacity pulse.',
        code: `@keyframes pulse {\n  50% { opacity: 0.45; }\n}\n\n.status-dot {\n  animation: pulse 1.6s ease-in-out infinite;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .status-dot {\n    animation: none;\n  }\n}`,
      },
    ],
    pitfalls: [
      'Forgetting animation-fill-mode: forwards/both and watching the element jump back at the end.',
      'Leaving an infinite animation running for users who requested reduced motion.',
      'Animating expensive layout properties and causing dropped frames on mobile.',
      'Using animation-duration with no unit; 0 is allowed, but nonzero durations need ms or s.',
    ],
    checks: [
      {
        question: 'Which declaration keeps an element at its final keyframe style after a one-time animation ends?',
        options: [
          'animation-direction: reverse',
          'animation-fill-mode: forwards',
          'animation-play-state: paused',
          'animation-iteration-count: 0',
        ],
        correctIndex: 1,
        explanation: 'fill-mode forwards applies the last keyframe’s values after the animation finishes; both also applies the first keyframe during any delay.',
      },
      {
        question: 'Which properties are generally best to animate for smooth performance?',
        options: ['width and height', 'margin and padding', 'transform and opacity', 'top and left'],
        correctIndex: 2,
        explanation: 'transform and opacity can usually be handled by the compositor without recalculating layout or repainting on every frame.',
      },
    ],
    difficulty: 'Foundation',
    minutes: 5,
    docs: [
      mdn('Web/CSS/CSS_animations/Using_CSS_animations', 'Using CSS animations'),
      mdn('Web/CSS/@keyframes', '@keyframes'),
      spec('https://www.w3.org/TR/css-animations-1/', 'CSS Animations Level 1'),
    ],
    demo: {
      html: `<div class="stage">\n  <div class="pulse" aria-hidden="true"></div>\n  <p class="label">Pulsing status dot</p>\n</div>`,
      css: `@keyframes pulse {\n  0%, 100% { transform: scale(1); opacity: 1; }\n  50% { transform: scale(1.35); opacity: 0.55; }\n}\n\n.stage {\n  display: grid;\n  place-items: center;\n  gap: 12px;\n  min-height: 180px;\n  background: #f8fafc;\n  border-radius: 12px;\n}\n\n.pulse {\n  width: 28px;\n  height: 28px;\n  border-radius: 50%;\n  background: #0f766e;\n  animation: pulse 1.5s ease-in-out infinite;\n}\n\n.label {\n  margin: 0;\n  font-family: system-ui, sans-serif;\n  color: #334155;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .pulse { animation: none; }\n}`,
    },
  },

  '/3d': {
    bigIdea:
      'CSS 3D transforms extend the 2D transform system with rotateX(), rotateY(), translateZ(), and scale3d(). Depth only appears when an ancestor supplies perspective. With transform-style: preserve-3d, children keep their own positions in that shared 3D space, which makes effects like flipping cards and layered scenes possible.',
    analogy:
      'A flat drawing on paper is 2D. Stand the paper up on a tabletop theatre and look from the audience: perspective decides how strong the illusion of depth is, and preserve-3d lets props sit in front of or behind each other.',
    tryIt:
      'Change `.scene` perspective from 800px to 320px and watch the card’s rotation feel more dramatic. Then toggle `transform-style: preserve-3d` off and see the card faces flatten together.',
    keyTerms: [
      { term: 'perspective', plain: 'The distance between the viewer and the z=0 plane; smaller values create stronger depth.' },
      { term: 'perspective-origin', plain: 'The vanishing point position within the perspective container.' },
      { term: 'preserve-3d', plain: 'Makes children participate in the parent’s 3D space rather than flattening into the parent’s plane.' },
      { term: 'backface-visibility', plain: 'Hides an element when its back side faces the viewer.' },
    ],
    objectives: [
      'Set up a 3D scene with perspective on a parent and transforms on the child.',
      'Build a two-sided flip card using rotateY(), preserve-3d, and backface-visibility.',
      'Use 3D transforms sparingly and respect reduced-motion preferences.',
    ],
    sections: [
      {
        title: 'Building a 3D scene',
        body: 'Perspective goes on the parent (the scene) so all children share the same vanishing point. The card uses `transform-style: preserve-3d` so its front and back faces live in the same 3D space. Each face is positioned absolutely over the other; the back starts rotated 180 degrees, and both hide their backfaces. On hover or a toggled class, the card rotates 180 degrees around the Y axis.',
        code: `.scene {\n  perspective: 800px;\n}\n\n.card {\n  position: relative;\n  transform-style: preserve-3d;\n  transition: transform 500ms ease;\n}\n.card:hover { transform: rotateY(180deg); }\n\n.face {\n  position: absolute;\n  inset: 0;\n  backface-visibility: hidden;\n}\n\n.back {\n  transform: rotateY(180deg);\n}`,
      },
      {
        title: 'Transforms, depth, and motion comfort',
        body: '`translateZ()` moves an element toward or away from the viewer along the depth axis, useful for layered cards. Keep perspective moderate: 600–1200px usually feels natural, while tiny values distort heavily. Large 3D rotations and parallax can trigger motion sickness, so put the hover animation inside `prefers-reduced-motion: no-preference` and ensure the card content is readable in its resting state without needing the animation.',
        code: `.layer-deep {\n  transform: translateZ(40px);\n}\n\n@media (prefers-reduced-motion: no-preference) {\n  .card:hover {\n    transform: rotateY(180deg);\n  }\n}`,
      },
    ],
    pitfalls: [
      'Forgetting transform-style: preserve-3d on the card, so child faces are flattened and overlap.',
      'Setting perspective on the element being rotated instead of its parent; each child then gets its own separate perspective origin.',
      'Using very small perspective values that create extreme distortion and motion discomfort.',
      'Putting essential interactions on a face that is hidden by backface-visibility in its resting state.',
    ],
    checks: [
      {
        question: 'Which property on the parent gives child 3D transforms a shared sense of depth?',
        options: ['transform: rotateX(10deg)', 'perspective: 800px', 'overflow: hidden', 'z-index: 10'],
        correctIndex: 1,
        explanation: 'perspective on the shared parent establishes the viewer distance and vanishing point for its children.',
      },
      {
        question: 'Why do the front and back faces of a flip card overlap and flicker without transform-style: preserve-3d?',
        options: [
          'Because backface-visibility only works in 2D.',
          'Because the parent flattens its children into its own plane, destroying their 3D relationship.',
          'Because position: absolute disables transforms.',
          'Because transition cannot animate rotation.',
        ],
        correctIndex: 1,
        explanation: 'Without preserve-3d, children are flattened into the parent plane, so rotated back faces are not depth-sorted correctly.',
      },
    ],
    difficulty: 'Advanced',
    minutes: 6,
    docs: [
      mdn('Web/CSS/CSS_transforms/Using_CSS_transforms', 'Using CSS transforms'),
      mdn('Web/CSS/perspective', 'perspective'),
      spec('https://www.w3.org/TR/css-transforms-2/', 'CSS Transforms Module Level 2'),
    ],
    demo: {
      html: `<div class="scene">\n  <div class="card">\n    <div class="face front">Front</div>\n    <div class="face back">Back</div>\n  </div>\n</div>`,
      css: `.scene {\n  perspective: 800px; /* try 320px */\n  display: grid;\n  place-items: center;\n  min-height: 240px;\n  background: #f8fafc;\n  border-radius: 12px;\n}\n\n.card {\n  position: relative;\n  width: 180px;\n  height: 120px;\n  transform-style: preserve-3d;\n  transition: transform 500ms ease;\n}\n\n.card:hover,\n.card:focus-within {\n  transform: rotateY(180deg);\n}\n\n.face {\n  position: absolute;\n  inset: 0;\n  display: grid;\n  place-items: center;\n  border-radius: 14px;\n  color: #ffffff;\n  font: 700 20px system-ui, sans-serif;\n  backface-visibility: hidden;\n}\n\n.front { background: #0f766e; }\n.back { background: #b45309; transform: rotateY(180deg); }`,
    },
  },

  '/motion-path': {
    bigIdea:
      'The offset-path property places an element on a geometric or SVG path without rotating its parent layout. offset-distance moves it from 0% to 100% along that path, and offset-rotate controls whether the element turns to follow the path’s direction. Animating offset-distance creates motion along curves.',
    analogy:
      'Think of a model train on a track. offset-path lays the track, offset-distance says how far along the track the train sits, and offset-rotate decides whether the train turns with the bends or keeps facing the same way.',
    tryIt:
      'Change `offset-path` from the curved `path()` to `circle(90px)` or `inset(10px round 50%)` and watch the route change. Then set `offset-rotate: 0deg` and see the box stop turning with the track.',
    keyTerms: [
      { term: 'offset-path', plain: 'Defines the path shape the element travels along.' },
      { term: 'offset-distance', plain: 'How far along the path the element is positioned, from 0% to 100%.' },
      { term: 'offset-rotate', plain: 'Controls the element’s orientation relative to the path direction.' },
      { term: 'path()', plain: 'An SVG-style path string used inside offset-path for custom curves.' },
    ],
    objectives: [
      'Define straight and curved paths with offset-path and basic shapes.',
      'Animate offset-distance and control orientation with offset-rotate.',
      'Provide a static or reduced-motion fallback so movement is never required to use the content.',
    ],
    sections: [
      {
        title: 'Moving along a path',
        body: 'Create a positioned box inside a relative track, give it an `offset-path`, and animate `offset-distance` with a @keyframes rule. `path("M 20 110 C 80 10, 180 170, 260 40")` uses SVG path commands in the element’s coordinate system, while `circle(80px)` or `ray()` offer simpler shapes. The element keeps its normal box size; only its painted position along the path changes.',
        code: `.track {\n  position: relative;\n  height: 200px;\n}\n\n.dot {\n  width: 20px;\n  height: 20px;\n  background: #0f766e;\n  border-radius: 50%;\n  offset-path: path("M 20 110 C 80 10, 180 170, 260 40");\n  offset-rotate: auto;\n  animation: travel 3s ease-in-out infinite alternate;\n}\n\n@keyframes travel {\n  from { offset-distance: 0%; }\n  to   { offset-distance: 100%; }\n}`,
      },
      {
        title: 'Responsive paths and motion comfort',
        body: 'Path coordinates are fixed in pixels, so a path drawn for a 320px-wide track will be cut off in a 180px container. Keep paths inside a known-size stage, or use relative shapes like `circle()` that respond to the element’s box. Movement can cause dizziness, so wrap animation in `prefers-reduced-motion: no-preference` and place the element at a readable resting position (for example offset-distance: 50%) when motion is reduced.',
        code: `.track {\n  container-type: inline-size;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .dot {\n    animation: none;\n    offset-distance: 50%;\n  }\n}`,
      },
    ],
    pitfalls: [
      'Drawing a path in pixels wider than the container, so the element disappears off the edge.',
      'Forgetting that offset-distance needs an offset-path to have any effect.',
      'Animating motion paths without a reduced-motion fallback.',
      'Using offset-path for essential layout; it moves only the painted box and leaves a gap in normal flow.',
    ],
    checks: [
      {
        question: 'Which property moves an element along its offset-path over time?',
        options: ['offset-rotate', 'offset-distance', 'translate', 'path-offset'],
        correctIndex: 1,
        explanation: 'Animating offset-distance from 0% to 100% moves the element along the defined offset-path.',
      },
      {
        question: 'What does `offset-rotate: auto` do?',
        options: [
          'Rotates the element continuously like a spinner',
          'Turns the element so its inline axis follows the path direction',
          'Disables all rotation',
          'Rotates the path itself instead of the element',
        ],
        correctIndex: 1,
        explanation: 'auto (the default) orients the element to the direction of the path as it travels, while 0deg keeps a fixed orientation.',
      },
    ],
    difficulty: 'Advanced',
    minutes: 5,
    docs: [
      mdn('Web/CSS/offset-path', 'offset-path'),
      mdn('Web/CSS/offset-distance', 'offset-distance'),
      spec('https://www.w3.org/TR/motion-1/', 'CSS Motion Path Module Level 1'),
    ],
    demo: {
      html: `<div class="track">\n  <div class="dot" aria-hidden="true"></div>\n  <span class="marker">Curved motion path</span>\n</div>`,
      css: `.track {\n  position: relative;\n  height: 200px;\n  overflow: hidden;\n  background: #f8fafc;\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n}\n\n.dot {\n  width: 22px;\n  height: 22px;\n  border-radius: 50%;\n  background: #b45309;\n  offset-path: path("M 20 130 C 80 20, 190 180, 300 60");\n  offset-rotate: auto;\n  animation: travel 3s ease-in-out infinite alternate;\n}\n\n@keyframes travel {\n  from { offset-distance: 0%; }\n  to { offset-distance: 100%; }\n}\n\n.marker {\n  position: absolute;\n  left: 16px;\n  bottom: 12px;\n  font: 600 14px system-ui, sans-serif;\n  color: #334155;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .dot { animation: none; offset-distance: 45%; }\n}`,
    },
  },
};

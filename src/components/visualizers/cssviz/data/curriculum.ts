export interface CssTrackTopic {
  path: string;
  label: string;
}

export interface CssTrack {
  id: string;
  number: string;
  /** Full display name, e.g. "1. Selectors & Cascade". */
  name: string;
  /** Short noun phrase used in navigation and cards. */
  title: string;
  description: string;
  topics: CssTrackTopic[];
}

export interface CssLessonNavItem {
  path: string;
  label: string;
  trackId: string;
  trackName: string;
  trackNumber: string;
  order: number;
}

export const CSS_TRACKS: CssTrack[] = [
  {
    id: 'selectors-cascade',
    number: '01',
    name: '1. Selectors & Cascade',
    title: 'Selectors & Cascade',
    description: 'How CSS chooses elements, resolves conflicts, and decides which declaration wins.',
    topics: [
      { path: '/selectors', label: 'Selectors & Specificity' },
      { path: '/cascade', label: 'Cascade & Inheritance' },
      { path: '/pseudo-classes', label: 'Pseudo-Classes & Elements' },
      { path: '/is-where-has', label: ':is(), :where(), and :has()' },
      { path: '/cascade-layers', label: 'Cascade Layers (@layer)' },
    ],
  },
  {
    id: 'box-model',
    number: '02',
    name: '2. Box Model & Geometry',
    title: 'Box Model & Geometry',
    description: 'Boxes, flow, positioning, and the geometry behind every layout.',
    topics: [
      { path: '/box-model', label: 'Box Model' },
      { path: '/display', label: 'Display Modes' },
      { path: '/positioning', label: 'Positioning (Relative, Absolute, Sticky)' },
      { path: '/floats', label: 'Floats & Clearfix' },
    ],
  },
  {
    id: 'flexbox-grid',
    number: '03',
    name: '3. Flexbox & Grid Systems',
    title: 'Flexbox & Grid Systems',
    description: 'One-dimensional and two-dimensional layout systems, subgrids, and multi-column flow.',
    topics: [
      { path: '/flexbox', label: 'Flexbox Layout' },
      { path: '/grid', label: 'CSS Grid' },
      { path: '/subgrid', label: 'CSS Subgrid' },
      { path: '/multicolumn', label: 'Multi-Column Layout' },
    ],
  },
  {
    id: 'units-math',
    number: '04',
    name: '4. Units, Math & Custom Properties',
    title: 'Units, Math & Variables',
    description: 'Relative and absolute values, CSS math functions, and cascading design tokens.',
    topics: [
      { path: '/units', label: 'CSS Units (px, rem, vh, ch)' },
      { path: '/functions', label: 'Math Functions (calc, min, max, clamp)' },
      { path: '/variables', label: 'CSS Variables (Custom Properties)' },
    ],
  },
  {
    id: 'visual-styling',
    number: '05',
    name: '5. Visual Styling & Color',
    title: 'Visual Styling & Color',
    description: 'Color spaces, backgrounds, borders, shadows, filters, and clipping.',
    topics: [
      { path: '/colors', label: 'Colors & Modern OKLCH' },
      { path: '/backgrounds', label: 'Backgrounds & Gradients' },
      { path: '/borders', label: 'Borders & Shapes' },
      { path: '/shadows', label: 'Box Shadows & Glows' },
      { path: '/filters', label: 'Filters & Blend Modes' },
      { path: '/clipping', label: 'Clip-Path & Masking' },
    ],
  },
  {
    id: 'typography',
    number: '06',
    name: '6. Typography & Text',
    title: 'Typography & Text',
    description: 'Readable type scales, line flow, font loading, and variable fonts.',
    topics: [
      { path: '/typography', label: 'Typography & Line Flow' },
      { path: '/fonts', label: 'Fonts & Variable Fonts' },
    ],
  },
  {
    id: 'responsive',
    number: '07',
    name: '7. Responsive & Component Architecture',
    title: 'Responsive & Accessibility',
    description: 'Viewport and container queries, inclusive styling, and print layouts.',
    topics: [
      { path: '/responsive', label: 'Responsive Design Principles' },
      { path: '/media-queries', label: 'Media Queries (@media)' },
      { path: '/container-queries', label: 'Container Queries (@container)' },
      { path: '/css-a11y', label: 'CSS Accessibility' },
      { path: '/print', label: 'Print Styling' },
    ],
  },
  {
    id: 'transitions-motion',
    number: '08',
    name: '8. Transitions & Animation',
    title: 'Transitions & Motion',
    description: 'Easing, keyframes, 3D transforms, and motion paths that respect user preferences.',
    topics: [
      { path: '/transitions', label: 'Transitions & Easing' },
      { path: '/animations', label: 'CSS Animations + Keyframes' },
      { path: '/3d', label: '3D Transforms & Perspective' },
      { path: '/motion-path', label: 'Motion Path (offset-path)' },
    ],
  },
  {
    id: 'internals-architecture',
    number: '09',
    name: '9. Engine Internals & Performance',
    title: 'Engine Internals & Architecture',
    description: 'Rendering pipelines, compositing, CSS architecture, debugging, and Houdini APIs.',
    topics: [
      { path: '/rendering', label: 'Browser Rendering Pipeline' },
      { path: '/reflow', label: 'Reflow, Repaint & Compositing' },
      { path: '/gpu', label: 'GPU Acceleration' },
      { path: '/architecture', label: 'CSS Architecture (BEM, OOCSS, SMACSS)' },
      { path: '/debugging', label: 'CSS Debugging Tools' },
      { path: '/houdini-paint', label: 'Houdini API — Paint Worklet' },
      { path: '/houdini-typedom', label: 'Houdini API — Typed OM' },
      { path: '/houdini-layout', label: 'Houdini API — Layout API' },
    ],
  },
];

export const CSS_CURRICULUM: CssLessonNavItem[] = CSS_TRACKS.flatMap((track) =>
  track.topics.map((topic, index) => ({
    path: topic.path,
    label: topic.label,
    trackId: track.id,
    trackName: track.name,
    trackNumber: track.number,
    order: index,
  })),
);

export function getCssLessonNav(path: string): CssLessonNavItem | undefined {
  return CSS_CURRICULUM.find((item) => item.path === path);
}

export function getCssTrack(trackId: string): CssTrack | undefined {
  return CSS_TRACKS.find((track) => track.id === trackId);
}

/**
 * Which parts of a style a CSS property sets, so `sort-declarations` can tell
 * when two declarations in one run compete: a shorthand and one of its
 * longhands (`background` / `background-size`), or a physical and a logical
 * property (`margin-left` / `margin-inline-start`). Reordering those changes
 * which one wins, so such runs are left alone — like duplicate properties.
 *
 * Every property maps to a set of atoms; two properties overlap when their
 * atoms intersect. Logical properties depend on the writing mode, so they map
 * to every physical atom they could mean. When in doubt a property overlaps:
 * the worst case is a run that stays unsorted, never a changed cascade.
 */

const SIDES = ['top', 'right', 'bottom', 'left'] as const;
const CORNERS = ['top-left', 'top-right', 'bottom-right', 'bottom-left'] as const;
const LOGICAL_SIDES = ['block', 'inline', 'block-start', 'block-end', 'inline-start', 'inline-end'] as const;
const LOGICAL_CORNERS = ['start-start', 'start-end', 'end-start', 'end-end'] as const;
const BORDER_PARTS = ['width', 'style', 'color'] as const;

const atoms = new Map<string, readonly string[]>();

function define(property: string, set: readonly string[]): void {
  atoms.set(property, set);
}

/** A shorthand covers the atoms of all its longhands. */
function shorthand(property: string, longhands: readonly string[]): void {
  const set = new Set<string>();
  for (const longhand of longhands) {
    for (const atom of atoms.get(longhand) ?? [longhand]) set.add(atom);
  }
  define(property, [...set]);
}

// Box sides: `margin`, `padding`, `inset` and the scroll offsets.
for (const [family, physical] of [
  ['margin', (side: string) => `margin-${side}`],
  ['padding', (side: string) => `padding-${side}`],
  ['scroll-margin', (side: string) => `scroll-margin-${side}`],
  ['scroll-padding', (side: string) => `scroll-padding-${side}`],
  ['inset', (side: string) => side],
] as const) {
  const all = SIDES.map((side) => `${family}:${side}`);
  for (const side of SIDES) define(physical(side), [`${family}:${side}`]);
  for (const logical of LOGICAL_SIDES) define(`${family}-${logical}`, all);
  define(family, all);
}

// Borders: every side has a width, style and color; images and radii apart.
const borderImage = ['source', 'slice', 'width', 'outset', 'repeat'].map((part) => `border-image-${part}`);
for (const longhand of borderImage) define(longhand, [longhand]);
shorthand('border-image', borderImage);

const allBorderAtoms = SIDES.flatMap((side) => BORDER_PARTS.map((part) => `border:${side}:${part}`));
for (const side of SIDES) {
  for (const part of BORDER_PARTS) define(`border-${side}-${part}`, [`border:${side}:${part}`]);
  define(`border-${side}`, BORDER_PARTS.map((part) => `border:${side}:${part}`));
}
for (const part of BORDER_PARTS) {
  define(`border-${part}`, SIDES.map((side) => `border:${side}:${part}`));
}
for (const logical of LOGICAL_SIDES) {
  for (const part of BORDER_PARTS) {
    define(`border-${logical}-${part}`, SIDES.map((side) => `border:${side}:${part}`));
  }
  define(`border-${logical}`, allBorderAtoms);
}
define('border', [...allBorderAtoms, ...borderImage]);

const allCorners = CORNERS.map((corner) => `radius:${corner}`);
for (const corner of CORNERS) define(`border-${corner}-radius`, [`radius:${corner}`]);
for (const corner of LOGICAL_CORNERS) define(`border-${corner}-radius`, allCorners);
define('border-radius', allCorners);

// Sizes: `inline-size` and `block-size` can each mean width or height.
for (const prefix of ['', 'min-', 'max-']) {
  define(`${prefix}width`, [`${prefix}size:width`]);
  define(`${prefix}height`, [`${prefix}size:height`]);
  define(`${prefix}inline-size`, [`${prefix}size:width`, `${prefix}size:height`]);
  define(`${prefix}block-size`, [`${prefix}size:width`, `${prefix}size:height`]);
}

// Overflow and overscroll axes.
for (const family of ['overflow', 'overscroll-behavior']) {
  const axes = [`${family}:x`, `${family}:y`];
  define(`${family}-x`, [`${family}:x`]);
  define(`${family}-y`, [`${family}:y`]);
  define(`${family}-block`, axes);
  define(`${family}-inline`, axes);
  define(family, axes);
}

shorthand('background-position', ['background-position-x', 'background-position-y']);
shorthand('background', [
  'background-color', 'background-image', 'background-repeat', 'background-attachment',
  'background-position', 'background-size', 'background-origin', 'background-clip',
]);
shorthand('mask', [
  'mask-image', 'mask-mode', 'mask-repeat', 'mask-position', 'mask-clip',
  'mask-origin', 'mask-size', 'mask-composite',
]);
shorthand('mask-border', [
  'mask-border-source', 'mask-border-slice', 'mask-border-width',
  'mask-border-outset', 'mask-border-repeat', 'mask-border-mode',
]);
shorthand('animation', [
  'animation-name', 'animation-duration', 'animation-timing-function', 'animation-delay',
  'animation-iteration-count', 'animation-direction', 'animation-fill-mode',
  'animation-play-state', 'animation-timeline',
]);
shorthand('transition', [
  'transition-property', 'transition-duration', 'transition-timing-function',
  'transition-delay', 'transition-behavior',
]);
shorthand('font-variant', [
  'font-variant-caps', 'font-variant-ligatures', 'font-variant-numeric', 'font-variant-east-asian',
  'font-variant-alternates', 'font-variant-position', 'font-variant-emoji',
]);
shorthand('font', [
  'font-style', 'font-variant', 'font-weight', 'font-stretch', 'font-width', 'font-size',
  'line-height', 'font-family', 'font-size-adjust', 'font-kerning', 'font-optical-sizing',
  'font-variation-settings', 'font-feature-settings', 'font-language-override', 'font-palette',
]);
shorthand('text-decoration', [
  'text-decoration-line', 'text-decoration-style', 'text-decoration-color', 'text-decoration-thickness',
]);
shorthand('text-emphasis', ['text-emphasis-style', 'text-emphasis-color']);
shorthand('text-wrap', ['text-wrap-mode', 'text-wrap-style']);
shorthand('white-space', ['white-space-collapse', 'text-wrap-mode']);
shorthand('list-style', ['list-style-type', 'list-style-position', 'list-style-image']);
shorthand('outline', ['outline-color', 'outline-style', 'outline-width']);
shorthand('column-rule', ['column-rule-width', 'column-rule-style', 'column-rule-color']);
shorthand('columns', ['column-width', 'column-count']);
shorthand('flex-flow', ['flex-direction', 'flex-wrap']);
shorthand('flex', ['flex-grow', 'flex-shrink', 'flex-basis']);
shorthand('gap', ['row-gap', 'column-gap']);
shorthand('grid-row', ['grid-row-start', 'grid-row-end']);
shorthand('grid-column', ['grid-column-start', 'grid-column-end']);
shorthand('grid-area', ['grid-row', 'grid-column']);
shorthand('grid-template', ['grid-template-rows', 'grid-template-columns', 'grid-template-areas']);
shorthand('grid', ['grid-template', 'grid-auto-rows', 'grid-auto-columns', 'grid-auto-flow']);
shorthand('place-content', ['align-content', 'justify-content']);
shorthand('place-items', ['align-items', 'justify-items']);
shorthand('place-self', ['align-self', 'justify-self']);
shorthand('offset', ['offset-position', 'offset-path', 'offset-distance', 'offset-rotate', 'offset-anchor']);
shorthand('container', ['container-name', 'container-type']);
shorthand('contain-intrinsic-size', ['contain-intrinsic-width', 'contain-intrinsic-height']);
shorthand('text-stroke', ['text-stroke-width', 'text-stroke-color']);
shorthand('font-synthesis', [
  'font-synthesis-weight', 'font-synthesis-style', 'font-synthesis-small-caps', 'font-synthesis-position',
]);
shorthand('marker', ['marker-start', 'marker-mid', 'marker-end']);

// Legacy aliases set exactly what their standard name sets.
for (const [alias, standard] of [
  ['grid-gap', 'gap'], ['grid-row-gap', 'row-gap'], ['grid-column-gap', 'column-gap'], ['word-wrap', 'overflow-wrap'],
] as const) {
  define(alias, atoms.get(standard) ?? [standard]);
}

const VENDOR_PREFIX = /^-(?:webkit|moz|ms|o)-/;

/** The atoms a property sets; `null` for `all`, which sets every property. */
function atomsOf(property: string): readonly string[] | null {
  const name = property.replace(VENDOR_PREFIX, '');
  if (name === 'all') return null;
  return atoms.get(name) ?? [name];
}

/**
 * Whether two or more declarations set the same part of the style — the order
 * of such a run carries meaning. Custom properties (`--x`) and interpolated
 * names never compete; duplicates are detected by the caller.
 */
export function hasCompetingProperties(properties: readonly string[]): boolean {
  const owners = new Map<string, string>();
  let hasAll = false;
  let others = 0;
  for (const property of properties) {
    if (property.startsWith('--') || property.includes('#{')) continue;
    const set = atomsOf(property);
    if (set === null) {
      hasAll = true;
      continue;
    }
    others++;
    for (const atom of set) {
      const owner = owners.get(atom);
      if (owner !== undefined && owner !== property) return true;
      owners.set(atom, property);
    }
  }
  return hasAll && others > 0;
}

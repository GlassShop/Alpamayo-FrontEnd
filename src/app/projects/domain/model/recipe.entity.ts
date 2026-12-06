import {BaseEntity} from '../../../shared/domain/model/base-entity';

/**
 * A leaf: fixed (F) or sliding (C, "corrediza") in a sliding window or mampara; swinging (B, "batiente")
 * in a door; projecting (P, "proyectante") in an awning window.
 */
export type Leaf = 'F' | 'C' | 'B' | 'P';

/** How the leaves of a model open: they slide (fixed or sliding, chosen one by one), swing on hinges or project outwards on arms. */
export type RecipeOpening = 'SLIDE' | 'SWING' | 'PROJECT';

/** The leaf a model opens with: the seller marks which leaves slide, project or swing; the rest are fixed (a door of one leaf always swings). */
export const OPENING_LEAF: Readonly<Record<RecipeOpening, Leaf>> = {SLIDE: 'C', PROJECT: 'P', SWING: 'B'};

/** "F/C/C/F": the leaves from left to right, seen from inside. */
export function leavesLabel(leaves: readonly Leaf[]): string {
  return leaves.join('/');
}

/** Whether a written layout ("B", "B/B") is a door's swinging leaves. */
export function swingsLayout(layout: string): boolean {
  return layout.split('/').every(l => l === 'B');
}

/** The opening the seller types and how its leaves are arranged. */
export interface Opening {
  /** B, in mm. */
  widthMm: number;
  /** A, in mm. */
  heightMm: number;
  leaves: readonly Leaf[];
  /** Columns of a wall of cells (the leaves go row by row); one when missing. */
  columns?: number;
}

/**
 * A measure taken from the width (B) and height (A) of the opening, in mm, as
 * in the supplier's formula tables, extended to any number of leaves (n) and
 * joints between them (n − 1):
 *
 * (perWidth × B + perHeight × A + perLeafHeight × n × A + perJointMm × joints) ÷ (n when splitByLeaves) + plusMm
 *
 * "B − 16" is {perWidth: 1, plusMm: -16}; the head of each leaf, "B/2 + 5" with
 * 2 leaves, is {perWidth: 1, perJointMm: 10, splitByLeaves: true}: the leaves
 * share the width plus 10 mm of overlap at each joint; "6A + 4B" with 2 leaves
 * is {perWidth: 4, perLeafHeight: 3}.
 */
export interface Measure {
  perWidth: number;
  perHeight: number;
  plusMm: number;
  /** Heights (A) counted once per leaf. */
  perLeafHeight: number;
  /** Millimetres added at every joint between two leaves. */
  perJointMm: number;
  /** True when the result is shared among the leaves (÷ n). */
  splitByLeaves: boolean;
  /** In a wall of cells: the width is that of one column (B ÷ columns). */
  byColumns?: boolean;
  /** In a wall of cells: the height is that of one row (A ÷ rows). */
  byRows?: boolean;
}

/** A measure with only the given parts; the rest are zero. */
export function measure(parts: Partial<Measure>): Measure {
  return {perWidth: 0, perHeight: 0, plusMm: 0, perLeafHeight: 0, perJointMm: 0, splitByLeaves: false, ...parts};
}

/** B, A and constant of a measure once the number of leaves is known. */
function resolve(m: Measure, leaves: number, columns = 1): {b: number; a: number; mm: number} {
  const divisor = m.splitByLeaves ? leaves : 1;
  const rows = leaves / columns;
  return {
    b: m.perWidth / (m.byColumns ? columns : 1) / divisor,
    a: (m.perHeight / (m.byRows ? rows : 1) + m.perLeafHeight * leaves) / divisor,
    mm: m.perJointMm * (leaves - 1) / divisor + m.plusMm,
  };
}

/** Value of a measure for an opening, in mm. */
export function measureMm(m: Measure, opening: Opening): number {
  const {b, a, mm} = resolve(m, opening.leaves.length, opening.columns);
  return b * opening.widthMm + a * opening.heightMm + mm;
}

/** How many times a line of the recipe goes in one window. */
export type RecipeCount = 'WINDOW' | 'LEAF' | 'COLUMN_LINE' | 'ROW_LINE' | 'CELL' | 'SLIDING_LEAF' | 'PROJECTING_LEAF' | 'SWINGING_LEAF' | 'FIXED_LEAF' | 'JOINT';

/** The lines counted once for each leaf of a kind: the ones whose measures follow the width of that leaf. */
export const LEAF_COUNTS: readonly RecipeCount[] = ['LEAF', 'SLIDING_LEAF', 'PROJECTING_LEAF', 'SWINGING_LEAF', 'FIXED_LEAF', 'CELL'];

/** Times a line counted `per` goes in one window with these leaves. */
export function countOf(per: RecipeCount, leaves: readonly Leaf[], columns = 1): number {
  switch (per) {
    case 'WINDOW': return 1;
    case 'LEAF': return leaves.length;
    case 'SLIDING_LEAF': return leaves.filter(l => l === 'C').length;
    case 'PROJECTING_LEAF': return leaves.filter(l => l === 'P').length;
    case 'SWINGING_LEAF': return leaves.filter(l => l === 'B').length;
    // A wall of cells: the lines of columns (one more than the columns), the stretches between them
    // of every line of rows (one more than the rows), and the cells.
    case 'COLUMN_LINE': return columns + 1;
    case 'ROW_LINE': return (leaves.length / columns + 1) * columns;
    case 'CELL': return leaves.length;
    case 'FIXED_LEAF': return leaves.filter(l => l === 'F').length;
    case 'JOINT': return Math.max(leaves.length - 1, 0);
  }
}

/** A profile cut by the recipe: how many pieces (per window, leaf, sliding leaf or joint), how long and why. */
export interface RecipeProfile {
  productId: number;
  pieces: number;
  per: RecipeCount;
  length: Measure;
  /** Cut angle as printed in the plans, e.g. "90°" or "45°-135°". */
  cut: string;
  purpose: string;
  /** Only with at least / at most this many sliding leaves (the triple rail takes over from 3); null for any number. */
  minSliding?: number | null;
  maxSliding?: number | null;
  /** Only with glass at least / at most this thick, in mm (the insulated leaf frame is for thick glass); null for any. */
  minGlassMm?: number | null;
  maxGlassMm?: number | null;
}

/** Glass panes (per window or per leaf), their size and the thicknesses the profiles take. */
export interface RecipeGlass {
  panes: number;
  per: RecipeCount;
  width: Measure;
  height: Measure;
  thicknessesMm: number[];
}

/** What holds the glass for one thickness: a gasket, or silicone for thick glass. */
export interface RecipeGlazingOption {
  thicknessMm: number;
  productId: number;
  /** Why, when it differs from the glazing's purpose (e.g. silicone instead of gasket). */
  purpose: string | null;
}

/** Glazing: metres per window, and the product used for each glass thickness. */
export interface RecipeGlazing {
  /** Metres of the whole window, or of one leaf when `per` counts leaves. */
  meters: Measure;
  /** How many times `meters` goes in a window; once when missing. */
  per?: RecipeCount;
  purpose: string;
  byThickness: RecipeGlazingOption[];
}

/** Hardware: a number of pieces (per window, leaf, sliding leaf or joint), or metres per window (pile, gaskets). */
export interface RecipeHardware {
  productId: number;
  /** Pieces counted `per`; null when it goes by the metre. */
  quantity: number | null;
  per: RecipeCount;
  /** Metres per window, in mm of the formula; null when it goes by the piece. */
  meters: Measure | null;
  purpose: string;
  /** Only when the opening is taller than this (mm); null for any height. */
  overHeightMm?: number | null;
  /** Only when the opening is at most this tall (mm); null for any height. */
  upToHeightMm?: number | null;
}

/** What the seller builds with a recipe: a window, a mampara (sliding glass partition) or a door. */
export type RecipeKind = 'WINDOW' | 'MAMPARA' | 'DOOR' | 'WALL';

export const RECIPE_KINDS: readonly RecipeKind[] = ['WINDOW', 'MAMPARA', 'DOOR', 'WALL'];

/** Spanish URL segment of each kind: /proyectos/6/ventana. */
export const RECIPE_KIND_SLUG: Readonly<Record<RecipeKind, string>> = {WINDOW: 'ventana', MAMPARA: 'mampara', DOOR: 'puerta', WALL: 'muro'};

export function kindFromSlug(slug: string | null): RecipeKind | null {
  return RECIPE_KINDS.find(k => RECIPE_KIND_SLUG[k] === slug) ?? null;
}

/**
 * How one model of a series is built, from the supplier's formula tables:
 * e.g. Serie 25 "Ventana corrediza". The seller only types the measures and
 * picks the leaves; the recipe gives every cut, the glass and the hardware.
 */
export interface Recipe extends BaseEntity {
  seriesId: number;
  kind: RecipeKind;
  name: string;
  /** Numbers of leaves the model can have, e.g. [2, 3, 4]. */
  leafCounts: number[];
  /** Sliding leaves the seller marks fixed or sliding, or swinging leaves (a door), which are always "B". */
  opens: RecipeOpening;
  profiles: RecipeProfile[];
  glass: RecipeGlass;
  glazing: RecipeGlazing;
  hardware: RecipeHardware[];
  /** Silicone the seller adds when the opening has gaps to fill. */
  siliconeProductId: number | null;
  /** Locks the seller can choose from, one for each sliding leaf; empty when the model takes none. */
  closures?: number[];
  /** The seller may give a width to each fixed leaf; the others share what is left (a door with fixed side panels). */
  freeFixedWidth?: boolean;
  /** A wall of cells (columns × rows, each fixed or projecting) up to this size; the leaves go row by row. */
  grid?: {maxColumns: number; maxRows: number};
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * A measure written as in the plans for this number of leaves, A first, then B:
 * "B − 16", "B/2 + 5", "A − 34", "6A + 4B"; with 4 leaves "B/4 + 7.5".
 */
export function formatMeasure(m: Measure, leaves: number, columns = 1): string {
  const {b, a, mm} = resolve(m, leaves, columns);
  const term = (factor: number, letter: string): string | null => {
    if (factor === 0) return null;
    if (factor === 1) return letter;
    const inverse = 1 / factor;
    if (Number.isInteger(round1(inverse)) && Math.abs(inverse - Math.round(inverse)) < 1e-9) return `${letter}/${Math.round(inverse)}`;
    return `${round1(factor)}${letter}`;
  };
  const terms = [term(a, 'A'), term(b, 'B')].filter((t): t is string => t !== null);
  let text = terms.join(' + ');
  const constant = round1(mm);
  if (constant !== 0 || !text) {
    const sign = constant < 0 ? '−' : '+';
    text = text ? `${text} ${sign} ${Math.abs(constant)}` : String(constant);
  }
  return text;
}

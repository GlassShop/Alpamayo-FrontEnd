/** Unit of a material of a project: metres, square feet, pieces or whole tubes. */
export type ProjectSheetUnit = 'M' | 'FT2' | 'UNIT' | 'TUBE';

/** One profile cut of the project, for all its units. */
export interface ProjectSheetCut {
  /** "2504 Cabezal". */
  profile: string;
  pieces: number;
  lengthMm: number;
  /** The formula of the plans for this number of leaves, e.g. "B/4 + 7.5". */
  formula: string;
  /** "90°". */
  angle: string;
  purpose: string;
}

/** One material of the project, for all its units (all the windows), without price. */
export interface ProjectSheetMaterial {
  /** "Felpa Systral China", "Vidrio 6 mm incoloro". */
  name: string;
  /** Null for tubes while the metres one tube seals are unknown. */
  quantity: number | null;
  unit: ProjectSheetUnit;
  /** Tubes: metres to seal; otherwise null. Aluminium quantities are the metres cut, without the waste. */
  meters: number | null;
  /** Aluminium: whole bars of 5.95 m to take from the stock for all the cuts; otherwise null (absent in older sheets). */
  bars?: number | null;
  purpose: string;
}

/** The quantity of a material for one of the `units` windows; null for tubes, opened for the whole job. */
export function materialPerUnit(m: ProjectSheetMaterial, units: number): number | null {
  if (m.unit === 'TUBE' || m.quantity === null) return null;
  return m.quantity / units;
}

/**
 * What the workshop needs to build a project: what it is, its measures and
 * leaves, the glass, the cut list and the materials. It is frozen when the
 * project is added to the quote, so a later change of a recipe does not
 * alter what was agreed.
 */
export interface ProjectSheet {
  seriesId: number;
  /** "Serie 25". */
  seriesName: string;
  /** WINDOW, MAMPARA, DOOR or WALL. */
  kind: string;
  recipeId: number;
  /** "Ventana corrediza". */
  recipeName: string;
  /** From left to right, seen from inside: "F/C/C/F". */
  leaves: string;
  widthMm: number;
  heightMm: number;
  glassTypeId: number;
  /** "Vidrio 6 mm incoloro". */
  glassName: string;
  /** Tubes for gaps between the window and the wall. */
  extraSiliconeTubes: number;
  /** The lock chosen for each sliding leaf; null or missing when none. */
  closureProductId?: number | null;
  /** The width of each fixed leaf the seller gave one (a door with side panels), by leaf; empty when they all share the width. */
  leafWidthsMm?: (number | null)[];
  /** Columns of a wall of cells (the leaves go row by row); missing for any other model. */
  columns?: number;
  /** Glass panes for all the units and the size of each one. */
  panes: {count: number; widthMm: number; heightMm: number; formula: string};
  /** Panes of other sizes, when a fixed leaf has a width of its own; missing in older sheets. */
  morePanes?: {count: number; widthMm: number; heightMm: number; formula: string}[];
  cuts: ProjectSheetCut[];
  materials: ProjectSheetMaterial[];
}

/**
 * A project (a window or mampara built from a recipe) in the quote being
 * built. Its price is the one the recipe gave when it was added, surcharges
 * included; projects are sold only through a proforma or a contract.
 */
export interface QuoteProject {
  id: number;
  /** "Ventana corrediza · Serie 25 · F/C/C/F · 2400 × 1200 mm · Vidrio 6 mm incoloro". */
  description: string;
  quantity: number;
  /** Price of one unit, IGV included, not rounded: unit price × quantity gives the project's total. */
  unitPrice: number;
  sheet: ProjectSheet;
}

/** A project in a saved quote. */
export interface SavedProjectLine extends Omit<QuoteProject, 'id'> {
  total: number;
}

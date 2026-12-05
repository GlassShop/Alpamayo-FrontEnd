import {BaseEntity} from '../../../shared/domain/model/base-entity';

/**
 * A measure taken from the width (B) and height (A) of the opening, in mm, as
 * in the supplier's formula tables: perWidth × B + perHeight × A + plusMm.
 * "B/2 − 65" is {perWidth: 0.5, perHeight: 0, plusMm: -65}; "6A + 4B" is
 * {perWidth: 4, perHeight: 6, plusMm: 0}.
 */
export interface Measure {
  perWidth: number;
  perHeight: number;
  plusMm: number;
}

/** Value of a measure for an opening of `widthMm` × `heightMm`, in mm. */
export function measureMm(measure: Measure, widthMm: number, heightMm: number): number {
  return measure.perWidth * widthMm + measure.perHeight * heightMm + measure.plusMm;
}

/** A profile cut by the recipe: how many pieces per window, how long and why. */
export interface RecipeProfile {
  productId: number;
  pieces: number;
  length: Measure;
  /** Cut angle as printed in the plans, e.g. "90°" or "45°-135°". */
  cut: string;
  purpose: string;
}

/** Glass panes per window, their size and the thicknesses the profiles take. */
export interface RecipeGlass {
  panes: number;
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
  meters: Measure;
  purpose: string;
  byThickness: RecipeGlazingOption[];
}

/** Hardware per window: a number of pieces, or metres (pile, gaskets). */
export interface RecipeHardware {
  productId: number;
  /** Pieces per window; null when it goes by the metre. */
  quantity: number | null;
  /** Metres per window, in mm of the formula; null when it goes by the piece. */
  meters: Measure | null;
  purpose: string;
}

/** What the seller builds with a recipe: a window, a mampara (sliding glass partition) or a door. */
export type RecipeKind = 'WINDOW' | 'MAMPARA' | 'DOOR';

export const RECIPE_KINDS: readonly RecipeKind[] = ['WINDOW', 'MAMPARA', 'DOOR'];

/** Spanish URL segment of each kind: /proyectos/6/ventana. */
export const RECIPE_KIND_SLUG: Readonly<Record<RecipeKind, string>> = {WINDOW: 'ventana', MAMPARA: 'mampara', DOOR: 'puerta'};

export function kindFromSlug(slug: string | null): RecipeKind | null {
  return RECIPE_KINDS.find(k => RECIPE_KIND_SLUG[k] === slug) ?? null;
}

/**
 * How one model of a series is built, from the supplier's formula tables:
 * e.g. Serie 25 "Ventana corrediza 2 hojas". The seller only types the
 * measures; the recipe gives every cut, the glass and the hardware.
 */
export interface Recipe extends BaseEntity {
  seriesId: number;
  kind: RecipeKind;
  name: string;
  leaves: number;
  profiles: RecipeProfile[];
  glass: RecipeGlass;
  glazing: RecipeGlazing;
  hardware: RecipeHardware[];
  /** Silicone the seller adds when the opening has gaps to fill. */
  siliconeProductId: number | null;
}

/** "B − 16", "B/2 + 5", "A", "6A + 4B": a measure written as in the plans (A first, then B). */
export function formatMeasure(measure: Measure): string {
  const term = (factor: number, letter: string): string | null => {
    if (factor === 0) return null;
    if (factor === 1) return letter;
    if (factor === 0.5) return `${letter}/2`;
    return `${factor}${letter}`;
  };
  const terms = [term(measure.perHeight, 'A'), term(measure.perWidth, 'B')].filter((t): t is string => t !== null);
  let text = terms.join(' + ');
  if (measure.plusMm !== 0 || !text) {
    const sign = measure.plusMm < 0 ? '−' : '+';
    text = text ? `${text} ${sign} ${Math.abs(measure.plusMm)}` : String(measure.plusMm);
  }
  return text;
}

import {Product, pricePerMeter} from '../../../catalog/domain/model/product.entity';
import {pieceSquareFeet, roundMoney} from '../../../quoting/domain/services/square-foot-calculator';
import {countOf, Leaf, Measure, measureMm, Opening, Recipe, RecipeProfile} from '../model/recipe.entity';
import {ProjectSettings} from '../model/project-settings.entity';

/**
 * Project costing used by Vidriería Alpamayo (windows built from a recipe).
 *
 * @remarks
 * - Measures are in mm, B = width and A = height, as in the supplier's plans.
 * - The leaves (2, 3 or 4, each fixed or sliding) share the width equally; a
 *   line of the recipe goes once per window, per leaf, per sliding leaf (rollers,
 *   guides, locks) or per joint between leaves (meeting stiles).
 * - Aluminium is charged by the linear metre (bar price ÷ 5.95 m) on the
 *   metres cut plus the CEO's waste percentage; the sheet also counts the whole
 *   bars to take, with 4 mm of saw blade per cut.
 * - Glass is charged like cut glass: each side rounded up to 5 cm, 900 cm² per
 *   square foot, at the public price of the chosen glass.
 * - Pile and gaskets by the metre (roll price ÷ its metres); silicone by whole
 *   tubes (metres to seal ÷ metres one tube seals, rounded up); pieces by unit.
 * - Total = materials + risk + labour + profit, each a percentage of the
 *   materials. Money is rounded to cents per line and per surcharge; then the
 *   price of one unit goes up to the next 10 céntimos (1,223.23 → 1,223.30) and the
 *   total is that price times the units.
 * - The price is quoted on the opening rounded up to 5 cm (see billedMm); the
 *   workshop's cuts and materials use the real measures.
 */
export const BAR_LENGTH_M = 5.95;

/** A measure as it is charged: rounded up to the next 5 cm (1233 mm → 1250 mm), like cut glass. */
export function billedMm(mm: number): number {
  return Math.ceil(Math.round(mm / 50 * 1e6) / 1e6) * 50;
}

/** A price up to the next 10 céntimos: 1,223.23 → 1,223.30; 1,223.30 stays. */
export function roundUpToTenth(value: number): number {
  return Math.ceil(Math.round(value * 10 * 1e6) / 1e6) / 10;
}

/** The glass chosen by the seller, with its public price per square foot. */
export interface ProjectGlass {
  glassTypeId: number;
  thicknessMm: number;
  pricePerSqFt: number | null;
}

/** What the seller types: the opening, its leaves, how many windows, the glass and the extra silicone. */
export interface ProjectInput {
  widthMm: number;
  heightMm: number;
  /** From left to right, seen from inside. */
  leaves: Leaf[];
  units: number;
  glass: ProjectGlass | null;
  /** Tubes for gaps between the window and the wall; 0 when none is needed. */
  extraSiliconeTubes: number;
  /** The lock the seller chose, one for each sliding leaf (one of the recipe's closures); none when null or missing. */
  closureProductId?: number | null;
}

export type ProjectProblem = 'invalid-measures' | 'invalid-leaves' | 'invalid-units' | 'too-small' | 'no-glass' | 'glass-not-allowed' | 'invalid-silicone';

/** One profile cut: pieces for all the windows, length and why. */
export interface ProjectCut {
  productId: number;
  pieces: number;
  lengthMm: number;
  /** The formula of the length, to show it as in the plans. */
  length: Measure;
  cut: string;
  purpose: string;
}

export type MaterialKind = 'PROFILE' | 'GLASS' | 'GLAZING' | 'HARDWARE' | 'CLOSURE' | 'SILICONE';
/** Metres, square feet, pieces or whole tubes. */
export type MaterialUnit = 'M' | 'FT2' | 'UNIT' | 'TUBE';

/** One material of the project with its price; total is null while a price is missing. */
export interface ProjectMaterial {
  kind: MaterialKind;
  /** The catalog product; null for the glass. */
  productId: number | null;
  /** Charged quantity; null for tubes while the metres one tube seals are unknown. */
  quantity: number | null;
  unit: MaterialUnit;
  /** Aluminium: metres cut (before waste). Tubes: metres to seal. Otherwise null. */
  meters: number | null;
  /** Aluminium: whole 5.95 m bars the cuts take, without joining pieces. Otherwise null. */
  bars: number | null;
  unitPrice: number | null;
  total: number | null;
  purpose: string | null;
}

export interface ProjectResult {
  cuts: ProjectCut[];
  /** Panes for all the windows and the size of each one, in mm. */
  glass: {panes: number; widthMm: number; heightMm: number};
  materials: ProjectMaterial[];
  /** Materials without price; the totals leave them out. */
  missingPrices: number;
  materialsTotal: number;
  risk: number;
  labor: number;
  profit: number;
  /** What the price of each unit went up to reach the next 10 céntimos, for all the units. */
  rounding: number;
  /** Price of one window times the windows. */
  total: number;
  /** Price of one window, rounded up to the next 10 céntimos. */
  unitTotal: number;
}

export type ProjectOutcome = {result: ProjectResult; problem: null} | {result: null; problem: ProjectProblem};

/** Price of one metre of a product, by the way it is sold; null while it has no price. */
function meterPrice(product: Product): number | null {
  if (product.publicPrice === null) return null;
  if (product.saleUnit === 'BAR') return product.publicPrice / BAR_LENGTH_M;
  return pricePerMeter(product);
}

const roundTo = (value: number, decimals: number) => Math.round(value * 10 ** decimals) / 10 ** decimals;

/** Millimetres of bar the saw blade eats on every cut. */
export const SAW_KERF_MM = 4;

/**
 * Whole bars needed to cut these pieces, placing the longest first in the first
 * bar where it fits (pieces are never joined). Every piece takes its length plus
 * the saw blade. A piece longer than a bar takes bars of its own.
 */
export function barsForCuts(cuts: readonly {pieces: number; lengthMm: number}[], barMm = BAR_LENGTH_M * 1000,
                            kerfMm = SAW_KERF_MM): number {
  const lengths = cuts.flatMap(c => Array<number>(c.pieces).fill(c.lengthMm)).sort((a, b) => b - a);
  const free: number[] = [];
  let bars = 0;
  for (const length of lengths) {
    const used = length + kerfMm;
    if (used > barMm) { bars += Math.ceil(roundTo(length / barMm, 6)); continue; }
    const i = free.findIndex(room => room >= used - 1e-6);
    if (i >= 0) free[i] -= used; else free.push(barMm - used);
  }
  return bars + free.length;
}

/** A material sold by the metre (bar or roll) or by the tube, for `meters` metres. */
function byMeters(kind: MaterialKind, productId: number, product: Product | undefined, meters: number, purpose: string | null): ProjectMaterial {
  if (product?.saleUnit === 'TUBE') {
    const tubes = product.rollMeters ? Math.ceil(roundTo(meters / product.rollMeters, 6)) : null;
    const unitPrice = product.publicPrice;
    return {kind, productId, quantity: tubes, unit: 'TUBE', meters, bars: null, unitPrice, total: tubes !== null && unitPrice !== null ? roundMoney(tubes * unitPrice) : null, purpose};
  }
  const unitPrice = product ? meterPrice(product) : null;
  return {kind, productId, quantity: meters, unit: 'M', meters: null, bars: null, unitPrice, total: unitPrice !== null ? roundMoney(meters * unitPrice) : null, purpose};
}

/** Whole pieces (or tubes) at the public price of the product. */
function byPieces(kind: MaterialKind, productId: number, product: Product | undefined, pieces: number, purpose: string | null,
                  unit: MaterialUnit = 'UNIT'): ProjectMaterial {
  const unitPrice = product?.publicPrice ?? null;
  return {kind, productId, quantity: pieces, unit, meters: null, bars: null, unitPrice, total: unitPrice !== null ? roundMoney(pieces * unitPrice) : null, purpose};
}

/** Whether a profile line goes in this project: the sliding leaves and the glass thickness it depends on, when it says so. */
function profileApplies(p: RecipeProfile, input: ProjectInput): boolean {
  if (countOf(p.per, input.leaves) <= 0) return false;
  const sliding = countOf('SLIDING_LEAF', input.leaves);
  if (sliding < (p.minSliding ?? 0) || sliding > (p.maxSliding ?? Infinity)) return false;
  const thickness = input.glass?.thicknessMm;
  return thickness === undefined || (thickness >= (p.minGlassMm ?? 0) && thickness <= (p.maxGlassMm ?? Infinity));
}

function problemOf(recipe: Recipe, input: ProjectInput): ProjectProblem | null {
  const positive = (v: number) => Number.isFinite(v) && v > 0;
  if (!positive(input.widthMm) || !positive(input.heightMm)) return 'invalid-measures';
  if (!recipe.leafCounts.includes(input.leaves.length)) return 'invalid-leaves';
  if (!Number.isInteger(input.units) || input.units < 1) return 'invalid-units';
  if (!Number.isInteger(input.extraSiliconeTubes) || input.extraSiliconeTubes < 0) return 'invalid-silicone';
  const opening: Opening = input;
  const lengths = [...recipe.profiles.filter(p => profileApplies(p, input)).map(p => measureMm(p.length, opening)),
    measureMm(recipe.glass.width, opening), measureMm(recipe.glass.height, opening)];
  if (lengths.some(l => !(l > 0))) return 'too-small';
  if (!input.glass) return 'no-glass';
  const thickness = input.glass.thicknessMm;
  if (!recipe.glass.thicknessesMm.includes(thickness) || !recipe.glazing.byThickness.some(o => o.thicknessMm === thickness)) return 'glass-not-allowed';
  return null;
}

/**
 * Cuts, glass, materials and price of `input.units` windows built with `recipe`.
 *
 * @param product finds a catalog product by id (undefined when it no longer exists: its line has no price)
 */
export function calculateProject(recipe: Recipe, input: ProjectInput, product: (id: number) => Product | undefined,
                                 settings: ProjectSettings): ProjectOutcome {
  const problem = problemOf(recipe, input);
  if (problem) return {result: null, problem};
  const {units, leaves} = input;
  const opening: Opening = input;
  const glass = input.glass!;

  const cuts: ProjectCut[] = recipe.profiles
    .filter(p => profileApplies(p, input))
    .map(p => ({
      productId: p.productId, pieces: p.pieces * countOf(p.per, leaves) * units, lengthMm: roundTo(measureMm(p.length, opening), 1),
      length: p.length, cut: p.cut, purpose: p.purpose,
    }))
    .filter(cut => cut.pieces > 0);

  // Aluminium: one line per profile, with the metres cut plus the waste. Lengths come to 0.1 mm,
  // so 4 decimals of a metre keep the metres cut exact.
  const profiles = new Map<number, {meters: number; purposes: string[]; cuts: ProjectCut[]}>();
  for (const cut of cuts) {
    const entry = profiles.get(cut.productId) ?? {meters: 0, purposes: [], cuts: []};
    entry.meters += cut.pieces * cut.lengthMm / 1000;
    entry.purposes.push(cut.purpose);
    entry.cuts.push(cut);
    profiles.set(cut.productId, entry);
  }
  const waste = 1 + settings.wastePercent / 100;
  const materials: ProjectMaterial[] = [...profiles].map(([id, {meters, purposes, cuts: own}]) => {
    // The same purpose of two cuts (the same piece with other angles) is said once.
    const line = byMeters('PROFILE', id, product(id), roundTo(meters * waste, 3), [...new Set(purposes)].join(' · '));
    return {...line, meters: roundTo(meters, 4), bars: barsForCuts(own)};
  });

  // Glass, charged like cut glass.
  const pane = {widthMm: roundTo(measureMm(recipe.glass.width, opening), 1), heightMm: roundTo(measureMm(recipe.glass.height, opening), 1)};
  const panes = recipe.glass.panes * countOf(recipe.glass.per, leaves) * units;
  const squareFeet = roundTo(pieceSquareFeet(pane.widthMm / 10, pane.heightMm / 10) * panes, 4);
  materials.push({
    kind: 'GLASS', productId: null, quantity: squareFeet, unit: 'FT2', meters: null, bars: null, unitPrice: glass.pricePerSqFt,
    total: glass.pricePerSqFt !== null ? roundMoney(squareFeet * glass.pricePerSqFt) : null, purpose: null,
  });

  // What holds the glass, by its thickness.
  const glazing = recipe.glazing.byThickness.find(o => o.thicknessMm === glass.thicknessMm)!;
  const glazingMeters = roundTo(measureMm(recipe.glazing.meters, opening) / 1000 * units, 4);
  materials.push(byMeters('GLAZING', glazing.productId, product(glazing.productId), glazingMeters, glazing.purpose ?? recipe.glazing.purpose));

  for (const h of recipe.hardware) {
    // A piece that depends on the height (the arm of a projecting window) goes only in its range.
    if (opening.heightMm <= (h.overHeightMm ?? 0) || opening.heightMm > (h.upToHeightMm ?? Infinity)) continue;
    const item = product(h.productId);
    if (h.meters) {
      materials.push(byMeters('HARDWARE', h.productId, item, roundTo(measureMm(h.meters, opening) / 1000 * countOf(h.per, leaves) * units, 4), h.purpose));
      continue;
    }
    // Fixed leaves take no rollers, guides nor locks: a line per sliding leaf may be zero.
    const pieces = (h.quantity ?? 0) * countOf(h.per, leaves) * units;
    if (pieces > 0) materials.push(byPieces('HARDWARE', h.productId, item, pieces, h.purpose));
  }

  // The lock the seller chose: one for each leaf that slides.
  const lock = input.closureProductId;
  const locks = countOf('SLIDING_LEAF', leaves) * units;
  if (lock && recipe.closures?.includes(lock) && locks > 0) materials.push(byPieces('CLOSURE', lock, product(lock), locks, null));

  if (input.extraSiliconeTubes > 0 && recipe.siliconeProductId !== null) {
    materials.push(byPieces('SILICONE', recipe.siliconeProductId, product(recipe.siliconeProductId), input.extraSiliconeTubes, null, 'TUBE'));
  }

  const materialsTotal = roundMoney(materials.reduce((sum, m) => sum + (m.total ?? 0), 0));
  const risk = roundMoney(materialsTotal * settings.riskPercent / 100);
  const labor = roundMoney(materialsTotal * settings.laborPercent / 100);
  const profit = roundMoney(materialsTotal * settings.profitPercent / 100);
  const exact = roundMoney(materialsTotal + risk + labor + profit);
  const unitTotal = roundUpToTenth(exact / units);
  const total = roundMoney(unitTotal * units);
  return {
    problem: null,
    result: {
      cuts, glass: {panes, ...pane}, materials, missingPrices: materials.filter(m => m.total === null).length,
      materialsTotal, risk, labor, profit, rounding: roundMoney(total - exact), total, unitTotal,
    },
  };
}

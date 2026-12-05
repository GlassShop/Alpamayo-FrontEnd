/**
 * Material estimates for glass cut to measure: weight and how many whole
 * sheets the pieces take. They guide the seller (what to take from the
 * warehouse, how heavy the delivery is); prices never depend on them.
 */

/** Float glass weighs 2.5 kg per square metre for every millimetre of thickness (density 2 500 kg/m³). */
export const GLASS_KG_PER_M2_MM = 2.5;

export interface Size {
  widthCm: number;
  heightCm: number;
}

/** How a list of pieces is cut from sheets of one size. */
export interface SheetPlan {
  /** Whole sheets needed for the pieces that fit. */
  sheets: number;
  /** Pieces larger than the sheet, whichever way they are turned. */
  oversize: number;
  /** Share of the sheets' area used by the pieces, 0–100. */
  usedPercent: number;
}

/** Square metres of `quantity` pieces of this size. */
export function areaM2(size: Size, quantity = 1): number {
  return (size.widthCm / 100) * (size.heightCm / 100) * quantity;
}

/** Estimated weight in kg (one decimal) of glass of this area and thickness. */
export function glassWeightKg(areaSquareMetres: number, thicknessMm: number): number {
  return Math.round(areaSquareMetres * thicknessMm * GLASS_KG_PER_M2_MM * 10) / 10;
}

interface Shelf { height: number; usedWidth: number; }
interface OpenSheet { shelves: Shelf[]; usedHeight: number; }

/**
 * Estimates the sheets needed with guillotine cuts in shelves ("first fit
 * decreasing height"): pieces, turned so their short side is the height when
 * they fit that way, go from tallest to shortest into the first shelf with
 * room, a new shelf, or a new sheet. It is a safe estimate: a cutter who
 * mixes shelves may save a sheet now and then. Saw kerf is not counted
 * (measures are already rounded up to 5 cm).
 */
export function planSheets(pieces: readonly Size[], sheet: Size): SheetPlan {
  const sheetW = Math.max(sheet.widthCm, sheet.heightCm);
  const sheetH = Math.min(sheet.widthCm, sheet.heightCm);
  let oversize = 0;
  const placed: {w: number; h: number}[] = [];
  for (const piece of pieces) {
    const long = Math.max(piece.widthCm, piece.heightCm);
    const short = Math.min(piece.widthCm, piece.heightCm);
    if (long <= sheetW && short <= sheetH) placed.push({w: long, h: short});
    else if (long <= sheetH && short <= sheetW) placed.push({w: short, h: long});
    else oversize++;
  }
  placed.sort((a, b) => b.h - a.h || b.w - a.w);

  const sheets: OpenSheet[] = [];
  for (const piece of placed) {
    const shelf = sheets.flatMap(s => s.shelves).find(sh => piece.h <= sh.height && sh.usedWidth + piece.w <= sheetW);
    if (shelf) { shelf.usedWidth += piece.w; continue; }
    let target = sheets.find(s => s.usedHeight + piece.h <= sheetH);
    if (!target) { target = {shelves: [], usedHeight: 0}; sheets.push(target); }
    target.shelves.push({height: piece.h, usedWidth: piece.w});
    target.usedHeight += piece.h;
  }

  const usedArea = placed.reduce((sum, p) => sum + p.w * p.h, 0);
  const sheetArea = sheets.length * sheetW * sheetH;
  return {sheets: sheets.length, oversize, usedPercent: sheetArea ? Math.round(usedArea / sheetArea * 100) : 0};
}

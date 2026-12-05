import {BaseEntity} from '../../../shared/domain/model/base-entity';

/**
 * Kinds of products sold whole. Cut glass is sold by the square foot and keeps
 * its own price lists; a whole glass sheet (GLASS_SHEET) is a product with its
 * own price per sheet, set by the CEO for each glass type and size.
 */
export type ProductCategory = 'GLASS_SHEET' | 'ALUMINUM_SERIES' | 'ALUMINUM_TRADITIONAL' | 'ACCESSORY' | 'OTHER';

export const PRODUCT_CATEGORIES: readonly ProductCategory[] = ['GLASS_SHEET', 'ALUMINUM_SERIES', 'ALUMINUM_TRADITIONAL', 'ACCESSORY', 'OTHER'];

/** Wall thickness of a traditional aluminium profile. */
export type WeightClass = 'LIGHT' | 'SEMI_HEAVY' | 'HEAVY';

export const WEIGHT_CLASSES: readonly WeightClass[] = ['LIGHT', 'SEMI_HEAVY', 'HEAVY'];

/** What one unit of the public price is: a whole bar, a piece, a whole sheet, a whole roll or a tube (silicone). */
export type SaleUnit = 'BAR' | 'UNIT' | 'SHEET' | 'ROLL' | 'TUBE';

/**
 * Usual unit of each category: aluminium is sold by the bar, accessories by the
 * piece, glass, acrylics and panels by the sheet. Some accessories (pile weather
 * strips, gaskets) are sold by the ROLL and silicone by the TUBE instead: see
 * {@link Product.saleUnit}.
 */
export const SALE_UNIT: Readonly<Record<ProductCategory, SaleUnit>> = {
  GLASS_SHEET: 'SHEET',
  ALUMINUM_SERIES: 'BAR',
  ALUMINUM_TRADITIONAL: 'BAR',
  ACCESSORY: 'UNIT',
  OTHER: 'SHEET',
};

/**
 * A product of the sale catalog, e.g. "6001 Marco doble corredizo" of Serie 62.
 *
 * @remarks
 * It has ONE public price (IGV included) whatever its colour or exact size:
 * colours and sizes are inventory items of the product. Projects are quoted
 * with these public prices.
 */
export interface Product extends BaseEntity {
  category: ProductCategory;
  /** Supplier code, e.g. "6001"; empty when the product has none. */
  code: string;
  name: string;
  /** Only for ALUMINUM_SERIES. */
  seriesId: number | null;
  /** Mainly for accessories, e.g. "Parma"; empty when unknown. */
  brand: string;
  /** Only for ALUMINUM_TRADITIONAL. */
  weightClass: WeightClass | null;
  /** Only for GLASS_SHEET: the glass type of the sheet (its name is that glass type's label). */
  glassTypeId: number | null;
  /** Only for GLASS_SHEET: size of the whole sheet. */
  widthCm: number | null;
  heightCm: number | null;
  /** What the public price is for: the category's unit, ROLL for pile and gaskets, TUBE for silicone. */
  saleUnit: SaleUnit;
  /**
   * Metres of one pack, set by the CEO with its price; null until set. ROLL: metres in the
   * roll. TUBE: metres one tube seals, so projects know how many tubes they need.
   */
  rollMeters: number | null;
  /** Price per bar, piece, sheet, roll or tube, IGV included; null until the CEO sets it. */
  publicPrice: number | null;
}

/** True for the units whose pack has metres the CEO sets: rolls and tubes. */
export function hasPackMeters(unit: SaleUnit): unit is 'ROLL' | 'TUBE' {
  return unit === 'ROLL' || unit === 'TUBE';
}

/**
 * Price of one metre of a product sold by the roll (price of the roll ÷ metres
 * in it), e.g. a roll of 250 m at S/ 160 → S/ 0.64; null until both are set.
 * Projects charge pile and gaskets by the metre.
 */
export function pricePerMeter(product: Pick<Product, 'saleUnit' | 'rollMeters' | 'publicPrice'>): number | null {
  if (product.saleUnit !== 'ROLL' || product.publicPrice === null || !product.rollMeters) return null;
  return product.publicPrice / product.rollMeters;
}

/** "6001 Marco doble corredizo", "Bisagra 3" x 3" · Parma" or "Templado 8 mm incoloro · 330 × 214 cm". */
export function productLabel(product: Pick<Product, 'code' | 'name' | 'brand'> & Partial<Pick<Product, 'widthCm' | 'heightCm'>>): string {
  const base = product.code ? `${product.code} ${product.name}` : product.name;
  const size = sheetSize(product);
  return [base, product.brand, size].filter(Boolean).join(' · ');
}

/** "330 × 214 cm" for a whole sheet, or empty. */
export function sheetSize(product: Partial<Pick<Product, 'widthCm' | 'heightCm'>>): string {
  return product.widthCm && product.heightCm ? `${product.widthCm} × ${product.heightCm} cm` : '';
}

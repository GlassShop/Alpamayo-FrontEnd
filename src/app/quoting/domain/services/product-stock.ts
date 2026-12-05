import {Product} from '../../../catalog/domain/model/product.entity';

/** What the quoter needs to know of an inventory item to take units from it. */
export interface StockItemRef {
  id: number;
  productId: number | null;
  color: string;
  glassTypeId?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
}

/** What identifies the stock of a catalog product. */
export type ProductStockRef = Pick<Product, 'id' | 'category' | 'glassTypeId' | 'widthCm' | 'heightCm'>;

/**
 * Inventory items a product takes units from. A whole glass sheet is the
 * glass item of the same glass type and size (glass has no colour of its own);
 * anything else is an item of the product, in `color` when one is given.
 */
export function stockItemsOf<T extends StockItemRef>(product: ProductStockRef, items: readonly T[], color?: string): T[] {
  if (product.category === 'GLASS_SHEET') {
    return items.filter(i => i.glassTypeId === product.glassTypeId && i.widthCm === product.widthCm && i.heightCm === product.heightCm);
  }
  return items.filter(i => i.productId === product.id && (color === undefined || sameText(i.color, color)));
}

function sameText(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

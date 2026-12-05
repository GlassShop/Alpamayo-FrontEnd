import {ProductCategory} from '../domain/model/product.entity';
import {TabOption} from '../../shared/presentation/components/tab-bar/tab-bar';

/** Glass, or one of the categories of the other sale products. */
export type CatalogTab = 'GLASS' | ProductCategory;

/** `/catalogo?categoria=ALUMINUM_SERIES` opens the catalog on that tab. */
export const CATALOG_TAB_PARAM = 'categoria';

/** Material icon of each tab, also used for the product cards of the quoter. */
export const CATALOG_TAB_ICON: Readonly<Record<CatalogTab, string>> = {
  GLASS: 'window',
  GLASS_SHEET: 'crop_landscape',
  ALUMINUM_SERIES: 'view_week',
  ALUMINUM_TRADITIONAL: 'straighten',
  ACCESSORY: 'hardware',
  OTHER: 'layers',
};

/** The tab named in the URL, or null when it names none. */
export function parseCatalogTab(value: string | null): CatalogTab | null {
  return catalogTabs(() => null).find(t => t.id === value)?.id ?? null;
}

/**
 * Tabs of the catalog and the prices page, in the order the shop thinks of them.
 *
 * @param sheets false where whole glass sheets have no tab of their own (the
 *   inventory keeps them under "Vidrios"); the glass tab is then simply "Vidrios"
 *   instead of "Vidrio por pie²".
 */
export function catalogTabs(badge: (tab: CatalogTab) => number | null, {sheets = true} = {}): TabOption<CatalogTab>[] {
  const order: CatalogTab[] = sheets
    ? ['GLASS', 'GLASS_SHEET', 'ALUMINUM_SERIES', 'ALUMINUM_TRADITIONAL', 'ACCESSORY', 'OTHER']
    : ['GLASS', 'ALUMINUM_SERIES', 'ALUMINUM_TRADITIONAL', 'ACCESSORY', 'OTHER'];
  return order.map(id => ({
    id, icon: CATALOG_TAB_ICON[id], badge: badge(id),
    labelKey: id === 'GLASS' && sheets ? 'catalog.tabs.GLASS_CUT' : `catalog.tabs.${id}`,
  }));
}

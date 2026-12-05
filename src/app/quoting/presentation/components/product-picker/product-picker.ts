import {Component, computed, effect, inject, OnInit, signal} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {MatDialog} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {ProductsStore} from '../../../../catalog/application/products.store';
import {CATALOG_TAB_ICON} from '../../../../catalog/presentation/catalog-tabs';
import {PRODUCT_CATEGORIES, Product, ProductCategory, productLabel, SALE_UNIT, sheetSize} from '../../../../catalog/domain/model/product.entity';
import {InventoryStore} from '../../../../inventory/application/inventory.store';
import {QuotingStore} from '../../../application/quoting.store';
import {AddProductDialog, AddProductDialogData} from '../add-product-dialog/add-product-dialog';

/** Cards shown at once; "Ver más" adds another page. */
const PAGE_SIZE = 24;

type CategoryFilter = 'ALL' | ProductCategory;

/** One card: the product, what to show under its name and its stock in every site together. */
interface ProductCard {
  product: Product;
  /** Full label, e.g. "6001 Marco doble corredizo" or "Templado 8 mm incoloro · 330 × 214 cm". */
  label: string;
  icon: string;
  /** Series, brand or sheet size. */
  detail: string;
  unitKey: string;
  /** Units in every site; null when it was never counted anywhere. */
  stock: number | null;
  /** Units of it already on the quote being built. */
  inQuote: number;
  searchText: string;
}

/**
 * Product side of the quoter, like a shop counter: search by code, name,
 * series or size, filter by category and add a product with its colour and
 * whole quantity. Each card shows the public price, the stock of every site
 * together and how many are already on the quote.
 */
@Component({
  selector: 'app-product-picker',
  imports: [DecimalPipe, TranslatePipe, MatIconModule],
  templateUrl: './product-picker.html',
  styleUrl: './product-picker.css'
})
export class ProductPicker implements OnInit {
  readonly products = inject(ProductsStore);
  private readonly inventory = inject(InventoryStore);
  private readonly quoting = inject(QuotingStore);
  private readonly dialog = inject(MatDialog);

  readonly search = signal('');
  readonly category = signal<CategoryFilter>('ALL');
  readonly seriesId = signal<number | null>(null);
  readonly limit = signal(PAGE_SIZE);

  /**
   * Stock of every product, from one pass over the inventory. Same rule as
   * `stockItemsOf`: a glass sheet counts the glass items of its glass type and size.
   */
  private readonly stockByProduct = computed(() => {
    const items = this.inventory.items();
    const sites = this.inventory.sites();
    const total = (itemIds: number[]): number | null => {
      let sum: number | null = null;
      for (const id of itemIds) for (const site of sites) {
        const q = this.inventory.quantityAt(id, site.id);
        if (q !== null) sum = (sum ?? 0) + q;
      }
      return sum;
    };
    const byProduct = new Map<number, number[]>();
    const bySheet = new Map<string, number[]>();
    for (const item of items) {
      if (item.productId !== null) byProduct.set(item.productId, [...byProduct.get(item.productId) ?? [], item.id]);
      else if (item.glassTypeId !== null) {
        const key = sheetKey(item.glassTypeId, item.widthCm, item.heightCm);
        bySheet.set(key, [...bySheet.get(key) ?? [], item.id]);
      }
    }
    return (product: Product): number | null => total(product.category === 'GLASS_SHEET'
      ? bySheet.get(sheetKey(product.glassTypeId, product.widthCm, product.heightCm)) ?? []
      : byProduct.get(product.id) ?? []);
  });

  /** Units already picked on this page or on the quote, by product. */
  private readonly inQuote = computed(() => {
    const map = new Map<number, number>();
    for (const line of [...this.quoting.products(), ...this.quoting.pickedViews().map(v => v.line)]) {
      map.set(line.productId, (map.get(line.productId) ?? 0) + line.quantity);
    }
    return map;
  });

  private readonly cards = computed<ProductCard[]>(() => {
    const stockOf = this.stockByProduct();
    const inQuote = this.inQuote();
    return PRODUCT_CATEGORIES.flatMap(category => this.products.byCategory(category)).map(product => {
      const detail = product.category === 'ALUMINUM_SERIES' ? this.products.seriesName(product.seriesId)
        : product.category === 'GLASS_SHEET' ? sheetSize(product) : product.brand;
      const label = productLabel(product);
      return {
        product, label, detail, icon: CATALOG_TAB_ICON[product.category],
        unitKey: `catalog.products.unit.${SALE_UNIT[product.category]}`,
        stock: stockOf(product), inQuote: inQuote.get(product.id) ?? 0,
        searchText: `${label} ${detail}`.toLowerCase(),
      };
    });
  });

  /** Category chips with how many products each has. */
  readonly chips = computed(() => {
    const all = this.products.products();
    return [
      {id: 'ALL' as CategoryFilter, icon: 'apps', labelKey: 'quotes.picker.all', count: all.length},
      ...PRODUCT_CATEGORIES.map(category => ({
        id: category as CategoryFilter, icon: CATALOG_TAB_ICON[category], labelKey: `catalog.tabs.${category}`,
        count: all.filter(p => p.category === category).length,
      })),
    ].filter(chip => chip.count > 0);
  });

  readonly filtered = computed(() => {
    const words = this.search().trim().toLowerCase().split(/\s+/).filter(Boolean);
    const category = this.category();
    const series = this.seriesId();
    return this.cards().filter(card =>
      (category === 'ALL' || card.product.category === category)
      && (series === null || card.product.seriesId === series)
      && words.every(word => card.searchText.includes(word)));
  });
  readonly shown = computed(() => this.filtered().slice(0, this.limit()));
  readonly remaining = computed(() => this.filtered().length - this.shown().length);

  constructor() {
    // A new search or filter starts again from the first page.
    effect(() => {
      this.search(); this.category(); this.seriesId();
      this.limit.set(PAGE_SIZE);
    });
  }

  ngOnInit(): void {
    this.products.ensureLoaded();
    this.inventory.ensureLoaded();
  }

  onSearch(event: Event): void { this.search.set((event.target as HTMLInputElement).value); }

  setCategory(category: CategoryFilter): void {
    this.category.set(category);
    this.seriesId.set(null);
  }

  onSeries(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.seriesId.set(value ? Number(value) : null);
  }

  showMore(): void { this.limit.update(n => n + PAGE_SIZE); }

  add(productId: number): void {
    this.dialog.open<AddProductDialog, AddProductDialogData>(AddProductDialog, {
      data: {productId, target: 'picked'}, width: '520px', maxWidth: 'calc(100vw - 32px)', autoFocus: '#ap-qty', panelClass: 'al-dialog'
    });
  }
}

function sheetKey(glassTypeId: number | null, widthCm: number | null, heightCm: number | null): string {
  return `${glassTypeId}|${widthCm}|${heightCm}`;
}

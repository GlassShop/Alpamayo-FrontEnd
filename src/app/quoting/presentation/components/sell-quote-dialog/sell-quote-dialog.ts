import {Component, computed, effect, inject, OnInit, signal} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {RouterLink} from '@angular/router';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {InventoryStore} from '../../../../inventory/application/inventory.store';
import {ProductsStore} from '../../../../catalog/application/products.store';
import {InventoryItem, itemSize} from '../../../../inventory/domain/model/inventory-item.entity';
import {SavedQuotesStore} from '../../../application/saved-quotes.store';
import {customerLabel, QuoteDetails, SavedQuote} from '../../../domain/model/saved-quote.entity';
import {QuotingStore} from '../../../application/quoting.store';
import {PAYMENT_METHODS, PaymentMethod} from '../../../domain/model/payment-method';
import {canSell, planSale, toSaleLines} from '../../../domain/services/sale-plan';

export interface SellQuoteDialogData {
  /** A saved contract to mark as sold; without it, the quote being built is sold at once (venta). */
  quote?: SavedQuote;
}

/**
 * Sells from one site: for every product line the inventory item it takes
 * units from, with the stock before and after. Anything missing (no item,
 * never counted, not enough) blocks the sale and says what to fix in the
 * inventory. Glass and extra concepts do not touch the stock.
 *
 * Two uses: marking a saved contract as sold, or a direct sale (venta) of the
 * quote being built — paid in full now, with an optional customer.
 */
@Component({
  selector: 'app-sell-quote-dialog',
  imports: [DecimalPipe, RouterLink, MatDialogModule, MatIconModule, TranslatePipe],
  templateUrl: './sell-quote-dialog.html',
  styleUrl: './sell-quote-dialog.css'
})
export class SellQuoteDialog implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<SellQuoteDialog>);
  readonly quote = inject<SellQuoteDialogData | null>(MAT_DIALOG_DATA, {optional: true})?.quote ?? null;
  readonly quoting = inject(QuotingStore);
  /** A direct sale of the quote being built. */
  readonly direct = this.quote === null;
  readonly methods = PAYMENT_METHODS;
  readonly method = signal<PaymentMethod | ''>('');
  readonly submitted = signal(false);
  readonly customerName = customerLabel;
  readonly inventory = inject(InventoryStore);
  private readonly products = inject(ProductsStore);
  readonly store = inject(SavedQuotesStore);

  readonly siteId = signal<number | null>(null);
  /** Item chosen for lines that several items fit, by product index. */
  readonly chosen = signal<ReadonlyMap<number, number>>(new Map());

  /** What a direct sale would save: the quote being built, paid in full. */
  private readonly saleDetails = computed<QuoteDetails>(() => ({
    customer: this.quoting.customer() ?? {}, paymentMethod: this.method() || null,
    advance: this.quoting.total(), termsAccepted: true,
  }));
  readonly snapshot = computed(() => this.direct ? this.quoting.toSnapshot(this.saleDetails(), 'SALE') : null);
  /** What is sold: the saved contract, or the quote being built. */
  readonly sold = computed(() => this.quote ?? this.snapshot());

  readonly plan = computed(() => {
    const siteId = this.siteId();
    const sold = this.sold();
    if (siteId === null || !this.inventory.loaded() || !sold) return [];
    return planSale(sold.products, siteId, this.inventory.items(),
      (itemId, site) => this.inventory.quantityAt(itemId, site), this.chosen(), id => this.products.product(id));
  });
  readonly ready = computed(() => this.inventory.loaded() && this.siteId() !== null);
  readonly sellable = computed(() => this.ready() && canSell(this.plan()));
  readonly problems = computed(() => this.plan().filter(l => l.problem !== null).length);
  /** Glass lines and extra concepts are listed as "no stock". */
  readonly untracked = computed(() => (this.sold()?.lines.length ?? 0) + (this.sold()?.extras.length ?? 0));

  constructor() {
    // Default to the first site once the inventory arrives.
    effect(() => {
      const first = this.inventory.sites()[0];
      if (this.siteId() === null && first) this.siteId.set(first.id);
    });
  }

  ngOnInit(): void {
    this.store.clearError();
    this.inventory.ensureLoaded();
    this.products.ensureLoaded();
  }

  onSite(event: Event): void { this.siteId.set(Number((event.target as HTMLSelectElement).value)); }

  onItem(productIndex: number, event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    this.chosen.update(map => new Map(map).set(productIndex, value));
  }

  /** "330 × 214 cm", the code, or the colour, to tell items apart. */
  itemLabel(item: Pick<InventoryItem, 'id'>): string {
    const full = this.inventory.item(item.id);
    if (!full) return `#${item.id}`;
    return itemSize(full) || full.sku || full.color || `#${full.id}`;
  }

  onMethod(event: Event): void { this.method.set((event.target as HTMLSelectElement).value as PaymentMethod); }

  confirm(): void {
    this.submitted.set(true);
    const siteId = this.siteId();
    if (!this.sellable() || siteId === null) return;
    if (this.direct) {
      const snapshot = this.snapshot();
      if (!this.method() || !snapshot) return;
      this.store.createSale({snapshot, siteId, lines: toSaleLines(this.plan())}, result => {
        this.inventory.applyRecordedLevels(result.levels);
        this.quoting.clear();
        this.dialogRef.close(result.quote);
      });
      return;
    }
    this.store.sell(this.quote!.id, {siteId, lines: toSaleLines(this.plan())}, result => {
      this.inventory.applyRecordedLevels(result.levels);
      this.dialogRef.close(true);
    });
  }
}

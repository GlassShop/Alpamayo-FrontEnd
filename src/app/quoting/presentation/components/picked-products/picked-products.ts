import {Component, computed, inject, output} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TranslatePipe} from '@ngx-translate/core';
import {QuotingStore, QuoteProductView} from '../../../application/quoting.store';
import {igvOf, subtotalWithoutIgv} from '../../../domain/services/square-foot-calculator';
import {priceNote} from '../../price-note';

/**
 * Right side of the product page, adapted from the Figma "Venta Directa"
 * current sale: the products picked from the cards, where the seller changes
 * the whole quantity and the unit price (within the allowed discount), with
 * subtotal, IGV and total, and the red button that adds them to the quote.
 */
@Component({
  selector: 'app-picked-products',
  imports: [DecimalPipe, TranslatePipe, MatIconModule, MatTooltipModule],
  templateUrl: './picked-products.html',
  styleUrl: './picked-products.css'
})
export class PickedProducts {
  readonly quoting = inject(QuotingStore);
  readonly adjustment = priceNote;

  readonly subtotal = computed(() => subtotalWithoutIgv(this.quoting.pickedTotal()));
  readonly igv = computed(() => igvOf(this.quoting.pickedTotal()));
  /** Rows just moved into the quote (the list is then empty and the page closes it). */
  readonly added = output<number>();

  step(view: QuoteProductView, delta: number): void {
    const current = Number.isInteger(view.line.quantity) && view.line.quantity >= 1 ? view.line.quantity : 1;
    const next = current + delta;
    if (next < 1) return;
    this.quoting.updatePicked(view.line.id, {quantity: next});
  }

  onQuantity(id: number, event: Event): void {
    const value = (event.target as HTMLInputElement).valueAsNumber;
    this.quoting.updatePicked(id, {quantity: Number.isFinite(value) ? value : 0});
  }

  /** An empty field goes back to the catalog price. */
  onPrice(view: QuoteProductView, event: Event): void {
    const field = event.target as HTMLInputElement;
    const value = field.value === '' ? null : Math.round(field.valueAsNumber * 100) / 100;
    this.quoting.updatePicked(view.line.id, {adjustedPrice: value !== null && Number.isFinite(value) ? value : null});
  }

  resetPrice(id: number): void { this.quoting.updatePicked(id, {adjustedPrice: null}); }

  remove(id: number): void { this.quoting.removePicked(id); }

  clear(): void { this.quoting.clearPicked(); }

  addToQuote(): void {
    const added = this.quoting.addPickedToQuote();
    if (added) this.added.emit(added);
  }
}

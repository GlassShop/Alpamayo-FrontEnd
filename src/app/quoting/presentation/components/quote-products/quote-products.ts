import {Component, inject, input} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TranslatePipe} from '@ngx-translate/core';
import {QuotingStore, QuoteProductView} from '../../../application/quoting.store';
import {priceNote} from '../../price-note';

/**
 * Catalog products on the quote (glass sheets, aluminium, accessories,
 * acrylics…), added from the Productos page or from the Catálogo. Here the seller sees them next to the glass, changes the
 * whole quantity or types a final unit price within the allowed discount.
 */
@Component({
  selector: 'app-quote-products',
  imports: [DecimalPipe, RouterLink, TranslatePipe, MatIconModule, MatTooltipModule],
  templateUrl: './quote-products.html',
  styleUrl: './quote-products.css'
})
export class QuoteProducts {
  readonly quoting = inject(QuotingStore);

  /** Rows with a higher id were added since the seller last saw the quoter. */
  readonly newAfter = input(Number.MAX_SAFE_INTEGER);

  /** Page where products are added, offered as a button; null where they are already being added. */
  readonly browseLink = input<string | null>(null);

  onQuantity(id: number, event: Event): void {
    const value = (event.target as HTMLInputElement).valueAsNumber;
    this.quoting.updateProduct(id, {quantity: Number.isFinite(value) ? value : 0});
  }

  /** An empty field goes back to the catalog price. */
  onPrice(view: QuoteProductView, event: Event): void {
    const field = event.target as HTMLInputElement;
    const value = field.value === '' ? null : Math.round(field.valueAsNumber * 100) / 100;
    this.quoting.updateProduct(view.line.id, {adjustedPrice: value !== null && Number.isFinite(value) ? value : null});
  }

  resetPrice(id: number): void { this.quoting.updateProduct(id, {adjustedPrice: null}); }

  readonly adjustment = priceNote;
}

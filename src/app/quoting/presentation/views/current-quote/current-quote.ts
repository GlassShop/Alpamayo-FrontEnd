import {Component, inject, OnInit} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {QuotingStore} from '../../../application/quoting.store';
import {SaleSettingsStore} from '../../../../catalog/application/sale-settings.store';
import {ProductsStore} from '../../../../catalog/application/products.store';
import {QuotePanel} from '../../components/quote-panel/quote-panel';

/**
 * The quote being built, in full: glass added from the quoter, products added
 * from the product page, the customer, extra concepts, totals, and saving.
 * This is where the seller finishes the quote.
 */
@Component({
  selector: 'app-current-quote',
  imports: [TranslatePipe, MatIconModule, QuotePanel],
  templateUrl: './current-quote.html',
  styleUrl: './current-quote.css'
})
export class CurrentQuote implements OnInit {
  readonly quoting = inject(QuotingStore);
  private readonly saleSettings = inject(SaleSettingsStore);
  private readonly products = inject(ProductsStore);

  ngOnInit(): void {
    this.saleSettings.ensureLoaded();
    this.products.ensureLoaded();
  }
}

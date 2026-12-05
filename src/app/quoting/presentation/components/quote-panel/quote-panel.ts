import {Component, computed, DestroyRef, inject, OnInit} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TranslatePipe} from '@ngx-translate/core';
import {CatalogStore} from '../../../../catalog/application/catalog.store';
import {glassTypeLabel} from '../../../../catalog/domain/model/glass-type.entity';
import {QuotingStore, QuoteLineView} from '../../../application/quoting.store';
import {QuoteFooter} from '../quote-footer/quote-footer';
import {QuoteCustomer} from '../quote-customer/quote-customer';
import {QuoteProducts} from '../quote-products/quote-products';
import {QuoteExtras} from '../quote-extras/quote-extras';
import {FreshQuoteRows} from '../../fresh-quote-rows';
import {LINE_PARAM, PRODUCTS_PATH, PROJECTS_QUOTE_PATH, QUOTER_PATH} from '../../quote-cart.adapter';
import {priceNote} from '../../price-note';

/**
 * The quote being built, on the "Cotización actual" page: customer, glass
 * lines (added from the quoter), products (added from the product page),
 * projects (added from Proyectos), extra concepts, totals, and saving.
 */
@Component({
  selector: 'app-quote-panel',
  imports: [DecimalPipe, RouterLink, TranslatePipe, MatIconModule, MatTooltipModule, QuoteCustomer, QuoteProducts, QuoteExtras, QuoteFooter],
  templateUrl: './quote-panel.html',
  styleUrl: './quote-panel.css'
})
export class QuotePanel implements OnInit {
  readonly quoting = inject(QuotingStore);
  private readonly catalog = inject(CatalogStore);
  private readonly router = inject(Router);

  readonly label = glassTypeLabel;
  readonly adjustment = priceNote;
  readonly quoterPath = QUOTER_PATH;
  readonly productsPath = PRODUCTS_PATH;
  readonly projectsPath = PROJECTS_QUOTE_PATH;

  /** Rows with a higher id were added since the seller last saw a quote page; they are highlighted once. */
  readonly newAfter = inject(FreshQuoteRows).openVisit(inject(DestroyRef));

  readonly selectedListName = computed(() =>
    this.catalog.priceLists().find(l => l.id === this.quoting.priceListId())?.name ?? ''
  );

  ngOnInit(): void { this.catalog.ensureLoaded(); }

  remove(id: number): void { this.quoting.removeLine(id); }

  /** Glass lines are changed in the quoter form. */
  editGlass(view: QuoteLineView): void {
    this.router.navigate([QUOTER_PATH], {queryParams: {[LINE_PARAM]: view.line.id}}).then();
  }
}

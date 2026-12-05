import {Component, computed, inject, OnInit} from '@angular/core';
import {DatePipe, DecimalPipe} from '@angular/common';
import {Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TranslatePipe, TranslateService} from '@ngx-translate/core';
import {SavedQuotesStore, StatusFilter} from '../../../application/saved-quotes.store';
import {QuoteActions} from '../../quote-actions';
import {QuotingStore} from '../../../application/quoting.store';
import {IamStore} from '../../../../iam/application/iam.store';
import {CatalogStore} from '../../../../catalog/application/catalog.store';
import {QUOTE_KINDS, QuoteKind, quoteDiscount, SavedQuote} from '../../../domain/model/saved-quote.entity';
import {TabBar, TabOption} from '../../../../shared/presentation/components/tab-bar/tab-bar';
import {COMPANY_PROFILE} from '../../../../shared/domain/model/company-profile';
import {CURRENT_QUOTE_PATH} from '../../quote-cart.adapter';
import {PaymentCoverage, paymentCoverage} from '../../../domain/model/quote-payment.entity';

/**
 * Where a document is. Contracts: from the sale and the money together.
 * Proformas: valid or expired. Sales: sold or annulled.
 */
export type QuoteState = 'open' | 'paid' | 'sold-due' | 'done' | 'valid' | 'expired' | 'converted' | 'sold' | 'annulled';

export function quoteState(quote: Pick<SavedQuote, 'kind' | 'status'>, coverage: PaymentCoverage, expired = false): QuoteState {
  if (quote.kind === 'SALE') return quote.status === 'ANNULLED' ? 'annulled' : 'sold';
  if (quote.kind === 'PROFORMA') return quote.status === 'CONVERTED' ? 'converted' : expired ? 'expired' : 'valid';
  if (quote.status === 'SOLD') return coverage.state === 'PAID' ? 'done' : 'sold-due';
  return coverage.state === 'PAID' ? 'paid' : 'open';
}

const KIND_ICON: Readonly<Record<QuoteKind, string>> = {SALE: 'point_of_sale', PROFORMA: 'request_quote', CONTRACT: 'handshake'};

/**
 * "Mis cotizaciones", as in the Figma collection queue: each quote with what
 * was paid, a payment coverage bar, the balance and its state. Its author (or the CEO)
 * records payments (abonos) until it is fully paid; open quotes without
 * payments are edited; quotes are marked as sold; the CEO annuls a sale or a
 * payment. The CEO sees every quote, filters by seller and sees discounts.
 */
@Component({
  selector: 'app-saved-quotes',
  imports: [DatePipe, DecimalPipe, RouterLink, TranslatePipe, MatIconModule, MatTooltipModule, TabBar],
  templateUrl: './saved-quotes.html',
  styleUrl: './saved-quotes.css'
})
export class SavedQuotes implements OnInit {
  readonly store = inject(SavedQuotesStore);
  readonly iam = inject(IamStore);
  private readonly quoting = inject(QuotingStore);
  private readonly catalog = inject(CatalogStore);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  /** Soles taken off the catalog prices; shown to the CEO. */
  readonly discount = quoteDiscount;
  readonly actions = inject(QuoteActions);
  readonly statuses: readonly StatusFilter[] = ['ALL', 'DUE', 'OPEN', 'SOLD'];

  readonly isContracts = computed(() => this.store.kindFilter() === 'CONTRACT');
  /** Ventas · Proformas · Contratos, with how many each has. */
  readonly tabs = computed<TabOption<QuoteKind>[]>(() => QUOTE_KINDS.map(kind => ({
    id: kind, icon: KIND_ICON[kind], labelKey: `quotes.kinds.plural.${kind}`, badge: this.store.kindCounts()[kind] || null,
  })));

  readonly rows = computed(() => {
    const today = new Date();
    return this.store.quotes().map(quote => {
      const coverage = paymentCoverage(quote);
      const validUntil = new Date(quote.createdAt);
      validUntil.setDate(validUntil.getDate() + COMPANY_PROFILE.quoteValidityDays);
      return {quote, coverage, validUntil, state: quoteState(quote, coverage, validUntil < today)};
    });
  });

  setKind(kind: QuoteKind): void {
    this.store.kindFilter.set(kind);
    this.store.statusFilter.set('ALL');
  }

  onStatus(event: Event): void {
    this.store.statusFilter.set((event.target as HTMLSelectElement).value as StatusFilter);
  }

  ngOnInit(): void {
    this.store.clearError();
    this.store.load();
    this.catalog.ensureLoaded();
  }

  onSearch(event: Event): void { this.store.search.set((event.target as HTMLInputElement).value); }

  onSeller(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.store.sellerFilter.set(value ? Number(value) : null);
  }

  /** Opens the quote in the quoter. Asks first if there is an unsaved quote in progress. */
  edit(quote: SavedQuote): void {
    if (!this.actions.canEdit(quote)) return;
    const busy = this.quoting.rowCount() > 0 && this.quoting.editing()?.id !== quote.id;
    if (busy && !globalThis.confirm?.(this.translate.instant('quotes.list.confirm-replace'))) return;
    this.store.open(quote.id, full => {
      this.quoting.loadForEditing(full);
      this.router.navigate([CURRENT_QUOTE_PATH]).then();
    });
  }
}

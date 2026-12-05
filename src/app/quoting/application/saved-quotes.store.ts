import {computed, inject, Injectable, signal} from '@angular/core';
import {Observable} from 'rxjs';
import {HttpErrorResponse} from '@angular/common/http';
import {ContractDetails, NewPayment, NewSale, QuotesApi, SellCommand, StockChangeResult} from '../infrastructure/quotes-api';
import {paymentCoverage} from '../domain/model/quote-payment.entity';
import {QuoteDetails, QuoteDraftSnapshot, QuoteKind, QuoteStatus, SavedQuote} from '../domain/model/saved-quote.entity';
import {isValidDocument} from '../domain/model/document-id';

/** Why saving or loading failed. Values are translation key suffixes. */
export type SavedQuotesError =
  | 'load' | 'not-found' | 'save' | 'incomplete'
  | 'invalid-document' | 'missing-name' | 'invalid-advance' | 'terms-not-accepted' | 'totals-mismatch'
  | 'discount-too-high'
  // Sales
  | 'sold' | 'stock-changed' | 'sale' | 'missing-reason'
  // Payments
  | 'invalid-amount' | 'over-balance' | 'payment' | 'has-payments'
  // Proformas and sales
  | 'invalid-payment' | 'converted';

/** Filter of the list by state; DUE: something is still to be paid (the collection queue). */
export type StatusFilter = 'ALL' | QuoteStatus | 'DUE';

/** Normalised text for searching: lower case, no accents. */
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Saved documents — sales, proformas and contracts: "Mis cotizaciones" for
 * sellers and every document for the CEO (the server already filters by user;
 * the CEO can filter by seller here).
 */
@Injectable({providedIn: 'root'})
export class SavedQuotesStore {
  private readonly api = inject(QuotesApi);

  private readonly quotesSignal = signal<SavedQuote[]>([]);
  private readonly currentSignal = signal<SavedQuote | null>(null);
  private readonly loadingSignal = signal(false);
  private readonly savingSignal = signal(false);
  private readonly errorSignal = signal<SavedQuotesError | null>(null);

  readonly search = signal('');
  /** Seller id to filter by (CEO only), or null for everyone. */
  readonly sellerFilter = signal<number | null>(null);
  readonly statusFilter = signal<StatusFilter>('ALL');
  /** Which kind of document the list shows. */
  readonly kindFilter = signal<QuoteKind>('CONTRACT');

  /** Every quote the user may see, without the list's filters. */
  readonly all = this.quotesSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly saving = this.savingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  /** Quote opened in the print view. */
  readonly current = this.currentSignal.asReadonly();

  /** Documents of each kind, for the tab counters. */
  readonly kindCounts = computed(() => {
    const counts: Record<QuoteKind, number> = {SALE: 0, PROFORMA: 0, CONTRACT: 0};
    for (const quote of this.quotesSignal()) counts[quote.kind]++;
    return counts;
  });

  /** Newest first, filtered by kind, search text, seller and state. */
  readonly quotes = computed(() => {
    const q = fold(this.search().trim());
    const seller = this.sellerFilter();
    const status = this.statusFilter();
    const kind = this.kindFilter();
    return [...this.quotesSignal()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      // A converted proforma stays among the proformas (marked), and its contract among the contracts.
      .filter(quote => quote.kind === kind)
      .filter(quote => seller === null || quote.seller.id === seller)
      .filter(quote => kind !== 'CONTRACT' || status === 'ALL'
        || (status === 'DUE' ? paymentCoverage(quote).balance > 0 : quote.status === status))
      .filter(quote => !q || [quote.number, quote.fromProforma?.number, quote.customer.name, quote.customer.docNumber]
        .some(t => !!t && fold(t).includes(q)));
  });

  /** Sellers that appear in the loaded quotes, for the CEO filter. */
  readonly sellers = computed(() => {
    const byId = new Map(this.quotesSignal().map(q => [q.seller.id, q.seller.fullName]));
    return [...byId].map(([id, fullName]) => ({id, fullName})).sort((a, b) => a.fullName.localeCompare(b.fullName));
  });

  load(): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    this.api.getAll().subscribe({
      next: quotes => { this.quotesSignal.set(quotes); this.loadingSignal.set(false); },
      error: () => { this.errorSignal.set('load'); this.loadingSignal.set(false); }
    });
  }

  /** Loads one quote (e.g. for the print view or to edit it). */
  open(id: number, onLoaded?: (quote: SavedQuote) => void): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    this.currentSignal.set(null);
    this.api.getById(id).subscribe({
      next: quote => { this.currentSignal.set(quote); this.loadingSignal.set(false); onLoaded?.(quote); },
      error: (e: unknown) => {
        this.errorSignal.set(e instanceof HttpErrorResponse && e.status === 404 ? 'not-found' : 'load');
        this.loadingSignal.set(false);
      }
    });
  }

  /**
   * Checks what the seller filled in before sending; returns the first problem
   * or null. A contract needs everything; a proforma or a sale only checks a
   * document number when one was typed (and a sale, its payment method).
   */
  validate(snapshot: QuoteDraftSnapshot | null): SavedQuotesError | null {
    if (!snapshot) return 'incomplete';
    const {customer} = snapshot;
    if (snapshot.kind !== 'CONTRACT') {
      if (customer.docNumber && (!customer.docType || !isValidDocument(customer.docType, customer.docNumber))) return 'invalid-document';
      if (snapshot.kind === 'SALE' && !snapshot.paymentMethod) return 'invalid-payment';
      return null;
    }
    return contractProblem({...snapshot, total: snapshot.total});
  }

  /** Creates the quote, or updates it when `id` is given. */
  save(snapshot: QuoteDraftSnapshot | null, id: number | null, onSaved: (quote: SavedQuote) => void): void {
    const problem = this.validate(snapshot);
    if (problem) { this.errorSignal.set(problem); return; }
    this.savingSignal.set(true);
    this.errorSignal.set(null);
    const request$ = id === null ? this.api.create(snapshot!) : this.api.update(id, snapshot!);
    request$.subscribe({
      next: saved => {
        this.quotesSignal.update(list => [saved, ...list.filter(q => q.id !== saved.id)]);
        this.savingSignal.set(false);
        onSaved(saved);
      },
      error: (e: unknown) => {
        this.savingSignal.set(false);
        this.errorSignal.set(saveError(e));
      }
    });
  }

  /**
   * Marks a quote as sold from a site. `onDone` receives the stock levels the
   * server changed, so the inventory can show them at once.
   */
  sell(id: number, command: SellCommand, onDone: (result: StockChangeResult) => void): void {
    if (!Number.isInteger(command.siteId)) { this.errorSignal.set('sale'); return; }
    this.changeSale(this.api.sell(id, command), onDone);
  }

  /** Annuls a sale (CEO); the reason is required. */
  cancelSale(id: number, reason: string, onDone: (result: StockChangeResult) => void): void {
    const clean = reason.trim();
    if (!clean) { this.errorSignal.set('missing-reason'); return; }
    this.changeSale(this.api.cancelSale(id, clean), onDone);
  }

  /**
   * Sells at once (venta): saves the sale, takes its products out of the site
   * and records it as paid in full, all in one step on the server.
   */
  createSale(sale: NewSale, onDone: (result: StockChangeResult) => void): void {
    const problem = this.validate(sale.snapshot);
    if (problem) { this.errorSignal.set(problem); return; }
    if (!Number.isInteger(sale.siteId)) { this.errorSignal.set('sale'); return; }
    this.savingSignal.set(true);
    this.errorSignal.set(null);
    this.api.createSale(sale).subscribe({
      next: result => {
        this.quotesSignal.update(list => [result.quote, ...list]);
        this.savingSignal.set(false);
        onDone(result);
      },
      error: (e: unknown) => {
        this.savingSignal.set(false);
        this.errorSignal.set(e instanceof HttpErrorResponse && e.status === 422 ? 'totals-mismatch' : saleError(e));
      }
    });
  }

  /**
   * Turns a proforma into a contract with the customer and payment data a
   * contract needs. The proforma stays, marked as converted, linked to it.
   */
  convert(proforma: SavedQuote, details: QuoteDetails, onDone: (contract: SavedQuote) => void): void {
    const problem = contractProblem({...details, total: proforma.total});
    if (problem) { this.errorSignal.set(problem); return; }
    this.savingSignal.set(true);
    this.errorSignal.set(null);
    this.api.convert(proforma.id, details as ContractDetails).subscribe({
      next: ({contract, proforma: converted}) => {
        this.quotesSignal.update(list => [contract, ...list.map(q => q.id === converted.id ? converted : q)]);
        if (this.currentSignal()?.id === converted.id) this.currentSignal.set(converted);
        this.savingSignal.set(false);
        onDone(contract);
      },
      error: (e: unknown) => {
        this.savingSignal.set(false);
        const code = e instanceof HttpErrorResponse ? e.error?.code : null;
        this.errorSignal.set(code === 'converted' ? 'converted' : saveError(e));
      }
    });
  }

  /** The quote with this id as last loaded (list or single view); reactive inside a computed. */
  find(id: number): SavedQuote | undefined {
    const current = this.currentSignal();
    return current?.id === id ? current : this.quotesSignal().find(q => q.id === id);
  }

  /** Records a payment of at most the balance. */
  addPayment(quote: SavedQuote, payment: NewPayment, onDone: (quote: SavedQuote) => void): void {
    const amount = Math.round(payment.amount * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) { this.errorSignal.set('invalid-amount'); return; }
    if (amount > paymentCoverage(quote).balance) { this.errorSignal.set('over-balance'); return; }
    const note = payment.note?.trim();
    this.changeQuote(this.api.addPayment(quote.id, {amount, method: payment.method, ...(note ? {note} : {})}), onDone);
  }

  /** Annuls a payment (CEO); the reason is required. */
  cancelPayment(quoteId: number, paymentId: number, reason: string, onDone: (quote: SavedQuote) => void): void {
    const clean = reason.trim();
    if (!clean) { this.errorSignal.set('missing-reason'); return; }
    this.changeQuote(this.api.cancelPayment(quoteId, paymentId, clean), onDone);
  }

  clearError(): void { this.errorSignal.set(null); }

  private changeQuote(request$: Observable<SavedQuote>, onDone: (quote: SavedQuote) => void): void {
    this.savingSignal.set(true);
    this.errorSignal.set(null);
    request$.subscribe({
      next: quote => {
        this.replace(quote);
        this.savingSignal.set(false);
        onDone(quote);
      },
      error: (e: unknown) => {
        this.savingSignal.set(false);
        this.errorSignal.set(paymentError(e));
      }
    });
  }

  private replace(quote: SavedQuote): void {
    this.quotesSignal.update(list => list.map(q => q.id === quote.id ? quote : q));
    if (this.currentSignal()?.id === quote.id) this.currentSignal.set(quote);
  }

  private changeSale(request$: Observable<StockChangeResult>, onDone: (result: StockChangeResult) => void): void {
    this.savingSignal.set(true);
    this.errorSignal.set(null);
    request$.subscribe({
      next: result => {
        this.quotesSignal.update(list => list.map(q => q.id === result.quote.id ? result.quote : q));
        if (this.currentSignal()?.id === result.quote.id) this.currentSignal.set(result.quote);
        this.savingSignal.set(false);
        onDone(result);
      },
      error: (e: unknown) => {
        this.savingSignal.set(false);
        this.errorSignal.set(saleError(e));
      }
    });
  }
}

/** What a contract needs: a valid DNI/RUC, the name, the payment method, an advance up to the total and the accepted terms. */
function contractProblem(d: QuoteDetails & {total: number}): SavedQuotesError | null {
  const {customer} = d;
  if (!customer.docType || !customer.docNumber || !isValidDocument(customer.docType, customer.docNumber)) return 'invalid-document';
  if (!customer.name?.trim()) return 'missing-name';
  if (!d.paymentMethod) return 'invalid-payment';
  if (!Number.isFinite(d.advance) || d.advance < 0 || d.advance > d.total) return 'invalid-advance';
  if (!d.termsAccepted) return 'terms-not-accepted';
  return null;
}

/** Prices changed meanwhile (422), the CEO lowered the maximum discount, or the quote was sold meanwhile. */
function saveError(e: unknown): SavedQuotesError {
  if (!(e instanceof HttpErrorResponse)) return 'save';
  if (e.status === 422) return 'totals-mismatch';
  if (e.error?.code === 'sold') return 'sold';
  if (e.error?.code === 'has-payments') return 'has-payments';
  return e.error?.code === 'discount-too-high' ? 'discount-too-high' : 'save';
}

/** The balance changed meanwhile (another payment), or the reason is missing. */
function paymentError(e: unknown): SavedQuotesError {
  const code = e instanceof HttpErrorResponse ? e.error?.code : null;
  if (code === 'over-balance' || code === 'invalid-amount' || code === 'missing-reason') return code;
  return 'payment';
}

/** Someone sold or annulled it meanwhile, or the stock changed since the dialog was opened. */
function saleError(e: unknown): SavedQuotesError {
  const code = e instanceof HttpErrorResponse ? e.error?.code : null;
  if (code === 'sold' || code === 'not-sold') return 'sold';
  if (code === 'stock-problem') return 'stock-changed';
  if (code === 'missing-reason') return 'missing-reason';
  return 'sale';
}

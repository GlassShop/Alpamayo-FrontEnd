import {inject, Injectable} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {IamStore} from '../../iam/application/iam.store';
import {SavedQuote} from '../domain/model/saved-quote.entity';
import {SellQuoteDialog, SellQuoteDialogData} from './components/sell-quote-dialog/sell-quote-dialog';
import {CancelSaleDialog, CancelSaleDialogData} from './components/cancel-sale-dialog/cancel-sale-dialog';
import {PaymentsDialog, PaymentsDialogData} from './components/payments-dialog/payments-dialog';
import {activePayments, paymentCoverage} from '../domain/model/quote-payment.entity';
import {SaveQuoteDialog, SaveQuoteDialogData} from './components/save-quote-dialog/save-quote-dialog';
import {QuotingStore} from '../application/quoting.store';

/**
 * What the signed-in user may do with a saved quote, and the dialogs to do
 * it, shared by the saved quotes list and the print view.
 */
@Injectable({providedIn: 'root'})
export class QuoteActions {
  private readonly iam = inject(IamStore);
  private readonly dialog = inject(MatDialog);
  private readonly quoting = inject(QuotingStore);

  /** Its author or whoever sees every quote (the CEO). */
  private isMine(quote: SavedQuote): boolean {
    return this.iam.currentUser()?.id === quote.seller.id || this.iam.can('quotes.view-all');
  }

  /**
   * An open proforma, or an open contract without payments (what was charged
   * must not change). A sale is never edited: it was sold and paid at once.
   */
  canEdit(quote: SavedQuote): boolean {
    if (quote.status !== 'OPEN' || quote.kind === 'SALE') return false;
    return quote.kind === 'PROFORMA' || activePayments(quote.payments).length === 0;
  }

  /** Only contracts are paid in parts: their author or the CEO records a payment while something is left. */
  canAddPayment(quote: SavedQuote): boolean {
    return quote.kind === 'CONTRACT' && this.isMine(quote) && paymentCoverage(quote).balance > 0;
  }

  /** Contracts show their payments; a sale was paid at once and a proforma is not paid. */
  hasPayments(quote: SavedQuote): boolean { return quote.kind === 'CONTRACT'; }

  /** An open proforma can become a contract. */
  canConvert(quote: SavedQuote): boolean { return quote.kind === 'PROFORMA' && quote.status === 'OPEN' && this.iam.can('quote'); }

  /** Asks what the contract still needs and creates it from the proforma. */
  convert(quote: SavedQuote): void {
    this.dialog.open<SaveQuoteDialog, SaveQuoteDialogData, SavedQuote>(SaveQuoteDialog, {
      data: {convertFrom: quote}, width: '640px', maxWidth: 'calc(100vw - 32px)', autoFocus: '#sq-doc', panelClass: 'al-dialog'
    }).afterClosed().subscribe(contract => {
      // The proforma can no longer be changed: the quote being built stops editing it.
      if (contract && this.quoting.editing()?.id === quote.id) this.quoting.clear();
    });
  }

  /** Only the CEO annuls a wrong payment. */
  canCancelPayment(): boolean { return this.iam.can('sales.cancel'); }

  /** The payments of a quote: history, and recording a new one. */
  payments(quote: SavedQuote): void {
    this.dialog.open<PaymentsDialog, PaymentsDialogData>(PaymentsDialog, {
      data: {quoteId: quote.id}, width: '600px', maxWidth: 'calc(100vw - 32px)', autoFocus: '#pay-amount', panelClass: 'al-dialog'
    });
  }

  /** A contract is marked as sold when its goods leave (a sale already left when it was made). */
  canSell(quote: SavedQuote): boolean { return quote.kind === 'CONTRACT' && quote.status === 'OPEN' && this.isMine(quote); }

  canCancelSale(quote: SavedQuote): boolean { return quote.status === 'SOLD' && this.iam.can('sales.cancel'); }

  sell(quote: SavedQuote): void {
    this.dialog.open<SellQuoteDialog, SellQuoteDialogData>(SellQuoteDialog, {
      data: {quote}, width: '720px', maxWidth: 'calc(100vw - 32px)', autoFocus: '#sell-site', panelClass: 'al-dialog'
    });
  }

  cancelSale(quote: SavedQuote): void {
    this.dialog.open<CancelSaleDialog, CancelSaleDialogData>(CancelSaleDialog, {
      data: {quote}, width: '520px', maxWidth: 'calc(100vw - 32px)', autoFocus: '#cs-reason', panelClass: 'al-dialog'
    });
  }
}

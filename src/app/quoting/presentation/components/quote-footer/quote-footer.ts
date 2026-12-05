import {Component, inject, output, signal} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {RouterLink} from '@angular/router';
import {MatDialog} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TranslatePipe} from '@ngx-translate/core';
import {QuotingStore} from '../../../application/quoting.store';
import {QuoteKind, SavedQuote} from '../../../domain/model/saved-quote.entity';
import {SellQuoteDialog, SellQuoteDialogData} from '../sell-quote-dialog/sell-quote-dialog';
import {SaveQuoteDialog, SaveQuoteDialogData} from '../save-quote-dialog/save-quote-dialog';

/**
 * Bottom of the current quote: the notice of a document just saved, a warning
 * when current prices changed the total of a document being edited, and how
 * to finish it — "Venta" (sold and paid now), "Proforma" (just how much it
 * costs, nothing required) or "Contrato" (every field required). A document
 * being edited is saved again as what it is.
 */
@Component({
  selector: 'app-quote-footer',
  imports: [DecimalPipe, RouterLink, TranslatePipe, MatIconModule, MatTooltipModule],
  templateUrl: './quote-footer.html',
  styleUrl: './quote-footer.css'
})
export class QuoteFooter {
  readonly quoting = inject(QuotingStore);
  private readonly dialog = inject(MatDialog);

  /** The quote was cleared, so the page can reset its own form. */
  readonly cleared = output<void>();
  /** Quote just saved, to offer printing it. */
  readonly justSaved = signal<SavedQuote | null>(null);

  /** Starts a new quote (also leaves edit mode of a saved one). */
  clearQuote(): void {
    this.quoting.clear();
    this.justSaved.set(null);
    this.cleared.emit();
  }

  /** Kind of the document being edited (older drafts: contract), or null for a new one. */
  editingKind(): QuoteKind | null {
    const editing = this.quoting.editing();
    return editing ? editing.kind ?? 'CONTRACT' : null;
  }

  /** Saves as a proforma or a contract. */
  openSaveDialog(kind: Exclude<QuoteKind, 'SALE'>): void {
    const data: SaveQuoteDialogData = {kind, initial: this.quoting.editing()?.details};
    this.dialog.open<SaveQuoteDialog, SaveQuoteDialogData, SavedQuote>(SaveQuoteDialog, {
      data, width: '640px', maxWidth: 'calc(100vw - 32px)', autoFocus: kind === 'CONTRACT' ? '#sq-doc' : '#sq-name', panelClass: 'al-dialog'
    }).afterClosed().subscribe(saved => { if (saved) this.justSaved.set(saved); });
  }

  /** Sells now: paid in full, the products leave one site. */
  sell(): void {
    this.dialog.open<SellQuoteDialog, SellQuoteDialogData, SavedQuote>(SellQuoteDialog, {
      data: {}, width: '720px', maxWidth: 'calc(100vw - 32px)', autoFocus: '#sell-site', panelClass: 'al-dialog'
    }).afterClosed().subscribe(sold => { if (sold) this.justSaved.set(sold); });
  }
}

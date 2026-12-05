import {Component, computed, effect, inject, signal, untracked} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TranslatePipe} from '@ngx-translate/core';
import {QuotingStore} from '../../../application/quoting.store';
import {CustomerLookupStore} from '../../../application/customer-lookup.store';
import {cleanDocNumber, docTypeOf, isValidDocument} from '../../../domain/model/document-id';

/**
 * Who the quote is for, at the top of the quote panel: the seller types the
 * DNI or RUC and the customer is filled in from the lookup; when it is not
 * found, the name is typed by hand. The save dialog starts from it.
 */
@Component({
  selector: 'app-quote-customer',
  imports: [TranslatePipe, MatIconModule, MatTooltipModule],
  templateUrl: './quote-customer.html',
  styleUrl: './quote-customer.css'
})
export class QuoteCustomer {
  readonly quoting = inject(QuotingStore);
  readonly lookup = inject(CustomerLookupStore);

  readonly rawDoc = signal('');
  readonly manualName = signal('');
  readonly docNumber = computed(() => cleanDocNumber(this.rawDoc()));
  readonly docType = computed(() => docTypeOf(this.docNumber()));
  readonly docValid = computed(() => {
    const type = this.docType();
    return !!type && isValidDocument(type, this.docNumber());
  });
  /** The lookup answer is about the document typed here (the save dialog uses the same lookup). */
  private readonly ownLookup = computed(() => this.docValid() && this.lookup.lastNumber() === this.docNumber());
  readonly status = computed(() => this.ownLookup() ? this.lookup.status() : 'idle');
  /** Typing the name by hand: the document was not found or the lookup service is down. */
  readonly manual = computed(() => this.status() === 'not-found' || this.status() === 'error');

  constructor() {
    // Look up as soon as the number is a valid DNI or RUC.
    effect(() => {
      const type = this.docType();
      const number = this.docNumber();
      if (!type || !this.docValid() || untracked(() => this.quoting.customer())) return;
      untracked(() => this.lookup.lookup(type, number));
    });
    // Found: that is the customer.
    effect(() => {
      const holder = this.lookup.holder();
      if (!holder || !this.ownLookup() || holder.docNumber !== this.docNumber() || untracked(() => this.quoting.customer())) return;
      untracked(() => {
        this.quoting.setCustomer({
          docType: holder.docType, docNumber: holder.docNumber, name: holder.name,
          ...(holder.phone ? {phone: holder.phone} : {}), ...(holder.address ? {address: holder.address} : {}),
        });
        this.reset();
      });
    });
  }

  onDoc(event: Event): void { this.rawDoc.set((event.target as HTMLInputElement).value); }
  onName(event: Event): void { this.manualName.set((event.target as HTMLInputElement).value); }

  useManual(): void {
    const type = this.docType();
    const name = this.manualName().trim();
    if (!type || !this.docValid() || !name) return;
    this.quoting.setCustomer({docType: type, docNumber: this.docNumber(), name: name.slice(0, 120)});
    this.reset();
  }

  change(): void {
    this.quoting.setCustomer(null);
    this.reset();
  }

  private reset(): void {
    this.rawDoc.set('');
    this.manualName.set('');
  }
}

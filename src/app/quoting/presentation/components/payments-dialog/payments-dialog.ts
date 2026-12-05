import {Component, computed, effect, inject, OnInit, signal, untracked} from '@angular/core';
import {DatePipe, DecimalPipe} from '@angular/common';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {SavedQuotesStore} from '../../../application/saved-quotes.store';
import {PAYMENT_METHODS, PaymentMethod} from '../../../domain/model/payment-method';
import {paymentCoverage, QuotePayment} from '../../../domain/model/quote-payment.entity';
import {QuoteActions} from '../../quote-actions';
import {MAX_CANCEL_REASON} from '../cancel-sale-dialog/cancel-sale-dialog';

export interface PaymentsDialogData {
  quoteId: number;
}

/**
 * Payments of a saved quote (registro de abonos): how much of the total is
 * covered, every payment with who received it, and a form to record a new one
 * of at most the balance. The CEO annuls a wrong payment with a reason; it stays
 * in the history, crossed out.
 */
@Component({
  selector: 'app-payments-dialog',
  imports: [DatePipe, DecimalPipe, MatDialogModule, MatIconModule, TranslatePipe],
  templateUrl: './payments-dialog.html',
  styleUrl: './payments-dialog.css'
})
export class PaymentsDialog implements OnInit {
  private readonly data = inject<PaymentsDialogData>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<PaymentsDialog>);
  readonly store = inject(SavedQuotesStore);
  readonly actions = inject(QuoteActions);

  readonly methods = PAYMENT_METHODS;
  readonly maxReason = MAX_CANCEL_REASON;

  /** The quote as the store has it now, so a recorded payment shows at once. */
  readonly quote = computed(() => this.store.find(this.data.quoteId));
  readonly coverage = computed(() => {
    const quote = this.quote();
    return quote ? paymentCoverage(quote) : null;
  });
  /** Newest first. */
  readonly payments = computed(() => [...(this.quote()?.payments ?? [])].reverse());

  readonly amount = signal<number | null>(null);
  readonly method = signal<PaymentMethod | ''>('');
  readonly note = signal('');
  readonly submitted = signal(false);
  /** Payment being annulled and the reason typed for it. */
  readonly cancelling = signal<number | null>(null);
  readonly reason = signal('');
  /** Short confirmation after recording a payment. */
  readonly recorded = signal<number | null>(null);

  readonly amountProblem = computed(() => {
    const amount = this.amount();
    const balance = this.coverage()?.balance ?? 0;
    if (amount === null || !Number.isFinite(amount) || amount <= 0) return 'invalid-amount';
    if (Math.round(amount * 100) / 100 > balance) return 'over-balance';
    return null;
  });

  constructor() {
    // The amount starts as the whole balance, the most common payment.
    effect(() => {
      const balance = this.coverage()?.balance;
      if (balance !== undefined && untracked(() => this.amount()) === null) this.amount.set(balance);
    });
  }

  ngOnInit(): void { this.store.clearError(); }

  onAmount(event: Event): void {
    const value = (event.target as HTMLInputElement).valueAsNumber;
    this.amount.set(Number.isFinite(value) ? value : null);
  }
  onMethod(event: Event): void { this.method.set((event.target as HTMLSelectElement).value as PaymentMethod); }
  onNote(event: Event): void { this.note.set((event.target as HTMLInputElement).value); }
  onReason(event: Event): void { this.reason.set((event.target as HTMLTextAreaElement).value); }

  record(): void {
    this.submitted.set(true);
    this.recorded.set(null);
    const quote = this.quote();
    const method = this.method();
    if (!quote || this.amountProblem() || !method) return;
    const amount = Math.round(this.amount()! * 100) / 100;
    this.store.addPayment(quote, {amount, method, note: this.note()}, updated => {
      this.recorded.set(amount);
      this.submitted.set(false);
      this.note.set('');
      this.method.set('');
      this.amount.set(paymentCoverage(updated).balance || null);
    });
  }

  startCancel(payment: QuotePayment): void {
    this.cancelling.set(payment.id);
    this.recorded.set(null);
    this.reason.set('');
    this.store.clearError();
  }

  confirmCancel(): void {
    const id = this.cancelling();
    if (id === null || !this.reason().trim()) return;
    this.store.cancelPayment(this.data.quoteId, id, this.reason(), updated => {
      this.cancelling.set(null);
      this.amount.set(paymentCoverage(updated).balance || null);
    });
  }
}

import {Component, computed, effect, ElementRef, inject, OnInit, signal} from '@angular/core';
import {DecimalPipe} from '@angular/common';
import {FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {toSignal} from '@angular/core/rxjs-interop';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {TranslatePipe} from '@ngx-translate/core';
import {QuotingStore} from '../../../application/quoting.store';
import {SavedQuotesStore} from '../../../application/saved-quotes.store';
import {CustomerLookupStore} from '../../../application/customer-lookup.store';
import {IamStore} from '../../../../iam/application/iam.store';
import {cleanDocNumber, docTypeOf, isValidDocument} from '../../../domain/model/document-id';
import {PAYMENT_METHODS, PaymentMethod} from '../../../domain/model/payment-method';
import {QuoteCustomer, QuoteDetails, QuoteKind, SavedQuote} from '../../../domain/model/saved-quote.entity';
import {COMPANY_PROFILE} from '../../../../shared/domain/model/company-profile';
import {roundMoney} from '../../../domain/services/square-foot-calculator';
import {BaseForm} from '../../../../shared/presentation/components/base-form/base-form';

export interface SaveQuoteDialogData {
  /** CONTRACT (default): every field required. PROFORMA: every field optional, no payment. */
  kind?: Exclude<QuoteKind, 'SALE'>;
  /** Details of the document being edited, to pre-fill the form. */
  initial?: QuoteDetails;
  /** A saved proforma becoming a contract: the form asks what the contract still needs. */
  convertFrom?: SavedQuote;
}

/**
 * Modal to save the current quote as a contract or a proforma, or to turn a
 * saved proforma into a contract. A contract needs the customer (looked up by
 * DNI/RUC, or typed by hand when not found), payment method, advance and the
 * sale conditions accepted; a proforma asks nothing — its code identifies it.
 * Closes with the saved document.
 */
@Component({
  selector: 'app-save-quote-dialog',
  imports: [DecimalPipe, ReactiveFormsModule, TranslatePipe, MatIconModule],
  templateUrl: './save-quote-dialog.html',
  styleUrl: './save-quote-dialog.css'
})
export class SaveQuoteDialog extends BaseForm implements OnInit {
  readonly quoting = inject(QuotingStore);
  readonly savedQuotes = inject(SavedQuotesStore);
  readonly lookup = inject(CustomerLookupStore);
  readonly iam = inject(IamStore);
  private readonly ref = inject(MatDialogRef<SaveQuoteDialog, SavedQuote>);
  private readonly data = inject<SaveQuoteDialogData | null>(MAT_DIALOG_DATA, {optional: true});
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly paymentMethods = PAYMENT_METHODS;
  readonly convertFrom = this.data?.convertFrom ?? null;
  readonly kind: Exclude<QuoteKind, 'SALE'> = this.convertFrom ? 'CONTRACT' : this.data?.kind ?? 'CONTRACT';
  readonly isProforma = this.kind === 'PROFORMA';
  /** Total of the document: the proforma being converted, or the quote being built. */
  readonly total = computed(() => this.convertFrom?.total ?? this.quoting.total());
  readonly conditions = COMPANY_PROFILE.saleConditions;

  readonly form = new FormGroup({
    docNumber: new FormControl('', {nonNullable: true, validators: [Validators.required]}),
    name: new FormControl('', {nonNullable: true, validators: [Validators.required, Validators.maxLength(120)]}),
    phone: new FormControl('', {nonNullable: true, validators: [Validators.pattern(/^\+?[\d\s-]{6,15}$/)]}),
    address: new FormControl('', {nonNullable: true, validators: [Validators.maxLength(160)]}),
    paymentMethod: new FormControl<PaymentMethod | ''>('', {nonNullable: true, validators: [Validators.required]}),
    advance: new FormControl<number>(0, {nonNullable: true, validators: [Validators.required, Validators.min(0)]}),
    notes: new FormControl('', {nonNullable: true, validators: [Validators.maxLength(300)]}),
    termsAccepted: new FormControl(false, {nonNullable: true, validators: [Validators.requiredTrue]}),
  });

  private readonly docValue = toSignal(this.form.controls.docNumber.valueChanges, {initialValue: ''});
  private readonly advanceValue = toSignal(this.form.controls.advance.valueChanges, {initialValue: 0});

  readonly docNumber = computed(() => cleanDocNumber(this.docValue()));
  readonly docType = computed(() => docTypeOf(this.docNumber()));
  readonly docValid = computed(() => {
    const type = this.docType();
    return !!type && isValidDocument(type, this.docNumber());
  });
  /** Manual entry is offered when the lookup did not find the document or failed. */
  readonly manual = computed(() => ['not-found', 'error'].includes(this.lookup.status()));
  readonly balance = computed(() => roundMoney(this.total() - (Number(this.advanceValue()) || 0)));
  readonly advanceTooHigh = computed(() => (Number(this.advanceValue()) || 0) > this.total());
  readonly submitted = signal(false);
  private autoFilledName = '';

  constructor() {
    super();
    // Look up as soon as the number is a valid DNI or RUC.
    effect(() => {
      const type = this.docType();
      const number = this.docNumber();
      if (type && this.docValid()) this.lookup.lookup(type, number);
      else this.lookup.reset();
    });
    // Fill the customer data when found (phone/address only if still empty).
    effect(() => {
      const holder = this.lookup.holder();
      if (!holder) return;
      const c = this.form.controls;
      c.name.setValue(holder.name);
      this.autoFilledName = holder.name;
      if (holder.address && !c.address.value) c.address.setValue(holder.address);
      if (holder.phone && !c.phone.value) c.phone.setValue(holder.phone);
    });
    // A name filled for a previous document must not stay when the new one is not found.
    effect(() => {
      if (this.lookup.status() === 'not-found' && this.form.controls.name.value === this.autoFilledName) {
        this.form.controls.name.setValue('');
      }
    });
  }

  ngOnInit(): void {
    this.savedQuotes.clearError();
    if (this.isProforma) {
      // Nothing is required on a proforma.
      for (const name of ['docNumber', 'name', 'paymentMethod', 'advance', 'termsAccepted'] as const) {
        this.form.controls[name].clearValidators();
        this.form.controls[name].updateValueAndValidity();
      }
    }
    const initial = this.data?.initial ?? (this.convertFrom ? {
      customer: this.convertFrom.customer, paymentMethod: this.convertFrom.paymentMethod, advance: 0,
      termsAccepted: false, ...(this.convertFrom.notes ? {notes: this.convertFrom.notes} : {}),
    } : undefined);
    if (initial) {
      this.form.patchValue({
        paymentMethod: initial.paymentMethod ?? '', advance: initial.advance,
        notes: initial.notes ?? '', termsAccepted: initial.termsAccepted,
      });
    }
    // The customer chosen in the quote panel wins over the one saved before (not when converting a proforma).
    const customer = (this.convertFrom ? null : this.quoting.customer()) ?? initial?.customer;
    if (customer) {
      this.form.patchValue({
        docNumber: customer.docNumber ?? '', name: customer.name ?? '', phone: customer.phone ?? '', address: customer.address ?? '',
      });
    }
  }

  save(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    const type = this.docType();
    // A proforma only checks a document number that was typed.
    const docProblem = this.isProforma ? !!this.docNumber() && !this.docValid() : !type || !this.docValid();
    if (this.form.invalid || docProblem || (!this.isProforma && this.advanceTooHigh())) {
      this.focusFirstProblem();
      return;
    }
    const v = this.form.getRawValue();
    const customer: QuoteCustomer = {
      ...(type && this.docNumber() ? {docType: type, docNumber: this.docNumber()} : {}),
      ...(v.name.trim() ? {name: v.name.trim()} : {}),
      ...(v.phone.trim() ? {phone: v.phone.trim()} : {}),
      ...(v.address.trim() ? {address: v.address.trim()} : {}),
    };
    const details: QuoteDetails = {
      customer,
      paymentMethod: this.isProforma ? null : v.paymentMethod as PaymentMethod,
      advance: this.isProforma ? 0 : roundMoney(Number(v.advance) || 0),
      termsAccepted: this.isProforma ? false : v.termsAccepted,
      ...(v.notes.trim() ? {notes: v.notes.trim()} : {}),
    };
    if (this.convertFrom) {
      this.savedQuotes.convert(this.convertFrom, details, contract => this.ref.close(contract));
      return;
    }
    // Editing a document of the same kind updates it; otherwise a new one is created.
    const editing = this.quoting.editing();
    const editingId = editing && (editing.kind ?? 'CONTRACT') === this.kind ? editing.id : null;
    this.savedQuotes.save(this.quoting.toSnapshot(details, this.kind), editingId, saved => {
      this.quoting.markSaved(saved);
      this.ref.close(saved);
    });
  }

  cancel(): void { this.ref.close(); }

  /** Moves focus (and scroll) to the first field that stops the quote from being saved. */
  private focusFirstProblem(): void {
    const ids = [
      ['sq-doc', !this.docValid()], ['sq-name', this.form.controls.name.invalid],
      ['sq-phone', this.form.controls.phone.invalid], ['sq-method', this.form.controls.paymentMethod.invalid],
      ['sq-advance', this.form.controls.advance.invalid || this.advanceTooHigh()],
      ['sq-terms', this.form.controls.termsAccepted.invalid],
    ] as const;
    const id = ids.find(([, bad]) => bad)?.[0];
    this.host.nativeElement.querySelector<HTMLElement>(`#${id}`)?.focus();
  }
}

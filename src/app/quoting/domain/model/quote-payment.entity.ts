import {PaymentMethod} from './payment-method';

/** Who did something and when. */
export interface PaymentActor {
  at: string;
  by: {id: number; fullName: string};
}

/**
 * A payment (abono) the customer made after the advance. Payments are never
 * deleted: the CEO annuls a wrong one, with a reason, and it stops counting.
 */
export interface QuotePayment extends PaymentActor {
  id: number;
  amount: number;
  method: PaymentMethod;
  /** Operation number, voucher… */
  note?: string;
  cancelled?: PaymentActor & {reason: string};
}

/** Where a quote is with its money. */
export type PaymentState = 'UNPAID' | 'PARTIAL' | 'PAID';

/** What the customer paid so far, what is left and how much of the total it covers. */
export interface PaymentCoverage {
  /** Advance plus every payment that was not annulled. */
  paid: number;
  balance: number;
  /** 0–100, whole number. */
  percent: number;
  state: PaymentState;
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Payments that count (not annulled). */
export function activePayments(payments: readonly QuotePayment[]): QuotePayment[] {
  return payments.filter(p => !p.cancelled);
}

/** Coverage of a quote: advance and active payments against the total. */
export function paymentCoverage(quote: {total: number; advance: number; payments: readonly QuotePayment[]}): PaymentCoverage {
  const paid = round2(quote.advance + activePayments(quote.payments).reduce((sum, p) => sum + p.amount, 0));
  const balance = Math.max(0, round2(quote.total - paid));
  const percent = quote.total > 0 ? Math.min(100, Math.floor(paid / quote.total * 100)) : 100;
  const state: PaymentState = balance === 0 ? 'PAID' : paid > 0 ? 'PARTIAL' : 'UNPAID';
  return {paid, balance, percent: state === 'PAID' ? 100 : percent, state};
}

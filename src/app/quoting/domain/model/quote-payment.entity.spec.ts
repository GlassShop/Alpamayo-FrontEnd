import {paymentCoverage, QuotePayment} from './quote-payment.entity';

const by = {id: 2, fullName: 'Ana'};
const payment = (id: number, amount: number, cancelled = false): QuotePayment => ({
  id, amount, method: 'YAPE', at: '2026-12-04T10:00:00Z', by,
  ...(cancelled ? {cancelled: {at: '2026-12-05T10:00:00Z', by, reason: 'Monto equivocado'}} : {}),
});

describe('paymentCoverage', () => {
  it('adds the advance and the payments against the total', () => {
    expect(paymentCoverage({total: 15400, advance: 5000, payments: [payment(1, 2700)]}))
      .toEqual({paid: 7700, balance: 7700, percent: 50, state: 'PARTIAL'});
  });

  it('does not count an annulled payment', () => {
    expect(paymentCoverage({total: 1000, advance: 0, payments: [payment(1, 400, true)]}))
      .toEqual({paid: 0, balance: 1000, percent: 0, state: 'UNPAID'});
  });

  it('is paid at 100 % when nothing is left, without rounding up before that', () => {
    expect(paymentCoverage({total: 300, advance: 100, payments: [payment(1, 200)]}).state).toBe('PAID');
    expect(paymentCoverage({total: 300, advance: 299.99, payments: []}).percent).toBe(99);
  });
});

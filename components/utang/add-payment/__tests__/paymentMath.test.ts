import { capPayment, paymentReceipt } from '../paymentMath';

describe('capPayment', () => {
  it('records the full amount when it is under the balance', () => {
    expect(capPayment(200, 320)).toEqual({ recorded: 200, change: 0 });
  });

  it('caps at the balance and returns the change', () => {
    expect(capPayment(500, 320)).toEqual({ recorded: 320, change: 180 });
  });

  it('caps a Quick Settle amount at that one credit', () => {
    expect(capPayment(100, 45.5)).toEqual({ recorded: 45.5, change: 54.5 });
  });

  it('records nothing when nothing is owed', () => {
    expect(capPayment(50, 0)).toEqual({ recorded: 0, change: 50 });
  });
});

describe('paymentReceipt', () => {
  it('leaves a balance on a partial payment', () => {
    expect(paymentReceipt(200, 320, 320)).toEqual({
      recorded: 200,
      change: 0,
      remaining: 120,
      cleared: false,
    });
  });

  it('clears the balance on an exact payoff', () => {
    expect(paymentReceipt(320, 320, 320)).toMatchObject({
      remaining: 0,
      cleared: true,
    });
  });

  it('clears and returns change on an overpayment', () => {
    expect(paymentReceipt(500, 320, 320)).toEqual({
      recorded: 320,
      change: 180,
      remaining: 0,
      cleared: true,
    });
  });

  it('is not cleared when Quick Settle pays one item and others stay open', () => {
    expect(paymentReceipt(45, 45, 300)).toEqual({
      recorded: 45,
      change: 0,
      remaining: 255,
      cleared: false,
    });
  });

  it('rounds the remaining balance to centavos', () => {
    expect(paymentReceipt(45.5, 45.5, 100.3).remaining).toBe(54.8);
  });
});

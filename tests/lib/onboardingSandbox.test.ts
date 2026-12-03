import {
  PRACTICE_FIRST_PAYMENT,
  PRACTICE_SEED_PRODUCTS,
  PRACTICE_UTANG_ORDER,
} from '@/constants/onboarding';
import {
  applySandboxOp,
  balanceOf,
  cartTotal,
  createSandbox,
  practiceProducts,
  practiceProgress,
  productsToKeep,
  seedProductId,
  validatePayment,
  validateProduct,
  type Sandbox,
  type SandboxOp,
} from '@/lib/onboardingSandbox';

// Practice data must never reach SQLite: loading any of these fails the suite.
jest.mock('@/database', () => {
  throw new Error('onboarding sandbox imported @/database');
});
jest.mock('@/database/products', () => {
  throw new Error('onboarding sandbox imported @/database/products');
});
jest.mock('@/database/sales', () => {
  throw new Error('onboarding sandbox imported @/database/sales');
});
jest.mock('@/database/credits', () => {
  throw new Error('onboarding sandbox imported @/database/credits');
});
jest.mock('@/database/inventory', () => {
  throw new Error('onboarding sandbox imported @/database/inventory');
});

const AT = '2026-12-01T09:00:00.000Z';
const NAMES = { softdrinks: 'Softdrinks', bigas: 'Bigas' };
const SOFTDRINKS = seedProductId('softdrinks');
const BIGAS = seedProductId('bigas');

const run = (sandbox: Sandbox, ...ops: SandboxOp[]) =>
  ops.reduce(applySandboxOp, sandbox);

const withKape = () =>
  run(createSandbox(NAMES), {
    type: 'addProduct',
    name: '  Kape ',
    price: 10,
    stock: 25,
  });

/** Sandbox where Aling Rosa owes for the practice utang order. */
function withRosaUtang(): { sandbox: Sandbox; rosa: number } {
  let sandbox = run(withKape(), {
    type: 'addCustomer',
    name: 'Aling Rosa',
    phone: '',
  });
  const rosa = sandbox.customers[0]!.id;
  for (const [key, qty] of Object.entries(PRACTICE_UTANG_ORDER)) {
    for (let i = 0; i < qty; i++) {
      sandbox = run(sandbox, {
        type: 'addToCart',
        productId: seedProductId(key as keyof typeof PRACTICE_UTANG_ORDER),
      });
    }
  }
  sandbox = run(sandbox, {
    type: 'recordSale',
    payment: 'credit',
    customerId: rosa,
    at: AT,
  });
  return { sandbox, rosa };
}

describe('onboardingSandbox', () => {
  it('has the database guard armed', () => {
    expect(() => require('@/database/credits')).toThrow(/imported/);
  });

  it('seeds the store items with stable ids and translated names', () => {
    const sandbox = createSandbox(NAMES);
    expect(sandbox.products.map((p) => [p.id, p.name, p.seeded])).toEqual([
      [SOFTDRINKS, 'Softdrinks', true],
      [BIGAS, 'Bigas', true],
    ]);
    expect(practiceProducts(sandbox)).toEqual([]);
  });

  it('prices the practice utang order at 85 pesos', () => {
    const total = PRACTICE_SEED_PRODUCTS.reduce(
      (sum, seed) => sum + seed.price * PRACTICE_UTANG_ORDER[seed.key],
      0,
    );
    expect(total).toBe(85);
  });

  it('validates product fields in form order', () => {
    expect(validateProduct({ name: ' ', price: 10, stock: 25 })).toBe('name');
    expect(validateProduct({ name: 'Kape', price: 0, stock: 25 })).toBe(
      'price',
    );
    expect(validateProduct({ name: 'Kape', price: 9.5, stock: 25 })).toBe(
      'price',
    );
    expect(validateProduct({ name: 'Kape', price: 10, stock: 1 })).toBe(
      'stock',
    );
    expect(validateProduct({ name: 'Kape', price: 10, stock: 25 })).toBeNull();
  });

  it('rejects an invalid product by returning the same sandbox', () => {
    const sandbox = createSandbox(NAMES);
    expect(
      applySandboxOp(sandbox, {
        type: 'addProduct',
        name: '',
        price: 10,
        stock: 25,
      }),
    ).toBe(sandbox);
  });

  it('adds an owner product, trimmed and not seeded', () => {
    const [kape] = practiceProducts(withKape());
    expect(kape).toMatchObject({ name: 'Kape', price: 10, stock: 25 });
  });

  it('caps the cart at the stock on hand', () => {
    let sandbox = run(createSandbox(NAMES), {
      type: 'addProduct',
      name: 'Kape',
      price: 10,
      stock: 2,
    });
    const kape = practiceProducts(sandbox)[0]!.id;
    sandbox = run(sandbox, { type: 'addToCart', productId: kape });
    sandbox = run(sandbox, { type: 'addToCart', productId: kape });
    expect(applySandboxOp(sandbox, { type: 'addToCart', productId: kape })).toBe(
      sandbox,
    );
  });

  it('a cash sale reduces stock, empties the cart and leaves the ledger alone', () => {
    let sandbox = withKape();
    const kape = practiceProducts(sandbox)[0]!.id;
    sandbox = run(
      sandbox,
      { type: 'addToCart', productId: kape },
      { type: 'addToCart', productId: kape },
      { type: 'addToCart', productId: SOFTDRINKS },
    );
    expect(cartTotal(sandbox)).toBe(40);

    sandbox = run(sandbox, { type: 'recordSale', payment: 'cash', at: AT });
    expect(sandbox.products.find((p) => p.id === kape)!.stock).toBe(23);
    expect(sandbox.products.find((p) => p.id === SOFTDRINKS)!.stock).toBe(23);
    expect(sandbox.cart).toEqual([]);
    expect(sandbox.sales[0]).toMatchObject({ total: 40, payment: 'cash' });
    expect(sandbox.sales[0]!.lines).toHaveLength(2);
    expect(sandbox.ledger).toEqual([]);
  });

  it('rejects an empty sale and a credit sale for an unknown customer', () => {
    const empty = createSandbox(NAMES);
    expect(
      applySandboxOp(empty, { type: 'recordSale', payment: 'cash', at: AT }),
    ).toBe(empty);

    const carted = run(empty, { type: 'addToCart', productId: SOFTDRINKS });
    expect(
      applySandboxOp(carted, {
        type: 'recordSale',
        payment: 'credit',
        customerId: 999,
        at: AT,
      }),
    ).toBe(carted);
  });

  it('a credit sale writes one utang entry for the customer', () => {
    const { sandbox, rosa } = withRosaUtang();
    expect(balanceOf(sandbox, rosa)).toBe(85);
    expect(sandbox.ledger).toEqual([
      expect.objectContaining({ kind: 'credit', amount: 85, customerId: rosa }),
    ]);
  });

  it('utang plus a partial and a full payment settles to zero', () => {
    let { sandbox, rosa } = withRosaUtang();
    sandbox = run(sandbox, {
      type: 'recordPayment',
      customerId: rosa,
      amount: PRACTICE_FIRST_PAYMENT,
      at: AT,
    });
    expect(balanceOf(sandbox, rosa)).toBe(65);

    sandbox = run(sandbox, {
      type: 'recordPayment',
      customerId: rosa,
      amount: 65,
      at: AT,
    });
    expect(balanceOf(sandbox, rosa)).toBe(0);
    expect(sandbox.ledger.map((entry) => entry.kind)).toEqual([
      'credit',
      'payment',
      'payment',
    ]);
  });

  it('rejects an overpayment and a non-whole amount', () => {
    const { sandbox, rosa } = withRosaUtang();
    expect(validatePayment(sandbox, rosa, 86)).toBe('overpay');
    expect(validatePayment(sandbox, rosa, 0)).toBe('amount');
    expect(validatePayment(sandbox, rosa, 2.5)).toBe('amount');
    expect(
      applySandboxOp(sandbox, {
        type: 'recordPayment',
        customerId: rosa,
        amount: 86,
        at: AT,
      }),
    ).toBe(sandbox);
  });

  it('keeps the ledger append-only: earlier entries are never replaced', () => {
    const { sandbox, rosa } = withRosaUtang();
    const before = sandbox.ledger;
    const after = run(sandbox, {
      type: 'recordPayment',
      customerId: rosa,
      amount: 20,
      at: AT,
    });
    expect(after.ledger).not.toBe(before);
    expect(after.ledger).toHaveLength(before.length + 1);
    before.forEach((entry, i) => expect(after.ledger[i]).toBe(entry));
  });

  it('restock adds whole quantities only and logs the restock', () => {
    const sandbox = withKape();
    const kape = practiceProducts(sandbox)[0]!.id;
    for (const qty of [0, -3, 1.5]) {
      expect(
        applySandboxOp(sandbox, { type: 'restock', productId: kape, qty, at: AT }),
      ).toBe(sandbox);
    }
    const restocked = run(sandbox, {
      type: 'restock',
      productId: kape,
      qty: 10,
      at: AT,
    });
    expect(restocked.products.find((p) => p.id === kape)!.stock).toBe(35);
    expect(restocked.restocks).toEqual([
      expect.objectContaining({ productId: kape, qty: 10 }),
    ]);
  });

  it('reports which core actions the owner has done', () => {
    expect(practiceProgress(createSandbox(NAMES))).toEqual({
      product: false,
      sale: false,
      utang: false,
      payment: false,
    });
    const { sandbox, rosa } = withRosaUtang();
    const paid = run(sandbox, {
      type: 'recordPayment',
      customerId: rosa,
      amount: 20,
      at: AT,
    });
    // The credit sale is not the practice cash sale.
    expect(practiceProgress(paid)).toEqual({
      product: true,
      sale: false,
      utang: true,
      payment: true,
    });
  });
});

describe('onboarding finish cleanup', () => {
  // The owner's Kape: 25 entered, 2 sold, 10 restocked, so 33 on hand.
  const practiced = (): Sandbox => {
    let sandbox = run(createSandbox(NAMES), {
      type: 'addProduct',
      name: 'Kape',
      price: 10,
      stock: 25,
    });
    const kape = practiceProducts(sandbox)[0]!.id;
    sandbox = run(sandbox, { type: 'addToCart', productId: kape });
    sandbox = run(sandbox, { type: 'addToCart', productId: kape });
    sandbox = run(sandbox, { type: 'recordSale', payment: 'cash', at: AT });
    return run(sandbox, { type: 'restock', productId: kape, qty: 10, at: AT });
  };

  it('"start clean" keeps nothing, however much was practiced', () => {
    expect(productsToKeep(practiced(), false)).toEqual([]);
  });

  it('"keep products" copies the owner products only, never seeds, sales or utang', () => {
    // Seeded store items alone leave nothing to copy.
    expect(productsToKeep(createSandbox(NAMES), true)).toEqual([]);
    // Utang and sales ride along in the sandbox but never in the copy.
    expect(productsToKeep(withRosaUtang().sandbox, true)).toHaveLength(1);
    expect(productsToKeep(practiced(), true)).toEqual([
      { name: 'Kape', price: 10, stock: 25 },
    ]);
  });
});

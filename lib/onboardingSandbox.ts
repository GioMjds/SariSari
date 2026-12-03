import {
  MIN_PRACTICE_STOCK,
  PRACTICE_SEED_PRODUCTS,
  type PracticeSeedKey,
} from '@/constants/onboarding';
import type { Pesos } from '@/lib/money';

/**
 * onboardingSandbox - in-memory practice store for the first-run
 * onboarding. Pure functions only: every op returns a new sandbox, or
 * the same object when rejected. Nothing here touches SQLite, so
 * practice data can never reach the real append-only utang ledger.
 */

export type SandboxProduct = {
  id: number;
  name: string;
  price: Pesos;
  stock: number;
  /** True for the store items the sandbox starts with; never kept at the end. */
  seeded: boolean;
};

export type SandboxCustomer = { id: number; name: string; phone: string };

export type CartLine = { productId: number; qty: number };

/** A sold line with the name and price it had at sale time. */
export type SaleLine = CartLine & { name: string; price: Pesos };

export type SandboxSale = {
  id: number;
  lines: SaleLine[];
  total: Pesos;
  payment: 'cash' | 'credit';
  customerId: number | null;
  at: string;
};

export type LedgerEntry = {
  id: number;
  customerId: number;
  kind: 'credit' | 'payment';
  amount: Pesos;
  saleId: number | null;
  at: string;
};

export type Restock = { id: number; productId: number; qty: number; at: string };

export type Sandbox = {
  nextId: number;
  products: SandboxProduct[];
  customers: SandboxCustomer[];
  cart: CartLine[];
  sales: SandboxSale[];
  /** Append-only, like the real utang ledger. */
  ledger: LedgerEntry[];
  restocks: Restock[];
};

export type SandboxOp =
  | { type: 'addProduct'; name: string; price: number; stock: number }
  | { type: 'addToCart'; productId: number }
  | { type: 'removeFromCart'; productId: number }
  | { type: 'clearCart' }
  | ({ type: 'recordSale'; at: string } & (
      | { payment: 'cash' }
      | { payment: 'credit'; customerId: number }
    ))
  | { type: 'addCustomer'; name: string; phone: string }
  | { type: 'recordPayment'; customerId: number; amount: number; at: string }
  | { type: 'restock'; productId: number; qty: number; at: string };

export type ProductField = 'name' | 'price' | 'stock';
export type PaymentError = 'amount' | 'overpay';

const pesos = (n: number): Pesos => n as Pesos;
const isPositiveWhole = (n: number) => Number.isInteger(n) && n > 0;

/** Sandbox id of a seeded store item. */
export const seedProductId = (key: PracticeSeedKey): number =>
  PRACTICE_SEED_PRODUCTS.findIndex((seed) => seed.key === key) + 1;

/** Seed names come in translated, so the reducer stays free of i18n. */
export function createSandbox(names: Record<PracticeSeedKey, string>): Sandbox {
  const products = PRACTICE_SEED_PRODUCTS.map((seed, i) => ({
    id: i + 1,
    name: names[seed.key],
    price: pesos(seed.price),
    stock: seed.stock,
    seeded: true,
  }));
  return {
    nextId: products.length + 1,
    products,
    customers: [],
    cart: [],
    sales: [],
    ledger: [],
    restocks: [],
  };
}

export function validateProduct(input: {
  name: string;
  price: number;
  stock: number;
}): ProductField | null {
  if (input.name.trim().length === 0) return 'name';
  if (!isPositiveWhole(input.price)) return 'price';
  if (!Number.isInteger(input.stock) || input.stock < MIN_PRACTICE_STOCK)
    return 'stock';
  return null;
}

export function balanceOf(sandbox: Sandbox, customerId: number): Pesos {
  return pesos(
    sandbox.ledger.reduce((sum, entry) => {
      if (entry.customerId !== customerId) return sum;
      return entry.kind === 'credit' ? sum + entry.amount : sum - entry.amount;
    }, 0),
  );
}

export function validatePayment(
  sandbox: Sandbox,
  customerId: number,
  amount: number,
): PaymentError | null {
  if (!isPositiveWhole(amount)) return 'amount';
  if (amount > balanceOf(sandbox, customerId)) return 'overpay';
  return null;
}

export const validateRestockQty = (qty: number): boolean =>
  isPositiveWhole(qty);

export function cartQty(cart: readonly CartLine[], productId: number): number {
  return cart.find((line) => line.productId === productId)?.qty ?? 0;
}

export function cartTotal(sandbox: Sandbox): Pesos {
  return pesos(
    sandbox.cart.reduce((sum, line) => {
      const product = sandbox.products.find((p) => p.id === line.productId);
      return sum + (product ? product.price * line.qty : 0);
    }, 0),
  );
}

/** Products the owner added, the only ones "keep products" may copy. */
export const practiceProducts = (sandbox: Sandbox): SandboxProduct[] =>
  sandbox.products.filter((p) => !p.seeded);

/** The stock the owner typed when adding the product, before practice sales and restocks moved it. */
export function enteredStock(sandbox: Sandbox, product: SandboxProduct): number {
  const sold = sandbox.sales.reduce(
    (sum, sale) =>
      sum +
      sale.lines.reduce(
        (n, line) => n + (line.productId === product.id ? line.qty : 0),
        0,
      ),
    0,
  );
  const restocked = sandbox.restocks.reduce(
    (sum, r) => sum + (r.productId === product.id ? r.qty : 0),
    0,
  );
  return product.stock + sold - restocked;
}

export type KeptProduct = { name: string; price: Pesos; stock: number };

/**
 * What the finish step may write to the real store: the owner's own products
 * when they chose to keep them, nothing otherwise. Sales, utang and the seeded
 * store items are never included.
 */
export const productsToKeep = (sandbox: Sandbox, keep: boolean): KeptProduct[] =>
  keep
    ? practiceProducts(sandbox).map((p) => ({
        name: p.name,
        price: p.price,
        stock: enteredStock(sandbox, p),
      }))
    : [];

/** Which core actions the owner has done once; drives the finish checklist. */
export function practiceProgress(sandbox: Sandbox) {
  return {
    product: practiceProducts(sandbox).length > 0,
    sale: sandbox.sales.some((sale) => sale.payment === 'cash'),
    utang: sandbox.ledger.some((entry) => entry.kind === 'credit'),
    payment: sandbox.ledger.some((entry) => entry.kind === 'payment'),
  };
}

/** Shape check for sandbox data restored from storage. */
export function isSandbox(value: unknown): value is Sandbox {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<keyof Sandbox, unknown>;
  return (
    typeof v.nextId === 'number' &&
    [v.products, v.customers, v.cart, v.sales, v.ledger, v.restocks].every(
      Array.isArray,
    )
  );
}

export function applySandboxOp(sandbox: Sandbox, op: SandboxOp): Sandbox {
  switch (op.type) {
    case 'addProduct': {
      if (validateProduct(op) !== null) return sandbox;
      const product: SandboxProduct = {
        id: sandbox.nextId,
        name: op.name.trim(),
        price: pesos(op.price),
        stock: op.stock,
        seeded: false,
      };
      return {
        ...sandbox,
        nextId: sandbox.nextId + 1,
        products: [...sandbox.products, product],
      };
    }
    case 'addToCart': {
      const product = sandbox.products.find((p) => p.id === op.productId);
      const inCart = cartQty(sandbox.cart, op.productId);
      if (!product || inCart >= product.stock) return sandbox;
      const cart =
        inCart === 0
          ? [...sandbox.cart, { productId: op.productId, qty: 1 }]
          : sandbox.cart.map((line) =>
              line.productId === op.productId
                ? { ...line, qty: line.qty + 1 }
                : line,
            );
      return { ...sandbox, cart };
    }
    case 'removeFromCart': {
      if (cartQty(sandbox.cart, op.productId) === 0) return sandbox;
      const cart = sandbox.cart.flatMap((line) => {
        if (line.productId !== op.productId) return [line];
        return line.qty > 1 ? [{ ...line, qty: line.qty - 1 }] : [];
      });
      return { ...sandbox, cart };
    }
    case 'clearCart':
      return sandbox.cart.length === 0 ? sandbox : { ...sandbox, cart: [] };
    case 'recordSale': {
      if (sandbox.cart.length === 0) return sandbox;
      const customerId = op.payment === 'credit' ? op.customerId : null;
      if (
        customerId !== null &&
        !sandbox.customers.some((c) => c.id === customerId)
      ) {
        return sandbox;
      }
      const lines = sandbox.cart.flatMap((line): SaleLine[] => {
        const product = sandbox.products.find((p) => p.id === line.productId);
        return product
          ? [{ ...line, name: product.name, price: product.price }]
          : [];
      });
      const saleId = sandbox.nextId;
      const total = cartTotal(sandbox);
      const products = sandbox.products.map((p) => {
        const qty = cartQty(sandbox.cart, p.id);
        return qty > 0 ? { ...p, stock: p.stock - qty } : p;
      });
      const sale: SandboxSale = {
        id: saleId,
        lines,
        total,
        payment: op.payment,
        customerId,
        at: op.at,
      };
      const ledger =
        customerId === null
          ? sandbox.ledger
          : [
              ...sandbox.ledger,
              {
                id: saleId + 1,
                customerId,
                kind: 'credit' as const,
                amount: total,
                saleId,
                at: op.at,
              },
            ];
      return {
        ...sandbox,
        nextId: saleId + (customerId === null ? 1 : 2),
        products,
        cart: [],
        sales: [...sandbox.sales, sale],
        ledger,
      };
    }
    case 'addCustomer': {
      if (op.name.trim().length === 0) return sandbox;
      const customer: SandboxCustomer = {
        id: sandbox.nextId,
        name: op.name.trim(),
        phone: op.phone.trim(),
      };
      return {
        ...sandbox,
        nextId: sandbox.nextId + 1,
        customers: [...sandbox.customers, customer],
      };
    }
    case 'recordPayment': {
      if (validatePayment(sandbox, op.customerId, op.amount) !== null)
        return sandbox;
      const entry: LedgerEntry = {
        id: sandbox.nextId,
        customerId: op.customerId,
        kind: 'payment',
        amount: pesos(op.amount),
        saleId: null,
        at: op.at,
      };
      return {
        ...sandbox,
        nextId: sandbox.nextId + 1,
        ledger: [...sandbox.ledger, entry],
      };
    }
    case 'restock': {
      const product = sandbox.products.find((p) => p.id === op.productId);
      if (!product || !validateRestockQty(op.qty)) return sandbox;
      return {
        ...sandbox,
        nextId: sandbox.nextId + 1,
        products: sandbox.products.map((p) =>
          p.id === op.productId ? { ...p, stock: p.stock + op.qty } : p,
        ),
        restocks: [
          ...sandbox.restocks,
          { id: sandbox.nextId, productId: op.productId, qty: op.qty, at: op.at },
        ],
      };
    }
  }
}

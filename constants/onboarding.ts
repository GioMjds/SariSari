/**
 * Practice-store data for the first-run onboarding. Prices are whole
 * pesos. Seeded products get sandbox ids 1..n in this order.
 */
export const PRACTICE_SEED_PRODUCTS = [
  { key: 'softdrinks', price: 20, stock: 24 },
  { key: 'bigas', price: 65, stock: 10 },
] as const;

export type PracticeSeedKey = (typeof PRACTICE_SEED_PRODUCTS)[number]['key'];

/** The sale screen sells two of the owner's product, so stock starts at two or more. */
export const MIN_PRACTICE_STOCK = 2;

/** Aling Rosa's utang order: one of each seed, ₱85 in total. */
export const PRACTICE_UTANG_ORDER: Record<PracticeSeedKey, number> = {
  softdrinks: 1,
  bigas: 1,
};

/** Aling Rosa's first, partial payment; the second one settles the rest. */
export const PRACTICE_FIRST_PAYMENT = 20;

/** Units bought at the market in the restock story; pre-fills the quantity. */
export const PRACTICE_RESTOCK_QTY = 10;

/** Ready-made products on Screen 2; names come from the onboarding locale by key. */
export const PRACTICE_SAMPLE_PRODUCTS = [
  { key: 'kape', price: 10, stock: 25 },
  { key: 'pandesal', price: 5, stock: 30 },
  { key: 'sitsirya', price: 15, stock: 20 },
  { key: 'sabon', price: 12, stock: 15 },
] as const;

export type PracticeSampleKey = (typeof PRACTICE_SAMPLE_PRODUCTS)[number]['key'];

/** Mang Ben buys two of the owner's product and one softdrinks. */
export const PRACTICE_SALE_QTY = 2;

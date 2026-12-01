import type { SariState } from '@/components/mascot';
import type { Pesos } from '@/lib/money';

/**
 * Sample data for the onboarding "day at your store" walkthrough.
 * Nothing here is ever written to SQLite. Display names are i18n keys
 * in the `onboarding` namespace.
 */

export type DayProductId = 'kopiko' | 'pandesal' | 'luckyMe' | 'cokeMismo';
export type DaySukiId = 'nena';
export type BeatId = 'utang' | 'close' | 'restock';
export type SaleBeat = Extract<BeatId, 'utang'>;

export const isSaleBeat = (beat: BeatId): beat is SaleBeat => beat === 'utang';

/** Pain-first order: utang at 10 AM, kita at 9 PM, restock next morning. */
export const BEAT_ORDER: readonly BeatId[] = ['utang', 'close', 'restock'];

export const PRODUCT_ORDER: readonly DayProductId[] = [
  'kopiko',
  'pandesal',
  'luckyMe',
  'cokeMismo',
];

export type SeedProduct = { price: Pesos; stock: number; nameKey: string };

export const SEED_PRODUCTS: Readonly<Record<DayProductId, SeedProduct>> = {
  kopiko: { price: 15 as Pesos, stock: 3, nameKey: 'dayProductKopiko' },
  pandesal: { price: 8 as Pesos, stock: 30, nameKey: 'dayProductPandesal' },
  luckyMe: { price: 20 as Pesos, stock: 12, nameKey: 'dayProductLuckyMe' },
  cokeMismo: { price: 24 as Pesos, stock: 10, nameKey: 'dayProductCokeMismo' },
};

export const SUKI_NAME_KEY: Readonly<Record<DaySukiId, string>> = {
  nena: 'daySukiNena',
};

/** What the customer in each sale beat asks for. */
export const SCRIPTED_ORDERS: Readonly<
  Record<SaleBeat, Readonly<Partial<Record<DayProductId, number>>>>
> = {
  utang: { luckyMe: 2, cokeMismo: 1 },
};

/** Cash sales already rung up earlier today, so the close beat has kita. */
export const SEED_SALES = { total: 285 as Pesos, items: 19 };

export const SCRIPTED_RESTOCK: { id: DayProductId; qty: number } = {
  id: 'kopiko',
  qty: 24,
};

export const SCRIPTED_PAYMENT: { suki: DaySukiId; amount: Pesos } = {
  suki: 'nena',
  amount: 40 as Pesos,
};

/** Stock at or below this count is flagged Low. */
export const LOW_STOCK_AT = 3;

export type BeatCopy = {
  clockKey: string;
  /** The owner's own problem, shown before the scene. */
  painKey: string;
  sceneKey: string;
  /** Shown when the cart has items the customer did not ask for. */
  nudgeKey: string | null;
  outcomeKey: string;
  pose: SariState;
  donePose: SariState;
};

export const BEAT_COPY: Readonly<Record<BeatId, BeatCopy>> = {
  utang: {
    clockKey: 'clockUtang',
    painKey: 'beatUtangPain',
    sceneKey: 'beatUtangScene',
    nudgeKey: 'beatUtangNudge',
    outcomeKey: 'beatUtangOutcome',
    pose: 'utang',
    donePose: 'utang',
  },
  restock: {
    clockKey: 'clockRestock',
    painKey: 'beatRestockPain',
    sceneKey: 'beatRestockScene',
    nudgeKey: null,
    outcomeKey: 'beatRestockOutcome',
    pose: 'low-stock',
    donePose: 'inventory',
  },
  close: {
    clockKey: 'clockClose',
    painKey: 'beatClosePain',
    sceneKey: 'beatCloseScene',
    nudgeKey: null,
    outcomeKey: 'beatCloseOutcome',
    pose: 'reports',
    donePose: 'balance-cleared',
  },
};

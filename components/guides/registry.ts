import type { GuideDefinition, ResolvedStep } from './types';

/**
 * Single source of truth for every screen guide.
 * Adding a guide for a new screen = add one entry here + add its text to locales/<lng>/guides.json
 * (each step `key` and `<guideId>.yourTurn`, with `title` and `body`) + wrap elements in <GuideTarget>
 * + call useScreenGuide(id) in the screen.
 *
 * Rules of thumb:
 *  - Spotlight things the owner taps: buttons, rows, tabs. Not summary cards.
 *  - 1 to 3 steps per screen, then the generated "your turn" step on `firstAction`.
 *  - Use one connection step (several targets) to show where the screen's data flows next.
 *  - Only target elements visible on the screen itself. Sheets and Modals render above the overlay.
 *  - Elements that never show together (a list button and its empty-state twin) may share one id.
 *  - Bump `version` only for a major redesign (it re-shows the guide to everyone).
 */
export const GUIDES = {
  home: {
    version: 1,
    mascot: 'onboarding',
    steps: [
      { key: 'home.today', targets: ['home.today'] },
      { key: 'home.flow', targets: ['tab.sales', 'tab.customers'] },
    ],
    firstAction: 'home.newSale',
  },
  pos: {
    version: 1,
    mascot: 'sales',
    steps: [
      { key: 'pos.search', targets: ['pos.search'] },
      { key: 'pos.fastLane', targets: ['pos.fastLane'] },
      {
        key: 'pos.flow',
        targets: [
          'subtab.receipts',
          'tab.inventory',
          'tab.customers',
          'tab.home',
        ],
      },
    ],
    firstAction: 'pos.add',
  },
  receipts: {
    version: 1,
    mascot: 'sales',
    steps: [
      { key: 'receipts.search', targets: ['receipts.search'] },
      { key: 'receipts.row', targets: ['receipts.row'] },
      { key: 'receipts.flow', targets: ['tab.customers', 'tab.home'] },
    ],
    firstAction: 'subtab.pos',
  },
  'inventory.products': {
    version: 1,
    mascot: 'inventory',
    steps: [
      {
        key: 'inventory.products.search',
        targets: ['inventory.products.search'],
      },
      { key: 'inventory.products.card', targets: ['inventory.products.card'] },
      {
        key: 'inventory.products.flow',
        targets: ['subtab.movements', 'subtab.restock'],
      },
    ],
    firstAction: 'inventory.fab',
  },
  'inventory.categories': {
    version: 1,
    mascot: 'inventory',
    steps: [
      {
        key: 'inventory.categories.card',
        targets: ['inventory.categories.card'],
      },
      { key: 'inventory.categories.flow', targets: ['subtab.products'] },
    ],
    firstAction: 'inventory.categories.add',
  },
  'inventory.suppliers': {
    version: 1,
    mascot: 'inventory',
    steps: [
      {
        key: 'inventory.suppliers.search',
        targets: ['inventory.suppliers.search'],
      },
      {
        key: 'inventory.suppliers.card',
        targets: ['inventory.suppliers.card'],
      },
      { key: 'inventory.suppliers.flow', targets: ['subtab.restock'] },
    ],
    firstAction: 'inventory.fab',
  },
  'inventory.movements': {
    version: 1,
    mascot: 'inventory',
    steps: [
      {
        key: 'inventory.movements.filters',
        targets: ['inventory.movements.filters'],
      },
      {
        key: 'inventory.movements.flow',
        targets: ['tab.sales', 'subtab.restock', 'subtab.stocktake'],
      },
    ],
  },
  'inventory.stocktake': {
    version: 1,
    mascot: 'inventory',
    steps: [
      {
        key: 'inventory.stocktake.history',
        targets: ['inventory.stocktake.history'],
      },
      { key: 'inventory.stocktake.flow', targets: ['subtab.movements'] },
    ],
    firstAction: 'inventory.stocktake.start',
  },
  'inventory.restock': {
    version: 1,
    mascot: 'inventory',
    steps: [
      {
        key: 'inventory.restock.filters',
        targets: ['inventory.restock.filters'],
      },
      {
        key: 'inventory.restock.flow',
        targets: ['subtab.suppliers', 'subtab.movements'],
      },
    ],
    firstAction: 'inventory.restock.receive',
  },
  'customers.all': {
    version: 1,
    mascot: 'customers',
    steps: [
      { key: 'customers.all.card', targets: ['customers.card'] },
      {
        key: 'customers.all.flow',
        targets: ['tab.sales', 'subtab.collection'],
      },
    ],
    firstAction: 'customers.add',
  },
  'customers.collection': {
    version: 1,
    mascot: 'utang',
    steps: [
      {
        key: 'customers.collection.row',
        targets: ['customers.collection.row'],
      },
      { key: 'customers.collection.flow', targets: ['tab.home'] },
    ],
    firstAction: 'customers.recordPayment',
  },
} as const satisfies Record<string, GuideDefinition>;

export type GuideId = keyof typeof GUIDES;

/** The steps a guide runs: its own steps, then the "your turn" step that always ends it. */
export function stepsOf(id: GuideId): ResolvedStep[] {
  const guide: GuideDefinition = GUIDES[id];
  const end: ResolvedStep = {
    key: `${id}.yourTurn`,
    targets: guide.firstAction ? [guide.firstAction] : [],
    end: true,
  };
  return [...guide.steps.map((s) => ({ ...s, end: false })), end];
}

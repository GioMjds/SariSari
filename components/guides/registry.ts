import type { GuideDefinition } from './types';

/**
 * Single source of truth for every screen guide.
 * Adding a guide for a new screen = add one entry here + add its text to locales/<lng>/guides.json
 * under each `targetId` (nested by dots, with `title` and `body`) + wrap elements in <GuideTarget>
 * + call useScreenGuide(id) in the screen.
 *
 * Rules of thumb:
 *  - 1 to 3 steps per screen.
 *  - One short sentence per body. Describe the owner's task, not the UI component.
 *  - Only target elements on the screen itself. Sheets and Modals render above the overlay.
 *  - Bump `version` only for a major redesign (it re-shows the guide to everyone).
 */
export const GUIDES = {
  pos: {
    version: 1,
    mascot: 'sales',
    steps: [
      { targetId: 'pos.search' },
      { targetId: 'pos.fastLane' },
      { targetId: 'pos.products' },
    ],
  },
  receipts: {
    version: 1,
    mascot: 'sales',
    steps: [
      { targetId: 'receipts.search' },
      { targetId: 'receipts.summary' },
      { targetId: 'receipts.row' },
    ],
  },
  'inventory.products': {
    version: 1,
    mascot: 'inventory',
    steps: [
      { targetId: 'inventory.products.search' },
      { targetId: 'inventory.products.header' },
    ],
  },
  'inventory.categories': {
    version: 1,
    mascot: 'inventory',
    steps: [
      { targetId: 'inventory.categories.summary' },
      { targetId: 'inventory.categories.add' },
    ],
  },
  'inventory.suppliers': {
    version: 1,
    mascot: 'inventory',
    steps: [
      { targetId: 'inventory.suppliers.search' },
      { targetId: 'inventory.suppliers.card' },
    ],
  },
  'inventory.movements': {
    version: 1,
    mascot: 'inventory',
    steps: [{ targetId: 'inventory.movements.filters' }],
  },
  'inventory.stocktake': {
    version: 1,
    mascot: 'inventory',
    steps: [
      { targetId: 'inventory.stocktake.card' },
      { targetId: 'inventory.stocktake.history' },
    ],
  },
  'inventory.restock': {
    version: 1,
    mascot: 'inventory',
    steps: [
      { targetId: 'inventory.restock.summary' },
      { targetId: 'inventory.restock.filters' },
    ],
  },
} as const satisfies Record<string, GuideDefinition>;

export type GuideId = keyof typeof GUIDES;

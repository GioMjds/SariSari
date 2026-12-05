import { buildPalengkeRestockPlan, nextVisit } from '@/lib/palengkePlan';
import type { ReorderRecommendation } from '@/types/stock-intelligence.types';

// Wednesday 2 Dec 2026, local noon.
const WED = new Date(2026, 11, 2, 12).getTime();
const TUE = 1 << 2;
const WED_BIT = 1 << 3;
const THU = 1 << 4;
const FRI = 1 << 5;

const rec = (over: Partial<ReorderRecommendation>): ReorderRecommendation => ({
  productId: 1,
  productName: 'Item',
  sku: 'SKU',
  barcode: null,
  currentStock: 10,
  sales28Days: 28,
  suggestedQuantity: 0,
  defaultSuggestedQuantity: 0,
  estimatedSpend: null,
  preferredSupplierId: 'sup',
  preferredSupplierName: 'Agent',
  supplierVisitDays: THU,
  category: null,
  retailUnitName: 'Pc',
  costPrice: 10,
  isOutOfStock: false,
  isLowStock: false,
  isSlowMover: false,
  isWatchItem: false,
  savedPlan: null,
  ...over,
});

describe('nextVisit', () => {
  it('sanity: fixture date is a Wednesday', () => {
    expect(new Date(WED).getDay()).toBe(3);
  });

  it('is null without a visit day', () => {
    expect(nextVisit(null, WED)).toBeNull();
    expect(nextVisit(0, WED)).toBeNull();
  });

  it('counts days to the next visit and the gap to the one after', () => {
    expect(nextVisit(TUE, WED)).toEqual({ inDays: 6, gap: 7 });
    expect(nextVisit(WED_BIT, WED)).toEqual({ inDays: 0, gap: 7 });
    expect(nextVisit(TUE | FRI, WED)).toEqual({ inDays: 2, gap: 4 });
  });
});

describe('buildPalengkeRestockPlan with a visit day', () => {
  it('adds a fast mover that is not low yet and sizes it to the horizon', () => {
    // Visit tomorrow, weekly: horizon 8 days. Sells 3 a day, 6 in stock, so 2 days left.
    const plan = buildPalengkeRestockPlan(
      [rec({ productId: 1, currentStock: 6, sales28Days: 84 })],
      {},
      WED,
    );
    const [item] = plan.items;
    expect(item?.suggestedQuantity).toBe(18); // ceil(3 * 8) - 6
    expect(item?.daysLeft).toBe(2);
    expect(item?.subtotal).toBe(180);
    expect(plan.groups[0]?.nextVisitInDays).toBe(1);
  });

  it('skips an item with enough stock for the horizon', () => {
    const plan = buildPalengkeRestockPlan(
      [rec({ currentStock: 40, sales28Days: 28 })],
      {},
      WED,
    );
    expect(plan.items).toHaveLength(0);
  });

  it('lists the soonest-to-run-out item first', () => {
    const plan = buildPalengkeRestockPlan(
      [
        rec({ productId: 1, productName: 'A', currentStock: 6, sales28Days: 84 }),
        rec({ productId: 2, productName: 'B', currentStock: 3, sales28Days: 84, isLowStock: true }),
      ],
      {},
      WED,
    );
    expect(plan.groups[0]?.items.map((i) => i.productName)).toEqual(['B', 'A']);
  });

  it('keeps a saved adjusted quantity', () => {
    const plan = buildPalengkeRestockPlan(
      [
        rec({
          currentStock: 6,
          sales28Days: 84,
          suggestedQuantity: 5,
          savedPlan: { status: 'adjusted', adjustedQuantity: 5, deferredUntil: null },
        }),
      ],
      {},
      WED,
    );
    expect(plan.items[0]?.suggestedQuantity).toBe(5);
  });

  it('skips a deferred item', () => {
    const plan = buildPalengkeRestockPlan(
      [
        rec({
          currentStock: 6,
          sales28Days: 84,
          savedPlan: {
            status: 'deferred',
            adjustedQuantity: null,
            deferredUntil: new Date(2026, 11, 10).toISOString(),
          },
        }),
      ],
      {},
      WED,
    );
    expect(plan.items).toHaveLength(0);
  });

  it('puts visit groups before other suppliers, nearest visit first', () => {
    const plan = buildPalengkeRestockPlan(
      [
        rec({ productId: 1, preferredSupplierId: 'a', preferredSupplierName: 'Alpha', supplierVisitDays: null, isLowStock: true, currentStock: 2, suggestedQuantity: 4 }),
        rec({ productId: 2, preferredSupplierId: 'b', preferredSupplierName: 'Beta', supplierVisitDays: FRI, currentStock: 2, sales28Days: 84 }),
        rec({ productId: 3, preferredSupplierId: 'c', preferredSupplierName: 'Gamma', supplierVisitDays: THU, currentStock: 2, sales28Days: 84 }),
      ],
      {},
      WED,
    );
    expect(plan.groups.map((g) => g.label)).toEqual(['Gamma', 'Beta', 'Alpha']);
  });
});

describe('buildPalengkeRestockPlan without a visit day', () => {
  it('keeps the low-stock rule, name order and no visit info', () => {
    const plan = buildPalengkeRestockPlan(
      [
        rec({ productId: 1, productName: 'Zed', supplierVisitDays: null, currentStock: 6, sales28Days: 84 }),
        rec({ productId: 2, productName: 'Bee', supplierVisitDays: null, isLowStock: true, currentStock: 2, suggestedQuantity: 4 }),
        rec({ productId: 3, productName: 'Ace', supplierVisitDays: null, isLowStock: true, currentStock: 1, suggestedQuantity: 6 }),
      ],
      {},
      WED,
    );
    expect(plan.groups[0]?.items.map((i) => i.productName)).toEqual(['Ace', 'Bee']);
    expect(plan.groups[0]?.nextVisitInDays).toBeNull();
  });
});

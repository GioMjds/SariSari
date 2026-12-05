import type {
  PalengkeRestockFilter,
  PalengkeRestockGroup,
  PalengkeRestockItem,
  PalengkeRestockPlan,
  ReorderRecommendation,
} from '../types/stock-intelligence.types';

const UNASSIGNED_GROUP_KEY = 'unassigned';
const WEEK_DAYS = 7;

/** Days until the next visit (0 = today) and days from it to the one after; null without a visit day. */
export const nextVisit = (
  visitDays: number | null,
  now: number = Date.now(),
): { inDays: number; gap: number } | null => {
  const mask = (visitDays ?? 0) & 0x7f;
  if (!mask) return null;
  const today = new Date(now).getDay();
  const visits = (offset: number) => ((mask >> ((today + offset) % WEEK_DAYS)) & 1) === 1;
  let inDays = 0;
  while (!visits(inDays)) inDays += 1;
  let gap = 1;
  while (!visits(inDays + gap)) gap += 1;
  return { inDays, gap };
};

/**
 * Pure builder: keeps out-of-stock and low-stock recommendations that are not
 * deferred or dismissed and have a quantity to buy, then groups them by
 * preferred supplier, falling back to category. Items of a supplier with a
 * visit day also qualify when stock will not last until the visit after next,
 * and those groups list the soonest-to-run-out item first.
 */
export const buildPalengkeRestockPlan = (
  recommendations: ReorderRecommendation[],
  filter: PalengkeRestockFilter = {},
  now: number = Date.now(),
): PalengkeRestockPlan => {
  const items: PalengkeRestockItem[] = [];

  const visitBySupplier = new Map<string, number>();

  for (const rec of recommendations) {
    const visit = nextVisit(rec.supplierVisitDays, now);
    const rate = rec.sales28Days / 28;
    const rawDaysLeft = rate > 0 ? rec.currentStock / rate : null;
    // Stock must last until the delivery after the next visit, so the horizon is both gaps.
    const horizon = visit ? visit.inDays + visit.gap : null;
    const dueForVisit =
      horizon !== null && rawDaysLeft !== null && rawDaysLeft < horizon;

    if (!rec.isOutOfStock && !rec.isLowStock && !dueForVisit) continue;

    let suggested = rec.suggestedQuantity;
    if (horizon !== null && rate > 0 && rec.savedPlan?.status !== 'adjusted') {
      suggested = Math.max(
        suggested,
        Math.ceil(rate * horizon) - rec.currentStock,
      );
    }
    if (suggested <= 0) continue;

    const plan = rec.savedPlan;
    if (plan?.status === 'dismissed') continue;
    if (
      plan?.status === 'deferred' &&
      plan.deferredUntil &&
      new Date(plan.deferredUntil).getTime() > now
    ) {
      continue;
    }

    if (filter.supplierId && rec.preferredSupplierId !== filter.supplierId) {
      continue;
    }
    if (filter.category && rec.category !== filter.category) continue;

    if (visit && rec.preferredSupplierId) {
      visitBySupplier.set(rec.preferredSupplierId, visit.inDays);
    }
    items.push({
      productId: rec.productId,
      productName: rec.productName,
      sku: rec.sku,
      currentStock: rec.currentStock,
      suggestedQuantity: suggested,
      retailUnitName: rec.retailUnitName,
      costPrice: rec.costPrice,
      subtotal: rec.costPrice === null ? 0 : suggested * rec.costPrice,
      isOutOfStock: rec.isOutOfStock,
      daysLeft: rawDaysLeft === null ? null : Math.floor(rawDaysLeft),
      supplierId: rec.preferredSupplierId,
      supplierName: rec.preferredSupplierName,
      categoryName: rec.category,
    });
  }

  const groupMap = new Map<string, PalengkeRestockGroup>();
  for (const item of items) {
    const key = item.supplierId
      ? `supplier:${item.supplierId}`
      : item.categoryName
        ? `category:${item.categoryName}`
        : UNASSIGNED_GROUP_KEY;
    const label =
      item.supplierName ?? item.categoryName ?? 'Walang supplier / kategorya';
    let group = groupMap.get(key);
    if (!group) {
      group = {
        key,
        label,
        items: [],
        subtotal: 0,
        nextVisitInDays: item.supplierId
          ? (visitBySupplier.get(item.supplierId) ?? null)
          : null,
      };
      groupMap.set(key, group);
    }
    group.items.push(item);
    group.subtotal += item.subtotal;
  }

  // Soonest-to-run-out first for visit groups; no sales (null) goes last.
  const byUrgency = (a: PalengkeRestockItem, b: PalengkeRestockItem) =>
    (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity) ||
    a.productName.localeCompare(b.productName);

  const groups = [...groupMap.values()]
    .map((g) => ({
      ...g,
      items: [...g.items].sort(
        g.nextVisitInDays === null
          ? (a, b) => a.productName.localeCompare(b.productName)
          : byUrgency,
      ),
    }))
    .sort((a, b) => {
      if (a.key === UNASSIGNED_GROUP_KEY) return 1;
      if (b.key === UNASSIGNED_GROUP_KEY) return -1;
      if (a.nextVisitInDays !== null && b.nextVisitInDays !== null) {
        return (
          a.nextVisitInDays - b.nextVisitInDays ||
          a.label.localeCompare(b.label)
        );
      }
      if (a.nextVisitInDays !== null) return -1;
      if (b.nextVisitInDays !== null) return 1;
      return a.label.localeCompare(b.label);
    });

  let outOfStockCapital = 0;
  let lowStockCapital = 0;
  let outOfStockCount = 0;
  let missingCostCount = 0;
  for (const item of items) {
    if (item.isOutOfStock) {
      outOfStockCapital += item.subtotal;
      outOfStockCount += 1;
    } else {
      lowStockCapital += item.subtotal;
    }
    if (item.costPrice === null) missingCostCount += 1;
  }

  return {
    items,
    groups,
    totalEstimatedCapital: outOfStockCapital + lowStockCapital,
    outOfStockCapital,
    lowStockCapital,
    totalItemsCount: items.length,
    outOfStockCount,
    missingCostCount,
  };
};

import {
  buildSections,
  firstUncountedCategory,
  groupByCategory,
  type CountsMap,
} from '../stocktakeSections';
import type { Product } from '@/types/products.types';
import type { StocktakeCount } from '@/types/stocktake.types';

const product = (id: number, category?: string): Product =>
  ({ id, name: `P${id}`, quantity: 5, category }) as Product;

const count = (productId: number): StocktakeCount => ({
  id: `c${productId}`,
  sessionId: 's1',
  productId,
  expectedQty: 5,
  countedQty: 5,
  costPriceAtCount: null,
  reasonCode: null,
  note: null,
  committedAt: null,
});

const products = [product(1, 'Drinks'), product(2), product(3, 'Drinks'), product(4, 'Snacks')];
const groups = groupByCategory(products, 'Uncategorized');

describe('stocktakeSections', () => {
  it('groups by category in first-seen order and labels missing ones', () => {
    expect([...groups.keys()]).toEqual(['Drinks', 'Uncategorized', 'Snacks']);
    expect(groups.get('Drinks')?.map((p) => p.id)).toEqual([1, 3]);
  });

  it('counts per category and only feeds rows for open categories', () => {
    const counts: CountsMap = { 1: count(1), 4: count(4) };
    const sections = buildSections(groups, counts, new Set(['Snacks']));
    expect(sections.map((s) => [s.title, s.counted, s.total, s.data.length])).toEqual([
      ['Drinks', 1, 2, 0],
      ['Uncategorized', 0, 1, 0],
      ['Snacks', 1, 1, 1],
    ]);
  });

  it('finds the first category with an uncounted product', () => {
    expect(firstUncountedCategory(groups, {})).toBe('Drinks');
    expect(firstUncountedCategory(groups, { 1: count(1), 3: count(3) })).toBe('Uncategorized');
    expect(firstUncountedCategory(groups, { 1: count(1), 2: count(2), 3: count(3), 4: count(4) })).toBeNull();
  });
});

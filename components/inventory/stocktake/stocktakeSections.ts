import type { Product } from '@/types/products.types';
import type { StocktakeCount } from '@/types/stocktake.types';

export type CountsMap = Record<number, StocktakeCount>;

export interface StocktakeSection {
  title: string;
  total: number;
  counted: number;
  data: Product[];
}

/** Groups products by category once; counts change often, categories do not. */
export function groupByCategory(products: Product[], uncategorized: string): Map<string, Product[]> {
  const groups = new Map<string, Product[]>();
  for (const p of products) {
    const cat = p.category || uncategorized;
    const list = groups.get(cat);
    if (list) list.push(p);
    else groups.set(cat, [p]);
  }
  return groups;
}

/** Closed categories feed no rows, so the virtualized list only holds open ones. */
export function buildSections(
  groups: Map<string, Product[]>,
  counts: CountsMap,
  open: Set<string>,
): StocktakeSection[] {
  const sections: StocktakeSection[] = [];
  for (const [title, items] of groups) {
    let counted = 0;
    for (const p of items) if (counts[p.id]) counted += 1;
    sections.push({ title, total: items.length, counted, data: open.has(title) ? items : [] });
  }
  return sections;
}

/** First category that still has an uncounted product, used to pick the starting open section. */
export function firstUncountedCategory(groups: Map<string, Product[]>, counts: CountsMap): string | null {
  for (const [title, items] of groups) {
    if (items.some((p) => !counts[p.id])) return title;
  }
  return null;
}

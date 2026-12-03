export type ActivityKind = 'sale' | 'payment' | 'stock' | 'cash' | 'correction';

export type ActivityFilter = 'all' | ActivityKind;

export interface ActivityItem {
  key: string;
  kind: ActivityKind;
  /** ISO timestamp, normalized across tables. */
  at: string;
  /** Whole pesos; positive is money in, negative is money out, null for stock moves. */
  amount: number | null;
  /** Units moved for stock events, signed. */
  quantity: number | null;
  /** Sale: cash or credit. Stock, cash and correction: the row type. Payment: unused. */
  subtype: string;
  /** Customer, product or note text when the event has one. */
  label: string | null;
  /** Expense category for cash rows, null otherwise. */
  category: string | null;
  /** Id of the record the row opens: sale, customer or product. Null opens a list. */
  targetId: number | null;
}

/** Resume point: rows at or before `at`, minus the keys already shown at exactly `at`. */
export interface ActivityCursor {
  at: string;
  skip: string[];
}

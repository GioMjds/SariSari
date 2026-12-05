export interface Supplier {
  id: string;
  name: string;
  contact: string | null; // phone number
  email: string | null;
  notes: string | null;
  createdAt: number; // Unix epoch in ms
  paymentTermsDays: number | null; // null = pay on delivery
  visitDays: number | null; // weekday bitmask, bit 0 = Sunday; null or 0 = no fixed visit
}

export type NewSupplier = Omit<
  Supplier,
  'id' | 'createdAt' | 'paymentTermsDays' | 'email' | 'visitDays'
> & {
  paymentTermsDays?: number | null;
  email?: string | null;
  visitDays?: number | null;
};

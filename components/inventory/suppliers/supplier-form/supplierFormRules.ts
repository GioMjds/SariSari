import type { Supplier } from '@/types/suppliers.types';

export interface SupplierFormData {
  name: string;
  contact: string;
  email: string;
  notes: string;
  terms: string;
}

export const SUPPLIER_FORM_DEFAULTS: SupplierFormData = {
  name: '',
  contact: '',
  email: '',
  notes: '',
  terms: '',
};

export const toSupplierFormValues = (s: Supplier): SupplierFormData => ({
  name: s.name,
  contact: s.contact ?? '',
  email: s.email ?? '',
  notes: s.notes ?? '',
  terms: s.paymentTermsDays != null ? String(s.paymentTermsDays) : '',
});

export type SupplierNameIssue = 'blank' | 'duplicate' | null;

/** Name must be non-blank and unique (case-insensitive), ignoring the supplier being edited. */
export const supplierNameIssue = (
  name: string,
  suppliers: Pick<Supplier, 'id' | 'name'>[],
  selfId?: string,
): SupplierNameIssue => {
  const trimmed = name.trim().toLowerCase();
  if (!trimmed) return 'blank';
  const taken = suppliers.some(
    (s) => s.id !== selfId && s.name.trim().toLowerCase() === trimmed,
  );
  return taken ? 'duplicate' : null;
};

/** Email is optional; when given it needs one @ and a dotted domain. */
export const isValidEmail = (v: string) => {
  const trimmed = v.trim();
  return !trimmed || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
};

/** True when the two id lists hold different products, order ignored. */
export const idsChanged = (a: number[], b: number[]) =>
  a.length !== b.length || a.some((id) => !b.includes(id));

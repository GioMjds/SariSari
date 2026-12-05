import type { Supplier } from '@/types/suppliers.types';

export interface SupplierFormData {
  name: string;
  contact: string;
  email: string;
  notes: string;
  terms: string;
  /** Weekday bitmask, bit 0 = Sunday; 0 = no fixed visit. */
  visitDays: number;
}

/** Input length caps; longer text breaks list rows and receipts. */
export const SUPPLIER_NAME_MAX = 80;
export const SUPPLIER_NOTES_MAX = 500;

export const SUPPLIER_FORM_DEFAULTS: SupplierFormData = {
  name: '',
  contact: '',
  email: '',
  notes: '',
  terms: '',
  visitDays: 0,
};

export const toSupplierFormValues = (s: Supplier): SupplierFormData => ({
  name: s.name,
  contact: s.contact ?? '',
  email: s.email ?? '',
  notes: s.notes ?? '',
  terms: s.paymentTermsDays != null ? String(s.paymentTermsDays) : '',
  visitDays: s.visitDays ?? 0,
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

const digitsOf = (v: string) => v.replace(/\D/g, '');

/** Phone is optional; when given it may hold only digits, spaces, + - ( ) and 7 to 15 digits. */
export const isValidPhone = (v: string) => {
  const trimmed = v.trim();
  if (!trimmed) return true;
  const count = digitsOf(trimmed).length;
  return /^[\d\s+\-()]+$/.test(trimmed) && count >= 7 && count <= 15;
};

/** Name of another supplier with the same phone digits, or null; used as a warning, not a block. */
export const findPhoneDuplicate = (
  phone: string,
  suppliers: Pick<Supplier, 'id' | 'name' | 'contact'>[],
  selfId?: string,
): string | null => {
  const digits = digitsOf(phone);
  if (!isValidPhone(phone) || digits.length < 7) return null;
  return suppliers.find((s) => s.id !== selfId && digitsOf(s.contact ?? '') === digits)?.name ?? null;
};

/** True when the two id lists hold different products, order ignored. */
export const idsChanged = (a: number[], b: number[]) =>
  a.length !== b.length || a.some((id) => !b.includes(id));

import * as Crypto from 'expo-crypto';
import { Supplier, NewSupplier } from '@/types/suppliers.types';
import { db } from '../configs/sqlite';

export const initSuppliersTable = async () => {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      contact TEXT,
      email TEXT,
      notes TEXT,
      created_at INTEGER NOT NULL,
      payment_terms_days INTEGER,
      visit_days INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_suppliers_name ON suppliers(name);
  `);
};

interface SupplierRow {
  id: string;
  name: string;
  contact: string | null;
  email: string | null;
  notes: string | null;
  created_at: number;
  payment_terms_days: number | null;
  visit_days: number | null;
}

function rowToSupplier(row: SupplierRow): Supplier {
  return {
    id: row.id,
    name: row.name,
    contact: row.contact,
    email: row.email ?? null,
    notes: row.notes,
    createdAt: row.created_at,
    paymentTermsDays: row.payment_terms_days ?? null,
    visitDays: row.visit_days ?? null,
  };
}

export const listSuppliers = async (): Promise<Supplier[]> => {
  const rows = await db.getAllAsync<SupplierRow>(
    'SELECT * FROM suppliers ORDER BY name',
  );
  return rows.map(rowToSupplier);
};

export const getSupplier = async (id: string): Promise<Supplier | null> => {
  const row = await db.getFirstAsync<SupplierRow>(
    'SELECT * FROM suppliers WHERE id = ?',
    [id],
  );
  return row ? rowToSupplier(row) : null;
};

export const createSupplier = async (input: NewSupplier): Promise<Supplier> => {
  const id = Crypto.randomUUID();
  const createdAt = Date.now();
  await db.runAsync(
    'INSERT INTO suppliers (id, name, contact, email, notes, created_at, payment_terms_days, visit_days) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      id,
      input.name,
      input.contact ?? null,
      input.email ?? null,
      input.notes ?? null,
      createdAt,
      input.paymentTermsDays ?? null,
      input.visitDays ?? null,
    ],
  );
  return {
    id,
    createdAt,
    ...input,
    email: input.email ?? null,
    paymentTermsDays: input.paymentTermsDays ?? null,
    visitDays: input.visitDays ?? null,
  };
};

export const updateSupplier = async (
  id: string,
  patch: Partial<NewSupplier>,
): Promise<void> => {
  const current = await db.getFirstAsync<SupplierRow>(
    'SELECT * FROM suppliers WHERE id = ?',
    [id],
  );
  if (!current) {
    throw new Error(`Supplier with ID ${id} not found`);
  }

  const name = patch.name !== undefined ? patch.name : current.name;
  const contact = patch.contact !== undefined ? patch.contact : current.contact;
  const email = patch.email !== undefined ? patch.email : current.email;
  const notes = patch.notes !== undefined ? patch.notes : current.notes;
  const terms =
    patch.paymentTermsDays !== undefined
      ? patch.paymentTermsDays
      : current.payment_terms_days;
  const visitDays =
    patch.visitDays !== undefined ? patch.visitDays : current.visit_days;

  await db.runAsync(
    'UPDATE suppliers SET name = ?, contact = ?, email = ?, notes = ?, payment_terms_days = ?, visit_days = ? WHERE id = ?',
    [
      name,
      contact ?? null,
      email ?? null,
      notes ?? null,
      terms ?? null,
      visitDays ?? null,
      id,
    ],
  );
};

export const deleteSupplier = async (id: string): Promise<void> => {
  await db.runAsync('DELETE FROM suppliers WHERE id = ?', [id]);
};

/** True when money or empties records point at the supplier; their FKs block delete. */
export const supplierHasHistory = async (id: string): Promise<boolean> => {
  const row = await db.getFirstAsync<{ found: number }>(
    `SELECT EXISTS (SELECT 1 FROM delivery_receipts WHERE supplier_id = ?)
         OR EXISTS (SELECT 1 FROM supplier_payables WHERE supplier_id = ?)
         OR EXISTS (SELECT 1 FROM supplier_payments WHERE supplier_id = ?)
         OR EXISTS (SELECT 1 FROM supplier_empties WHERE supplier_id = ?) AS found`,
    [id, id, id, id],
  );
  return !!row?.found;
};

export const updateSupplierWithProducts = async (
  id: string,
  patch: Partial<NewSupplier>,
  productIds: number[] = [],
): Promise<void> => {
  await db.withTransactionAsync(async () => {
    const current = await db.getFirstAsync<SupplierRow>(
      'SELECT * FROM suppliers WHERE id = ?',
      [id],
    );
    if (!current) {
      throw new Error(`Supplier with ID ${id} not found`);
    }

    const name = patch.name !== undefined ? patch.name : current.name;
    const contact =
      patch.contact !== undefined ? patch.contact : current.contact;
    const email = patch.email !== undefined ? patch.email : current.email;
    const notes = patch.notes !== undefined ? patch.notes : current.notes;
    const terms =
      patch.paymentTermsDays !== undefined
        ? patch.paymentTermsDays
        : current.payment_terms_days;
    const visitDays =
      patch.visitDays !== undefined ? patch.visitDays : current.visit_days;

    await db.runAsync(
      'UPDATE suppliers SET name = ?, contact = ?, email = ?, notes = ?, payment_terms_days = ?, visit_days = ? WHERE id = ?',
      [
        name,
        contact ?? null,
        email ?? null,
        notes ?? null,
        terms ?? null,
        visitDays ?? null,
        id,
      ],
    );

    // Detach all products currently linked to this supplier.
    await db.runAsync(
      'UPDATE products SET supplier_id = NULL, updated_at = CURRENT_TIMESTAMP WHERE supplier_id = ?',
      [id],
    );

    // Re-attach selected products in the same transaction.
    if (productIds.length > 0) {
      const placeholders = productIds.map(() => '?').join(',');
      await db.runAsync(
        `UPDATE products SET supplier_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`,
        [id, ...productIds],
      );
    }
  });
};

export const createSupplierWithProducts = async (
  input: NewSupplier,
  productIds: number[] = [],
): Promise<Supplier> => {
  let inserted: Supplier | undefined;
  await db.withTransactionAsync(async () => {
    const id = Crypto.randomUUID();
    const createdAt = Date.now();
    await db.runAsync(
      'INSERT INTO suppliers (id, name, contact, email, notes, created_at, payment_terms_days, visit_days) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        input.name,
        input.contact ?? null,
        input.email ?? null,
        input.notes ?? null,
        createdAt,
        input.paymentTermsDays ?? null,
        input.visitDays ?? null,
      ],
    );
    if (productIds.length > 0) {
      const placeholders = productIds.map(() => '?').join(',');
      await db.runAsync(
        `UPDATE products SET supplier_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`,
        [id, ...productIds],
      );
    }
    inserted = {
      id,
      createdAt,
      ...input,
      email: input.email ?? null,
      paymentTermsDays: input.paymentTermsDays ?? null,
      visitDays: input.visitDays ?? null,
    };
  });
  if (!inserted) {
    throw new Error('createSupplierWithProducts: transaction did not complete');
  }
  return inserted;
};

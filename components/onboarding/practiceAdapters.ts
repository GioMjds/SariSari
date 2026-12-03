import type { NewSaleItem, Product } from '@/types';
import type { SandboxProduct } from '@/lib/onboardingSandbox';

const EPOCH = '1970-01-01T00:00:00.000Z';

/** A sandbox product in the shape the production POS row expects. */
export const toProduct = (p: SandboxProduct): Product => ({
  id: p.id,
  name: p.name,
  sku: `PRACTICE-${p.id}`,
  barcode: null,
  price: p.price,
  quantity: p.stock,
  created_at: EPOCH,
  updated_at: EPOCH,
  is_favorite: false,
});

/** A sandbox cart line in the shape the production POS row expects. */
export const toCartLine = (p: SandboxProduct, qty: number): NewSaleItem => ({
  product_id: p.id,
  product_name: p.name,
  price: p.price,
  quantity: qty,
  stock: p.stock,
  selected_unit: 'retail',
});

import { createBarcodeResolver } from '@/lib/barcodes/resolveBarcode';
import type { Product } from '@/types/products.types';

const product = (over: Partial<Product>) =>
  ({ id: 1, name: 'Coke', barcode: null, wholesale_barcode: null, sku: 'X', ...over }) as Product;

const make = (found: Product[] | Error) =>
  createBarcodeResolver({
    findProducts: async () => {
      if (found instanceof Error) throw found;
      return found;
    },
    lookupCatalogProduct: async () => null,
  });

describe('createBarcodeResolver', () => {
  it('prefers the barcode column over a sku match on another product', async () => {
    const bySku = product({ id: 1, sku: '48000160' });
    const byBarcode = product({ id: 2, barcode: '48000160' });
    const res = await make([bySku, byBarcode]).resolve('48000160', 1000);
    expect(res).toMatchObject({ kind: 'resolved', source: 'barcode' });
    expect((res as { product: Product }).product.id).toBe(2);
  });

  it('reports missing when no store product matches', async () => {
    expect(await make([]).resolve('48000160', 1000)).toMatchObject({
      kind: 'missing',
    });
  });

  it('reports the store as unavailable when the lookup fails', async () => {
    expect(await make(new Error('db')).resolve('48000160', 1000)).toEqual({
      kind: 'store_products_unavailable',
    });
  });
});

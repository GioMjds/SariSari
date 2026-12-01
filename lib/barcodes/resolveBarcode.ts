import { validateBarcode } from './format';
import { applyBarcodeToPosCart, type PosScanInput } from './applyToPosCart';
import type { Product } from '@/types/products.types';
import type { CatalogProduct } from '@/types/catalog.types';
import type { ScanResolution } from './types';

export interface BarcodeResolverConfig {
  /** Store products a scan could match; a rejection reports the store as unavailable. */
  findProducts: (barcode: string) => Promise<readonly Product[]>;
  lookupCatalogProduct: (barcode: string) => Promise<CatalogProduct | null>;
  throttleMs?: number;
}

export function createBarcodeResolver(config: BarcodeResolverConfig) {
  let sequence = 0;
  let lastAcceptedScan: { barcode: string; at: number } | null = null;

  return {
    resolve: async (
      barcode: string,
      nowMs?: number,
    ): Promise<ScanResolution> => {
      const validation = validateBarcode(barcode);
      if (!validation.ok) {
        return { kind: 'invalid', reason: validation.reason };
      }

      let products: readonly Product[];
      try {
        products = await config.findProducts(validation.barcode);
      } catch {
        sequence += 1;
        return { kind: 'store_products_unavailable' };
      }

      const scanInput: PosScanInput = {
        barcode: validation.barcode,
        products,
        lastScan: lastAcceptedScan,
        now: nowMs ?? Date.now(),
      };
      if (config.throttleMs !== undefined) {
        scanInput.throttleMs = config.throttleMs;
      }

      const storeResult = applyBarcodeToPosCart(scanInput);

      if (storeResult.kind === 'duplicate') {
        return { kind: 'duplicate' };
      }

      if (storeResult.kind === 'invalid') {
        return { kind: 'invalid', reason: storeResult.reason };
      }

      lastAcceptedScan = storeResult.lastScan;
      sequence += 1;

      if (storeResult.kind === 'add') {
        return {
          kind: 'resolved',
          product: storeResult.product,
          source: storeResult.source,
          matchedUnit: storeResult.matchedUnit,
        };
      }

      const currentSequence = sequence;
      const barcodeToLookup = validation.barcode;

      let catalog: CatalogProduct | null = null;
      try {
        catalog = await config.lookupCatalogProduct(barcodeToLookup);
      } catch {
        if (sequence !== currentSequence) {
          return { kind: 'superseded' };
        }
        return { kind: 'missing', barcode: barcodeToLookup };
      }

      if (sequence !== currentSequence) {
        return { kind: 'superseded' };
      }

      if (catalog === null) {
        return { kind: 'missing', barcode: barcodeToLookup };
      }

      return {
        kind: 'catalog_match',
        barcode: barcodeToLookup,
        catalogProduct: catalog,
      };
    },
  };
}

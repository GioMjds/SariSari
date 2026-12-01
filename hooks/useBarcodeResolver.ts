import { useMemo } from 'react';
import { getProductsMatchingScan } from '@/database/products';
import { useLookupCatalogProduct } from '@/hooks/useCatalog';
import { DEFAULT_BARCODE_THROTTLE_MS } from '@/lib/barcodes/format';
import { createBarcodeResolver } from '@/lib/barcodes/resolveBarcode';
import type { ScanResolution } from '@/lib/barcodes/types';

export interface UseBarcodeResolverOptions {
  throttleMs?: number;
}

export function useBarcodeResolver(options: UseBarcodeResolverOptions = {}): {
  resolve: (barcode: string, nowMs?: number) => Promise<ScanResolution>;
} {
  const { throttleMs = DEFAULT_BARCODE_THROTTLE_MS } = options ?? {};
  const lookupCatalogProduct = useLookupCatalogProduct();

  const resolver = useMemo(() => {
    return createBarcodeResolver({
      findProducts: getProductsMatchingScan,
      lookupCatalogProduct,
      throttleMs,
    });
  }, [lookupCatalogProduct, throttleMs]);

  return useMemo(
    () => ({
      resolve: (barcode: string, nowMs?: number) =>
        resolver.resolve(barcode, nowMs),
    }),
    [resolver],
  );
}

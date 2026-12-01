import { useCallback, useEffect, useMemo, useState } from 'react';
import { RestockSheet } from '@/components/inventory/modals/';
import { AddCategorySheet } from '@/components/inventory/category/AddCategorySheet';
import { LogTransactionForm } from '@/components/inventory/ledger';
import { BarcodeScannerModal } from '@/components/ui';
import { useAddCategorySheet, useStockSheetSignal } from '@/stores';
import { fetchProductById } from '@/hooks';
import { useQueryClient } from '@tanstack/react-query';
import type { Product } from '@/types/products.types';
import type { InventoryEventType } from '@/types/inventory.types';
import type { Href } from 'expo-router';
import { useRouter } from 'expo-router';

interface Props {
  scannerOpen: boolean;
  onCloseScanner: () => void;
}

/** True from the first time `open` is true onward, so a sheet mounts lazily and then keeps its close animation. */
function useStayMounted(open: boolean) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  return mounted;
}

export function InventoryModalsHost({
  scannerOpen,
  onCloseScanner,
}: Props) {
  const router = useRouter();
  const signal = useStockSheetSignal();
  const queryClient = useQueryClient();
  const addCategoryOpen = useAddCategorySheet((s) => s.open);

  const [restockOpen, setRestockOpen] = useState(false);
  const [restockProduct, setRestockProduct] = useState<number | null>(null);
  const lockedRestock = useMemo(
    () => (restockProduct == null ? null : { id: restockProduct }),
    [restockProduct],
  );

  const [txForm, setTxForm] = useState<{
    visible: boolean;
    product: Product | null;
    type: InventoryEventType;
  }>({
    visible: false,
    product: null,
    type: 'adjustment',
  });

  // Sheets mount on first open so a closed host does not subscribe to the product and category lists.
  const restockMounted = useStayMounted(restockOpen);
  const txMounted = useStayMounted(txForm.visible);
  const addCategoryMounted = useStayMounted(addCategoryOpen);
  const scannerMounted = useStayMounted(scannerOpen);

  const openTxForm = useCallback(
    (id: number | null, type: InventoryEventType) => {
      if (id == null) {
        setTxForm({ visible: true, product: null, type });
        return;
      }
      // A failed read opens the form without a product so the user can still pick one.
      fetchProductById(queryClient, id)
        .catch(() => null)
        .then((product) => setTxForm({ visible: true, product, type }));
    },
    [queryClient],
  );

  useEffect(() => {
    if (signal.adjust.active) {
      openTxForm(signal.adjust.productId, 'adjustment');
      signal.clearAdjust();
    }
  }, [signal.adjust.active, signal.adjust.productId, openTxForm]);

  useEffect(() => {
    if (signal.restock.active) {
      setRestockProduct(signal.restock.productId);
      setRestockOpen(true);
      signal.clearRestock();
    }
  }, [signal.restock.active, signal.restock.productId]);

  useEffect(() => {
    if (signal.damaged.active) {
      openTxForm(signal.damaged.productId, 'damaged');
      signal.clearDamaged();
    }
  }, [signal.damaged.active, signal.damaged.productId, openTxForm]);

  const handleScanResult = (barcode: string) => {
    onCloseScanner();
    if (!barcode) return;
    router.push({
      pathname: '/(edit-forms)/add-product',
      params: { prefillBarcode: barcode },
    } as Href);
  };

  const handleCloseTxForm = useCallback(() => {
    setTxForm((prev) => ({ ...prev, visible: false, product: null }));
  }, []);

  return (
    <>
      {restockMounted && (
        <RestockSheet
          visible={restockOpen}
          initialProductId={lockedRestock}
          onClose={() => {
            setRestockOpen(false);
            setRestockProduct(null);
          }}
        />
      )}
      {txMounted && (
        <LogTransactionForm
          product={txForm.product}
          initialType={txForm.type}
          visible={txForm.visible}
          onClose={handleCloseTxForm}
          onSuccess={handleCloseTxForm}
        />
      )}
      {addCategoryMounted && <AddCategorySheet />}
      {scannerMounted && (
        <BarcodeScannerModal
          mode="single"
          visible={scannerOpen}
          onClose={onCloseScanner}
          onScan={handleScanResult}
        />
      )}
    </>
  );
}

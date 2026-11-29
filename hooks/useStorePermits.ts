import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  archivePermit,
  createPermit,
  listPermits,
  updatePermit,
} from '@/database/storePermits';
import { syncPermitReminders } from '@/lib/notifications';
import { removeReceiptFile, saveStagedReceipt } from '@/lib/receipt-storage';
import type {
  StorePermit,
  StorePermitInput,
} from '@/types/storePermits.types';

export const storePermitKeys = { all: ['store-permits'] as const };

export const useStorePermits = () =>
  useQuery({ queryKey: storePermitKeys.all, queryFn: listPermits });

// A photo file that cannot be deleted is harmless, so failures are ignored.
const dropFile = async (path: string | null | undefined) => {
  if (!path) return;
  try {
    await removeReceiptFile(path);
  } catch {
    // ignore
  }
};

export type SavePermitVars = {
  id?: string | undefined;
  input: Omit<StorePermitInput, 'photoPath'>;
  /** Picked image to copy into receipts/. */
  newPhotoUri?: string | null | undefined;
  /** Photo already saved on the permit. */
  oldPhotoPath?: string | null | undefined;
  removePhoto?: boolean;
};

export function useSavePermit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (v: SavePermitVars) => {
      let photoPath = v.removePhoto ? null : (v.oldPhotoPath ?? null);
      if (v.newPhotoUri) {
        photoPath = await saveStagedReceipt(
          v.newPhotoUri,
          `permit-${Date.now()}.jpg`,
        );
      }
      const input = { ...v.input, photoPath };
      try {
        if (v.id) await updatePermit(v.id, input);
        else await createPermit(input);
      } catch (error) {
        if (v.newPhotoUri) await dropFile(photoPath);
        throw error;
      }
      if (v.oldPhotoPath && v.oldPhotoPath !== photoPath) {
        await dropFile(v.oldPhotoPath);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storePermitKeys.all });
      void syncPermitReminders();
    },
  });
}

export function useArchivePermit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (permit: StorePermit) => {
      await archivePermit(permit.id);
      await dropFile(permit.photoPath);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storePermitKeys.all });
      void syncPermitReminders();
    },
  });
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { db } from '@/configs/sqlite';
import {
  getParkedCarts,
  parkCart,
  swapParkedCart,
  discardParkedCart,
  ParkCartInput,
  ParkedCart,
} from '@/database/parkedCarts';
import { getAllProducts } from '@/database/products';
import type { NewSaleItem, Product } from '@/types';

const NO_PARKED_CARTS: ParkedCart[] = [];

interface ValidateParkedCartResult {
  items: NewSaleItem[];
  warnings: string[];
}

export const parkedCartKeys = {
  all: ['parked-carts'] as const,
  byId: (id: number) => [...parkedCartKeys.all, id] as const,
};

export function validateParkedCartItems(
  parkedItems: NewSaleItem[],
  currentProducts: Product[],
): ValidateParkedCartResult {
  const warnings: string[] = [];
  const updatedItems: NewSaleItem[] = [];

  for (const item of parkedItems) {
    const product = currentProducts.find((p) => p.id === item.product_id);
    if (!product) {
      warnings.push(
        `${item.product_name} is no longer available and was removed.`,
      );
      continue;
    }

    let selectedUnit: 'retail' | 'wholesale' =
      item.selected_unit === 'wholesale' ? 'wholesale' : 'retail';

    if (
      selectedUnit === 'wholesale' &&
      (product.wholesale_price == null ||
        !product.wholesale_unit_name ||
        !product.conversion_factor ||
        product.conversion_factor <= 0)
    ) {
      selectedUnit = 'retail';
      warnings.push(
        `${product.name} wholesale option is no longer available; reset to retail.`,
      );
    }

    const currentPrice =
      selectedUnit === 'wholesale' && product.wholesale_price != null
        ? product.wholesale_price
        : product.price;

    const conversionFactor =
      selectedUnit === 'wholesale' ? (product.conversion_factor ?? 1) : 1;
    const maxAvailableUnitQty = Math.floor(product.quantity / conversionFactor);

    let adjustedQty = item.quantity;
    if (adjustedQty > maxAvailableUnitQty) {
      adjustedQty = Math.max(0, maxAvailableUnitQty);
      if (adjustedQty === 0) {
        warnings.push(`${product.name} is out of stock and was removed.`);
        continue;
      }
      const unitLabel =
        selectedUnit === 'wholesale'
          ? (product.wholesale_unit_name || 'pack')
          : (product.retail_unit_name || 'pc');
      warnings.push(
        `${product.name} stock reduced to ${adjustedQty} ${unitLabel} based on current inventory.`,
      );
    }

    if (currentPrice !== item.price) {
      warnings.push(`${product.name} price updated to current rate.`);
    }

    updatedItems.push({
      ...item,
      product_name: product.name,
      price: currentPrice,
      quantity: adjustedQty,
      stock: product.quantity,
      selected_unit: selectedUnit,
      retail_price: product.price,
      retail_unit_name: product.retail_unit_name || 'Pc',
      wholesale_unit_name: product.wholesale_unit_name ?? null,
      wholesale_price: product.wholesale_price ?? null,
      conversion_factor: product.conversion_factor ?? null,
    });
  }

  return { items: updatedItems, warnings };
}

export function useParkedCarts() {
  const queryClient = useQueryClient();

  const parkedQuery = useQuery<ParkedCart[]>({
    queryKey: parkedCartKeys.all,
    queryFn: () => getParkedCarts(db),
  });

  const parkMutation = useMutation({
    mutationFn: (input: ParkCartInput) => parkCart(db, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: parkedCartKeys.all });
    },
  });

  const swapMutation = useMutation({
    mutationFn: ({
      parkInput,
      discardId,
    }: {
      parkInput: ParkCartInput;
      discardId: number;
    }) => swapParkedCart(db, parkInput, discardId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: parkedCartKeys.all });
    },
  });

  const discardMutation = useMutation({
    mutationFn: (id: number) => discardParkedCart(db, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: parkedCartKeys.all });
    },
  });

  const resumeMutation = useMutation({
    mutationFn: async (parkedCart: ParkedCart) => {
      const currentProducts = await getAllProducts();
      const { items, warnings } = validateParkedCartItems(
        parkedCart.cartItems,
        currentProducts,
      );

      // Discard from parked database table
      await discardParkedCart(db, parkedCart.id);

      return {
        cart: parkedCart,
        validatedItems: items,
        warnings,
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: parkedCartKeys.all });
    },
  });

  return {
    parkedCarts: parkedQuery.data ?? NO_PARKED_CARTS,
    isLoading: parkedQuery.isLoading,
    parkCart: parkMutation.mutateAsync,
    swapCart: swapMutation.mutateAsync,
    discardCart: discardMutation.mutateAsync,
    resumeCart: resumeMutation.mutateAsync,
    isParkPending: parkMutation.isPending,
  };
}

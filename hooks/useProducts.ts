import {
  BarcodeAlreadyExistsError,
  deleteProduct,
  getAllProducts,
  getProduct,
  getProductBySku,
  getProductByBarcode,
  insertProduct,
  updateProduct,
  updateProductCategory,
  getProductsPage,
  getFastLaneProducts,
  getProductStockSummary,
  getLowStockProducts,
  type ProductsPageCursor,
  type ProductFilterType,
  toggleProductFavorite,
} from '@/database/products';
import { getNearExpiryDays } from '@/database/settings';
import { useToastStore } from '@/stores/ToastStore';
import {
  InsertProductParams,
  UpdateProductParams,
} from '@/types/products.types';
import {
  useMutation,
  useQuery,
  useQueryClient,
  useInfiniteQuery,
  type QueryClient,
} from '@tanstack/react-query';
import { saveProductImageLocal, deleteLocalProductImage } from '@/lib';
import { catalogKeys } from './useCatalog';
import { LOW_STOCK_THRESHOLD } from '@/constants/stocks';

const PAGE_SIZE = 30;

export const productKeys = {
  all: ['products'] as const,
  list: () => [...productKeys.all, 'list'] as const,
  barcode: (barcode: string) =>
    [...productKeys.all, 'barcode', barcode] as const,
  sku: (sku: string) => [...productKeys.all, 'sku', sku] as const,
  detail: (id: number) => [...productKeys.all, 'detail', id] as const,
  infinite: (
    search: string = '',
    filter: string = 'all',
    category?: string,
    supplier?: string,
    alert?: string,
  ) =>
    [
      ...productKeys.all,
      'infinite',
      search,
      filter,
      category ?? '',
      supplier ?? '',
      alert ?? '',
    ] as const,
  fastLaneProducts: () => [...productKeys.all, 'fastLaneProducts'] as const,
  stockSummary: () => [...productKeys.all, 'stockSummary'] as const,
  lowStock: () => [...productKeys.all, 'lowStock'] as const,
};

export function useProductStockSummary() {
  return useQuery({
    queryKey: productKeys.stockSummary(),
    queryFn: () => getProductStockSummary(LOW_STOCK_THRESHOLD),
  });
}

export function useLowStockProducts() {
  return useQuery({
    queryKey: productKeys.lowStock(),
    queryFn: () => getLowStockProducts(LOW_STOCK_THRESHOLD),
  });
}

export function invalidateProductDependencies(
  queryClient: QueryClient,
  productId?: number,
) {
  queryClient.invalidateQueries({
    queryKey: productKeys.all,
    refetchType: 'all',
  });
  if (productId != null) {
    queryClient.invalidateQueries({
      queryKey: productKeys.detail(productId),
      refetchType: 'all',
    });
  }
  queryClient.invalidateQueries({
    queryKey: catalogKeys.all,
    refetchType: 'all',
  });
  queryClient.invalidateQueries({
    queryKey: ['categories'],
    refetchType: 'all',
  });
  queryClient.invalidateQueries({
    queryKey: ['categories-with-count'],
    refetchType: 'all',
  });
  queryClient.invalidateQueries({
    queryKey: ['category'],
    refetchType: 'all',
  });
  queryClient.invalidateQueries({
    queryKey: ['inventory'],
    refetchType: 'all',
  });
  queryClient.invalidateQueries({
    queryKey: ['inventory_transactions'],
    refetchType: 'all',
  });
  queryClient.invalidateQueries({
    queryKey: ['report-kpis'],
    refetchType: 'all',
  });
  queryClient.invalidateQueries({
    queryKey: ['reports'],
    refetchType: 'all',
  });
  // Reprice flags and price history change whenever cost or price changes.
  queryClient.invalidateQueries({
    queryKey: ['price-history'],
  });
  queryClient.invalidateQueries({
    queryKey: ['sales-stats'],
    refetchType: 'all',
  });
  // Restock suggestions depend on current stock.
  queryClient.invalidateQueries({
    queryKey: ['stock-intelligence'],
  });
}

export function useGetProduct(id: number) {
  return useQuery({
    queryKey: productKeys.detail(id),
    queryFn: () => getProduct(id),
    enabled: !!id,
  });
}

export function useGetProductBySku(sku: string) {
  return useQuery({
    queryKey: productKeys.sku(sku),
    queryFn: () => getProductBySku(sku),
    enabled: !!sku,
  });
}

export function useFindProductByBarcode(barcode: string | null | undefined) {
  return useQuery({
    queryKey: productKeys.barcode(barcode ?? ''),
    queryFn: () =>
      barcode && barcode.length > 0
        ? getProductByBarcode(barcode)
        : Promise.resolve(null),
    enabled: !!barcode && barcode.length > 0,
    staleTime: 60_000,
  });
}

export function usePaginatedProducts(
  search: string = '',
  filter: ProductFilterType = 'all',
  options?: {
    category?: string | undefined;
    supplier?: string | undefined;
    alert?: string | undefined;
  },
) {
  return useInfiniteQuery({
    queryKey: productKeys.infinite(
      search,
      filter,
      options?.category,
      options?.supplier,
      options?.alert,
    ),
    initialPageParam: null as ProductsPageCursor | null,
    queryFn: async ({ pageParam }) => {
      const params: {
        cursor: ProductsPageCursor | null;
        limit: number;
        search?: string;
        filter?: ProductFilterType;
        category?: string;
        supplier?: string;
        alert?: string;
        nearExpiryDays?: number;
      } = {
        cursor: pageParam,
        limit: PAGE_SIZE,
        search,
        filter,
      };
      if (options?.category !== undefined) params.category = options.category;
      if (options?.supplier !== undefined) params.supplier = options.supplier;
      if (options?.alert !== undefined) params.alert = options.alert;
      if (filter === 'near_expiry' || options?.alert === 'near_expiry') {
        params.nearExpiryDays = await getNearExpiryDays();
      }
      return getProductsPage(params);
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 60_000,
  });
}

export function useFastLaneProducts() {
  return useQuery({
    queryKey: productKeys.fastLaneProducts(),
    queryFn: () => getFastLaneProducts({ limit: 15 }),
  });
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      productId,
      isFavorite,
    }: {
      productId: number;
      isFavorite: boolean;
    }) => toggleProductFavorite(productId, isFavorite),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.fastLaneProducts() });
      queryClient.invalidateQueries({ queryKey: productKeys.all });
    }
  })
}

// Read-only product list sharing the useProducts cache, without its mutations.
export function useProductList() {
  return useQuery({ queryKey: productKeys.list(), queryFn: getAllProducts });
}

export function useProducts() {
  const queryClient = useQueryClient();
  const addToast = useToastStore((state) => state.addToast);

  // Query: Get all products
  const getAllProductsQuery = useQuery({
    queryKey: productKeys.list(),
    queryFn: getAllProducts,
  });

  // Mutation: Insert a new product
  const insertProductMutation = useMutation({
    mutationFn: async ({
      name,
      sku,
      price,
      quantity = 0,
      cost_price,
      category,
      barcode,
      supplier_id,
      image_uri,
      retail_unit_name,
      wholesale_unit_name,
      wholesale_price,
      wholesale_cost_price,
      conversion_factor,
      wholesale_barcode,
      expiry_date,
      expiry_warn_days,
    }: InsertProductParams) => {
      let permanentImageUri: string | null = null;
      if (image_uri) {
        permanentImageUri = await saveProductImageLocal(image_uri);
      }
      try {
        return await insertProduct(
          name,
          sku,
          price,
          quantity,
          cost_price,
          category,
          barcode,
          supplier_id,
          permanentImageUri,
          retail_unit_name,
          wholesale_unit_name,
          wholesale_price,
          wholesale_cost_price,
          conversion_factor,
          wholesale_barcode,
          expiry_date,
          expiry_warn_days,
        );
      } catch (error) {
        if (permanentImageUri) await deleteLocalProductImage(permanentImageUri);
        throw error;
      }
    },
    onSuccess: () => {
      invalidateProductDependencies(queryClient);
      addToast({
        message: 'Product added successfully',
        variant: 'success',
        duration: 5000,
      });
    },
    onError: (error: Error) => {
      if (error instanceof BarcodeAlreadyExistsError) {
        addToast({
          message: `Barcode is already used by another product`,
          variant: 'danger',
          duration: 5000,
        });
        return;
      }
      addToast({
        message: error.message || 'Failed to add product',
        variant: 'danger',
        duration: 5000,
      });
    },
  });

  // Mutation: Update a product
  const updateProductMutation = useMutation({
    mutationFn: async ({
      id,
      name,
      sku,
      price,
      quantity,
      cost_price,
      category,
      barcode,
      supplier_id,
      image_uri,
      retail_unit_name,
      wholesale_unit_name,
      wholesale_price,
      wholesale_cost_price,
      conversion_factor,
      wholesale_barcode,
      expiry_date,
      expiry_warn_days,
    }: UpdateProductParams) => {
      const existingProduct = await getProduct(id);
      let finalImageUri = existingProduct?.image_uri || null;

      if (image_uri && image_uri !== existingProduct?.image_uri) {
        if (existingProduct?.image_uri) {
          await deleteLocalProductImage(existingProduct.image_uri);
        }
        finalImageUri = await saveProductImageLocal(image_uri);
      } else if (image_uri === null && existingProduct?.image_uri) {
        await deleteLocalProductImage(existingProduct.image_uri);
        finalImageUri = null;
      }

      return updateProduct(
        id,
        name,
        sku,
        price,
        quantity,
        cost_price,
        category,
        barcode,
        supplier_id,
        finalImageUri,
        retail_unit_name,
        wholesale_unit_name,
        wholesale_price,
        wholesale_cost_price,
        conversion_factor,
        wholesale_barcode,
        expiry_date,
        expiry_warn_days,
      );
    },
    onSuccess: (_, variables) => {
      invalidateProductDependencies(queryClient, variables.id);
      addToast({
        message: 'Product updated successfully',
        variant: 'success',
        duration: 5000,
      });
    },
    onError: (error: Error) => {
      if (error instanceof BarcodeAlreadyExistsError) {
        addToast({
          message: `Barcode is already used by another product`,
          variant: 'danger',
          duration: 5000,
        });
        return;
      }
      addToast({
        message: error.message || 'Failed to update product',
        variant: 'danger',
        duration: 5000,
      });
    },
  });

  // Mutation: Delete a product
  const deleteProductMutation = useMutation({
    mutationFn: async (id: number) => {
      const existingProduct = await getProduct(id);
      const result = await deleteProduct(id);
      if (existingProduct?.image_uri) {
        await deleteLocalProductImage(existingProduct.image_uri);
      }
      return result;
    },
    onSuccess: () => {
      invalidateProductDependencies(queryClient);
      addToast({
        message: 'Product deleted successfully',
        variant: 'success',
        duration: 5000,
      });
    },
    onError: (error: Error) => {
      addToast({
        message: error.message || 'Failed to delete product',
        variant: 'danger',
        duration: 5000,
      });
    },
  });

  const updateProductCategoryMutation = useMutation({
    mutationFn: async ({
      id,
      category,
    }: {
      id: number;
      category: string | null;
    }) => updateProductCategory(id, category),
    onSuccess: (_, variables) => {
      invalidateProductDependencies(queryClient, variables.id);
    },
    onError: (error: Error) => {
      addToast({
        message: error.message || 'Failed to move category',
        variant: 'danger',
        duration: 5000,
      });
    },
  });

  const bulkDeleteProductsMutation = useMutation({
    mutationFn: async (id: number) => {
      const existingProduct = await getProduct(id);
      const result = await deleteProduct(id);
      if (existingProduct?.image_uri) {
        await deleteLocalProductImage(existingProduct.image_uri);
      }
      return result;
    },
    onSuccess: () => {
      invalidateProductDependencies(queryClient);
    },
    onError: (error: Error) => {
      addToast({
        message: error.message || 'Failed to delete product',
        variant: 'danger',
        duration: 5000,
      });
    },
  });

  return {
    // Queries
    getAllProductsQuery,

    // Mutations
    insertProductMutation,
    updateProductMutation,
    updateProductCategoryMutation,
    deleteProductMutation,
    bulkDeleteProductsMutation,
  };
}

import { memo, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import {
  INPUT_TEXT_CLASS,
  PLACEHOLDER_COLOR,
  SectionCard,
  inputClass,
} from '@/components/inventory/products/form';
import { FilterPill } from '@/components/inventory/products';
import { useCategories } from '@/hooks';
import { usePaginatedProducts } from '@/hooks/useProducts';
import { formatPesos } from '@/lib/money';
import { ICON_COLOR } from '@/lib/theme';

interface SupplierProductsSectionProps {
  supplierId?: string | undefined;
  selectedIds: number[];
  onToggle: (productId: number) => void;
}

/** Searchable checklist that links products to this supplier. */
export function SupplierProductsSection({
  supplierId,
  selectedIds,
  onToggle,
}: SupplierProductsSectionProps) {
  const { t } = useTranslation('inventory');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | undefined>();
  const { getAllCategoriesQuery } = useCategories();
  const categories = getAllCategoriesQuery.data ?? [];
  const query = usePaginatedProducts(search, 'all', { category });
  const products = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );

  return (
    <SectionCard
      title={t('supplierSectionProducts')}
      hint={t('supplierSectionProductsHint')}
      aside={
        <View className="bg-persimmon-50 border border-persimmon-200 rounded-pill px-2.5 py-1">
          <StyledText variant="extrabold" className="text-persimmon-700 text-xs">
            {t('supplierProductsSelected', { count: selectedIds.length })}
          </StyledText>
        </View>
      }
    >
      <View className={inputClass()}>
        <FontAwesome name="search" size={14} color={ICON_COLOR.inkMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={t('supplierProductsSearch')}
          placeholderTextColor={PLACEHOLDER_COLOR}
          accessibilityLabel={t('supplierProductsSearch')}
          returnKeyType="search"
          className={`${INPUT_TEXT_CLASS} ml-2.5`}
        />
        {search.length > 0 ? (
          <Pressable
            onPress={() => setSearch('')}
            accessibilityRole="button"
            accessibilityLabel={t('supplierProductsClearSearch')}
            hitSlop={12}
            className="p-1 active:opacity-70"
          >
            <FontAwesome name="times-circle" size={16} color={ICON_COLOR.inkFaint} />
          </Pressable>
        ) : null}
      </View>

      {categories.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityRole="radiogroup"
          accessibilityLabel={t('supplierProductsCategories')}
          contentContainerClassName="gap-x-2 py-1"
          style={{ flexGrow: 0 }}
        >
          <FilterPill
            label={t('supplierProductsAllCategories')}
            selected={category === undefined}
            onPress={() => setCategory(undefined)}
          />
          {categories.map((c) => (
            <FilterPill
              key={c.name}
              label={c.name}
              selected={category === c.name}
              onPress={() => setCategory(c.name)}
            />
          ))}
        </ScrollView>
      ) : null}

      {products.length === 0 ? (
        <View className="py-6 items-center" accessibilityLiveRegion="polite">
          {query.isLoading ? (
            <ActivityIndicator size="small" color={ICON_COLOR.persimmon} />
          ) : (
            <FontAwesome name="cube" size={20} color={ICON_COLOR.inkFaint} />
          )}
          <StyledText variant="medium" className="text-ink-500 text-sm mt-2">
            {t(query.isLoading ? 'supplierProductsLoading' : 'supplierProductsEmpty')}
          </StyledText>
        </View>
      ) : (
        <View className="gap-y-2">
          {products.map((p) => (
            <ProductCheckRow
              key={p.id}
              id={p.id}
              name={p.name}
              price={formatPesos(p.price)}
              savedLink={!!supplierId && p.supplier_id === supplierId}
              savedLinkLabel={t('supplierProductSavedLink')}
              checked={selectedIds.includes(p.id)}
              onToggle={onToggle}
            />
          ))}
          {query.hasNextPage ? (
            <Pressable
              onPress={() => query.fetchNextPage()}
              disabled={query.isFetchingNextPage}
              accessibilityRole="button"
              accessibilityLabel={t('supplierProductsLoadMore')}
              accessibilityState={{ busy: query.isFetchingNextPage }}
              className="min-h-[48px] rounded-xl items-center justify-center border border-paper-300 bg-paper-100 active:bg-paper-200"
            >
              {query.isFetchingNextPage ? (
                <ActivityIndicator size="small" color={ICON_COLOR.persimmon} />
              ) : (
                <StyledText variant="semibold" className="text-persimmon-700 text-sm">
                  {t('supplierProductsLoadMore')}
                </StyledText>
              )}
            </Pressable>
          ) : null}
        </View>
      )}
    </SectionCard>
  );
}

interface ProductCheckRowProps {
  id: number;
  name: string;
  price: string;
  savedLink: boolean;
  savedLinkLabel: string;
  checked: boolean;
  onToggle: (id: number) => void;
}

const ProductCheckRow = memo(function ProductCheckRow({
  id,
  name,
  price,
  savedLink,
  savedLinkLabel,
  checked,
  onToggle,
}: ProductCheckRowProps) {
  return (
    <Pressable
      onPress={() => onToggle(id)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={`${name}, ${price}`}
      className={`min-h-[56px] flex-row items-center px-3 py-2.5 rounded-xl border ${
        checked
          ? 'bg-persimmon-50 border-persimmon-300'
          : 'bg-paper-100 border-paper-300 active:bg-paper-200'
      }`}
    >
      <View className="flex-1 pr-3">
        <StyledText variant="semibold" numberOfLines={2} className="text-ink-900 text-base">
          {name}
        </StyledText>
        <View className="flex-row items-center mt-0.5">
          <StyledText variant="medium" className="text-ink-500 text-sm">
            {price}
          </StyledText>
          {savedLink ? (
            <>
              <FontAwesome
                name="link"
                size={11}
                color={ICON_COLOR.inkMuted}
                style={{ marginLeft: 8, marginRight: 4 }}
              />
              <StyledText variant="medium" className="text-ink-500 text-xs">
                {savedLinkLabel}
              </StyledText>
            </>
          ) : null}
        </View>
      </View>
      <View
        className={`w-6 h-6 rounded-md items-center justify-center border-2 ${
          checked ? 'bg-persimmon-600 border-persimmon-600' : 'bg-paper-50 border-paper-400'
        }`}
      >
        {checked ? <FontAwesome name="check" size={12} color={ICON_COLOR.paper} /> : null}
      </View>
    </Pressable>
  );
});

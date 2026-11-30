import { memo, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { StyledText } from '@/components/elements';
import { MoneyText, ProductThumb, StockBadge } from '@/components/ui';
import { SariMascot } from '@/components/mascot';
import { formatPesos } from '@/lib/money';
import type {
  CategoryFilter,
  CategoryRow,
  CategorySort,
  CategorySummary,
} from './categoryInsights';

type SortOption = {
  key: CategorySort;
  labelKey: string;
};

type FilterOption = {
  key: CategoryFilter;
  labelKey: string;
  count: (summary: CategorySummary) => number;
};

type FilterWithCount = FilterOption & { n: number };

interface CategoryProductsSectionProps {
  rows: CategoryRow[];
  summary: CategorySummary;
  filter: CategoryFilter;
  sort: CategorySort;
  onFilter: (filter: CategoryFilter) => void;
  onSort: (sort: CategorySort) => void;
  onOpenProduct: (productId: number) => void;
  onOpenInProducts: () => void;
}

const TABULAR = { fontVariant: ['tabular-nums' as const] };
const LINK_HIT_SLOP = { top: 2, bottom: 2, left: 10, right: 10 };
const CHIP_HIT_SLOP = { top: 4, bottom: 4 };

const SORTS = [
  { key: 'priority', labelKey: 'category_sortPriority' },
  { key: 'sales', labelKey: 'category_sortSales' },
  { key: 'value', labelKey: 'category_sortValue' },
  { key: 'name', labelKey: 'category_sortName' },
] satisfies readonly SortOption[];

const FILTERS = [
  {
    key: 'all',
    labelKey: 'category_filterAll',
    count: (s: CategorySummary) => s.productCount,
  },
  {
    key: 'out',
    labelKey: 'category_filterOut',
    count: (s: CategorySummary) => s.out,
  },
  {
    key: 'low',
    labelKey: 'category_filterLow',
    count: (s: CategorySummary) => s.low,
  },
  {
    key: 'slow',
    labelKey: 'category_filterSlow',
    count: (s: CategorySummary) => s.slow,
  },
  {
    key: 'nocost',
    labelKey: 'category_filterNoCost',
    count: (s: CategorySummary) => s.missingCost,
  },
] satisfies readonly FilterOption[];

function classNames(...values: (string | false | null | undefined)[]) {
  return values.filter(Boolean).join(' ');
}

function movementLabel(row: CategoryRow, t: TFunction): string {
  if (row.soldUnits > 0) {
    return t('category_moveSold', { count: row.soldUnits });
  }
  if (row.utangUnits > 0) {
    return t('category_moveUtang', { count: row.utangUnits });
  }
  return row.isSlow || row.tone === 'out'
    ? t('category_moveNone')
    : t('category_moveNew');
}

function getVisibleFilters(
  summary: CategorySummary,
  activeFilter: CategoryFilter,
): FilterWithCount[] {
  return FILTERS.map((filter) => ({
    ...filter,
    n: filter.count(summary),
  })).filter(
    (filter) =>
      filter.key === 'all' || filter.n > 0 || filter.key === activeFilter,
  );
}

function Chip({
  label,
  a11yLabel,
  selected,
  onPress,
  hint,
}: {
  label: string;
  a11yLabel: string;
  selected: boolean;
  onPress: () => void;
  hint: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityState={{ selected }}
      accessibilityHint={hint}
      hitSlop={CHIP_HIT_SLOP}
      className={classNames(
        'rounded-pill px-3.5 min-h-[40px] justify-center border active:opacity-80',
        selected ? 'bg-ink-900 border-ink-900' : 'bg-paper-50 border-ink-200',
      )}
    >
      <StyledText
        variant="semibold"
        className={classNames(
          'text-sm',
          selected ? 'text-paper-50' : 'text-ink-700',
        )}
        style={TABULAR}
      >
        {label}
      </StyledText>
    </Pressable>
  );
}

function FilterChips({
  filters,
  activeFilter,
  onFilter,
}: {
  filters: FilterWithCount[];
  activeFilter: CategoryFilter;
  onFilter: (filter: CategoryFilter) => void;
}) {
  const { t } = useTranslation('inventory');

  return (
    <View
      className="flex-row flex-wrap gap-2 px-1"
      accessibilityLabel={t('category_filterGroup')}
    >
      {filters.map((filter) => {
        const label = t(filter.labelKey);
        return (
          <Chip
            key={filter.key}
            label={`${label} ${filter.n}`}
            a11yLabel={t('category_filterChipA11y', {
              label,
              count: filter.n,
            })}
            selected={activeFilter === filter.key}
            onPress={() => onFilter(filter.key)}
            hint={t('category_filterChipHint')}
          />
        );
      })}
    </View>
  );
}

function SortToggle({
  sort,
  onSort,
}: {
  sort: CategorySort;
  onSort: (sort: CategorySort) => void;
}) {
  const { t } = useTranslation('inventory');

  return (
    <View
      className="flex-row items-center mt-3 mb-2 px-1"
      accessibilityLabel={t('category_sortGroup')}
    >
      <Ionicons
        name="swap-vertical"
        size={16}
        className="text-ink-600"
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <View className="flex-row ml-2 bg-paper-200 rounded-pill p-0.5 flex-1">
        {SORTS.map((option) => {
          const selected = sort === option.key;
          const label = t(option.labelKey);

          return (
            <Pressable
              key={option.key}
              onPress={() => onSort(option.key)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={t('category_sortA11y', { label })}
              hitSlop={CHIP_HIT_SLOP}
              className={classNames(
                'flex-1 rounded-pill min-h-[40px] px-1 items-center justify-center',
                selected
                  ? 'bg-persimmon-700 shadow-paper'
                  : 'bg-transparent shadow-none',
              )}
            >
              <StyledText
                variant={selected ? 'extrabold' : 'medium'}
                className={classNames(
                  'text-md',
                  selected ? 'text-paper-50' : 'text-ink-600',
                )}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {label}
              </StyledText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function SectionHeader({ onOpenInProducts }: { onOpenInProducts: () => void }) {
  const { t } = useTranslation('inventory');

  return (
    <View className="flex-row flex-wrap items-center justify-between mb-2 px-1 gap-x-3">
      <StyledText
        variant="extrabold"
        accessibilityRole="header"
        className="text-ink-900 text-base"
      >
        {t('category_productsTitle')}
      </StyledText>
      <Pressable
        onPress={onOpenInProducts}
        accessibilityRole="link"
        accessibilityHint={t('category_openInProductsHint')}
        hitSlop={LINK_HIT_SLOP}
        className="flex-row items-center min-h-[44px] active:opacity-70"
      >
        <StyledText
          variant="semibold"
          className="text-persimmon-700 text-sm mr-1"
        >
          {t('category_openInProducts')}
        </StyledText>
        <Ionicons
          name="open-outline"
          size={14}
          className="text-persimmon-700"
        />
      </Pressable>
    </View>
  );
}

function EmptyState({ onAddProduct }: { onAddProduct?: () => void }) {
  const { t } = useTranslation('inventory');

  return (
    <View className="mx-4 mt-6 rounded-2xl bg-paper-50 border border-ink-100 items-center px-6 pt-6 pb-7">
      <SariMascot state="empty" size={170} animated={false} />
      <StyledText
        variant="black"
        className="text-ink-900 text-xl mt-4 text-center"
      >
        {t('category_emptyTitle')}
      </StyledText>
      <StyledText
        variant="regular"
        className="text-ink-500 text-sm mt-1.5 text-center"
      >
        {t('category_emptyBody')}
      </StyledText>
      {onAddProduct && (
        <Pressable
          onPress={onAddProduct}
          accessibilityRole="button"
          accessibilityLabel={t('category_addProductA11y')}
          className="mt-5 bg-persimmon-600 rounded-pill px-7 min-h-[48px] flex-row items-center active:bg-persimmon-700"
        >
          <Ionicons name="add" size={18} className="text-paper-50" />
          <StyledText
            variant="extrabold"
            className="text-paper-50 text-sm ml-1.5"
          >
            {t('category_addProduct')}
          </StyledText>
        </Pressable>
      )}
    </View>
  );
}

function NoMatchState({
  onFilter,
}: {
  onFilter: (filter: CategoryFilter) => void;
}) {
  const { t } = useTranslation('inventory');

  return (
    <View className="items-center px-6 py-6">
      <StyledText
        variant="semibold"
        className="text-ink-700 text-sm text-center"
      >
        {t('category_noMatch')}
      </StyledText>
      <Pressable
        onPress={() => onFilter('all')}
        accessibilityRole="button"
        hitSlop={LINK_HIT_SLOP}
        className="mt-1 min-h-[44px] justify-center active:opacity-70"
      >
        <StyledText variant="extrabold" className="text-persimmon-700 text-sm">
          {t('category_showAll')}
        </StyledText>
      </Pressable>
    </View>
  );
}

const ProductRow = memo(function ProductRow({
  row,
  isLast,
  onPress,
}: {
  row: CategoryRow;
  isLast: boolean;
  onPress: (productId: number) => void;
}) {
  const { t } = useTranslation('inventory');
  const { product } = row;
  const movement = movementLabel(row, t);

  return (
    <Pressable
      onPress={() => onPress(product.id)}
      accessibilityRole="button"
      accessibilityLabel={t('category_rowA11y', {
        name: product.name,
        stock: product.quantity,
        movement,
      })}
      accessibilityHint={t('category_openProfileHint')}
      className={classNames(
        'flex-row items-center px-4 py-3.5 active:bg-paper-100',
        !isLast && 'border-b border-dashed border-ink-200',
      )}
    >
      <ProductThumb
        name={product.name}
        imageUri={product.image_uri}
        className="w-12 h-12 rounded-xl mr-3"
        initialsClassName="text-base"
      />
      <View className="flex-1 pr-3 min-w-0">
        <StyledText
          variant="extrabold"
          className="text-ink-900 text-base"
          numberOfLines={2}
        >
          {product.name}
        </StyledText>
        <View className="flex-row flex-wrap items-center mt-1 gap-x-2 gap-y-1">
          <StockBadge quantity={product.quantity} />
          <StyledText
            variant="medium"
            className={classNames(
              'text-[12px]',
              row.isSlow ? 'text-cinnamon-600' : 'text-ink-500',
            )}
            style={TABULAR}
          >
            {movement}
          </StyledText>
        </View>
      </View>
      <View className="items-end">
        <MoneyText
          value={product.price || 0}
          className="text-ink-900 text-base"
        />
        {row.stockValue > 0 ? (
          <StyledText
            variant="medium"
            className="text-ink-500 text-[12px] mt-0.5"
            style={TABULAR}
          >
            {t('category_onShelf', { value: formatPesos(row.stockValue) })}
          </StyledText>
        ) : null}
      </View>
    </Pressable>
  );
});

function ProductList({
  rows,
  onOpenProduct,
}: {
  rows: CategoryRow[];
  onOpenProduct: (productId: number) => void;
}) {
  return (
    <>
      {rows.map((row, index) => (
        <ProductRow
          key={row.product.id}
          row={row}
          isLast={index === rows.length - 1}
          onPress={onOpenProduct}
        />
      ))}
    </>
  );
}

export function CategoryProductsSection({
  rows,
  summary,
  filter,
  sort,
  onFilter,
  onSort,
  onOpenProduct,
  onOpenInProducts,
}: CategoryProductsSectionProps) {
  const visibleFilters = useMemo(
    () => getVisibleFilters(summary, filter),
    [summary, filter],
  );

  if (summary.productCount === 0) {
    return <EmptyState />;
  }

  return (
    <View className="mx-4 mt-6">
      <SectionHeader onOpenInProducts={onOpenInProducts} />
      <FilterChips
        filters={visibleFilters}
        activeFilter={filter}
        onFilter={onFilter}
      />
      <SortToggle sort={sort} onSort={onSort} />

      <View className="bg-paper-50 rounded-2xl border border-ink-100 overflow-hidden">
        {rows.length === 0 ? (
          <NoMatchState onFilter={onFilter} />
        ) : (
          <ProductList rows={rows} onOpenProduct={onOpenProduct} />
        )}
      </View>
    </View>
  );
}

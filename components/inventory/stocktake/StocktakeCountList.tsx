import { useCallback, useMemo, useState } from 'react';
import {
  SectionList,
  type ScrollViewProps,
  type SectionListData,
  type SectionListRenderItem,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import type { Product } from '@/types/products.types';
import { StocktakeCategoryHeader } from './StocktakeCategoryHeader';
import { StocktakeCountRow } from './StocktakeCountRow';
import {
  buildSections,
  firstUncountedCategory,
  type CountsMap,
  type StocktakeSection,
} from './stocktakeSections';

interface StocktakeCountListProps {
  sessionId: string;
  groups: Map<string, Product[]>;
  countsMap: CountsMap;
}

// Module-level so the list never receives a new scroll renderer on re-render.
const renderScrollComponent = (props: ScrollViewProps) => (
  <KeyboardAwareScrollView {...props} bottomOffset={64} />
);
const keyExtractor = (p: Product) => String(p.id);
const CONTENT_STYLE = { padding: 16, paddingBottom: 24 };

// Mount only after data loads, so the first open category is set once with no effect or flash.
export function StocktakeCountList({ sessionId, groups, countsMap }: StocktakeCountListProps) {
  const [open, setOpen] = useState(() => {
    const first = firstUncountedCategory(groups, countsMap);
    return new Set(first ? [first] : []);
  });

  const toggle = useCallback(
    (name: string) =>
      setOpen((prev) => {
        const next = new Set(prev);
        if (next.has(name)) next.delete(name);
        else next.add(name);
        return next;
      }),
    [],
  );

  const sections = useMemo(() => buildSections(groups, countsMap, open), [groups, countsMap, open]);

  // An open section always has rows, so expanded state needs no extra lookup.
  const renderSectionHeader = useCallback(
    ({ section }: { section: SectionListData<Product, StocktakeSection> }) => (
      <StocktakeCategoryHeader
        categoryName={section.title}
        productCount={section.total}
        countedCount={section.counted}
        expanded={section.data.length > 0}
        onToggle={toggle}
      />
    ),
    [toggle],
  );

  const renderItem = useCallback<SectionListRenderItem<Product, StocktakeSection>>(
    ({ item }) => {
      const count = countsMap[item.id];
      return (
        <StocktakeCountRow
          sessionId={sessionId}
          product={item}
          expectedQty={count ? count.expectedQty : item.quantity}
          countedQty={count ? count.countedQty : null}
        />
      );
    },
    [countsMap, sessionId],
  );

  return (
    <SectionList
      sections={sections}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      renderSectionHeader={renderSectionHeader}
      renderScrollComponent={renderScrollComponent}
      stickySectionHeadersEnabled={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      initialNumToRender={12}
      maxToRenderPerBatch={8}
      windowSize={9}
      contentContainerStyle={CONTENT_STYLE}
    />
  );
}

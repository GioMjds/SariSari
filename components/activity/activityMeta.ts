import type { ComponentProps } from 'react';
import type { FontAwesome } from '@expo/vector-icons';
import type { Href } from 'expo-router';
import type { ActivityFilter, ActivityItem, ActivityKind } from '@/types/activity.types';

type IconName = ComponentProps<typeof FontAwesome>['name'];

export const ACTIVITY_ICONS: Record<ActivityKind, IconName> = {
  sale: 'file-text-o',
  payment: 'money',
  stock: 'cube',
  cash: 'exchange',
  correction: 'undo',
};

export const ACTIVITY_FILTERS: { key: ActivityFilter; labelKey: string }[] = [
  { key: 'all', labelKey: 'filterAll' },
  { key: 'sale', labelKey: 'filterSales' },
  { key: 'payment', labelKey: 'filterPayments' },
  { key: 'stock', labelKey: 'filterStock' },
  { key: 'cash', labelKey: 'filterCash' },
  { key: 'correction', labelKey: 'filterCorrections' },
];

// Where a tapped row goes: sale and correction open the sale, payment the customer, stock the product.
export function activityHref(item: ActivityItem): Href {
  const id = item.targetId;
  switch (item.kind) {
    case 'sale':
    case 'correction':
      return `/(edit-forms)/sale-details/${id}` as Href;
    case 'payment':
      return `/(edit-forms)/credit-details/${id}` as Href;
    case 'stock':
      return `/(edit-forms)/product-details/${id}` as Href;
    case 'cash':
      return '/settings/cash-entries';
  }
}

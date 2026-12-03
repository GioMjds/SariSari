import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { StyledText } from '@/components/elements';
import { formatPesos } from '@/lib/money';
import type { ActivityItem } from '@/types/activity.types';
import { ACTIVITY_ICONS } from './activityMeta';

const NS = 'common:dashboard.recentActivity.';

// 11pt is the smallest size the app uses for text.
const BADGE_STYLE = { fontSize: 11, letterSpacing: 0.6 } as const;

export function timeAgo(dateStr: string, t: TFunction): string {
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return '';
  const mins = Math.floor((Date.now() - parsed.getTime()) / 60000);
  if (mins < 1) return t(`${NS}justNow`);
  if (mins < 60) return t(`${NS}minutesAgo`, { count: mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return t(`${NS}hoursAgo`, { count: hrs });
  return t(`${NS}daysAgo`, { count: Math.floor(hrs / 24) });
}

function titleOf(item: ActivityItem, t: TFunction): string {
  const name = item.label ?? '';
  switch (item.kind) {
    case 'sale':
      return t(`${NS}saleLabel`, { id: item.targetId });
    case 'payment':
      return name
        ? t(`${NS}paymentFrom`, { name })
        : t(`${NS}paymentReceived`);
    case 'stock':
      return t(`${NS}stock_${item.subtype}`, { name: name || '-' });
    case 'cash':
      return t(`${NS}cash_${item.subtype}`);
    case 'correction':
      return t(`${NS}correction_${item.subtype}`, { id: item.targetId });
  }
}

function subtitleOf(item: ActivityItem, t: TFunction): string | null {
  if (item.kind === 'sale') return item.label;
  if (item.kind !== 'cash') return null;
  const category = item.category ? t(`${NS}cat_${item.category}`) : null;
  return [category, item.label].filter(Boolean).join(' · ') || null;
}

function amountOf(item: ActivityItem, t: TFunction): string | null {
  if (item.quantity !== null) {
    const units = t(`${NS}quantityPcs`, { count: Math.abs(item.quantity) });
    return `${item.quantity > 0 ? '+' : '-'}${units}`;
  }
  if (item.amount === null) return null;
  const pesos = formatPesos(Math.abs(item.amount));
  if (item.kind === 'payment') return `+${pesos}`;
  if (item.kind === 'cash') return `-${pesos}`;
  return pesos;
}

interface ActivityRowProps {
  item: ActivityItem;
  isLast: boolean;
  onPress: (item: ActivityItem) => void;
}

export const ActivityRow = memo(function ActivityRow({
  item,
  isLast,
  onPress,
}: ActivityRowProps) {
  const { t } = useTranslation();
  const title = titleOf(item, t);
  const subtitle = subtitleOf(item, t);
  const amount = amountOf(item, t);
  const ago = timeAgo(item.at, t);
  const isUtang = item.kind === 'sale' && item.subtype !== 'cash';
  const badge =
    item.kind === 'sale'
      ? t(`${NS}${isUtang ? 'utang' : 'cash'}`).toUpperCase()
      : null;

  return (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, amount, ago].filter(Boolean).join(', ')}
      accessibilityHint={t(`${NS}rowHint`)}
      className={`flex-row items-center justify-between px-4 py-3 min-h-[60px] active:bg-paper-100 ${isLast ? '' : 'border-b border-ink-100'}`}
    >
      <View className="w-9 h-9 rounded-xl bg-paper-100 items-center justify-center mr-3 border border-ink-100">
        <FontAwesome name={ACTIVITY_ICONS[item.kind]} size={14} color="#623418" />
      </View>

      <View className="flex-1 mr-2">
        <StyledText variant="semibold" className="text-sm text-ink-900" numberOfLines={1}>
          {title}
        </StyledText>
        {badge || subtitle ? (
          <View className="flex-row items-center mt-0.5">
            {subtitle ? (
              <StyledText variant="regular" className="flex-shrink text-xs text-ink-500" numberOfLines={1}>
                {subtitle}
                {badge ? ' · ' : ''}
              </StyledText>
            ) : null}
            {badge ? (
              <StyledText
                variant="extrabold"
                style={BADGE_STYLE}
                className={isUtang ? 'text-persimmon-600' : 'text-sage-500'}
              >
                {badge}
              </StyledText>
            ) : null}
          </View>
        ) : null}
      </View>

      <View className="flex-row items-center">
        <View className="items-end mr-2">
          {amount ? (
            <StyledText variant="black" className="text-sm text-ink-900">
              {amount}
            </StyledText>
          ) : null}
          {ago ? (
            <StyledText variant="regular" className="text-xs text-ink-400 mt-0.5">
              {ago}
            </StyledText>
          ) : null}
        </View>
        <FontAwesome name="chevron-right" size={11} color="#A89F90" />
      </View>
    </Pressable>
  );
});

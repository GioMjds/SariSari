import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { useTabBarBottomOffset } from '@/components/layout';
import { goBackToMore, MoreDetailHeader } from '@/components/more';
import { SettingsSection } from '@/components/settings/SettingsPrimitives';
import { useProfile } from '@/hooks/useProfile';
import { useMonthlySales, useShareSalesExport } from '@/hooks/useSalesExport';
import { formatPesos } from '@/lib/money';
import {
  DEFAULT_EXPORT_MONTHS,
  EXPORT_PRESET_MONTHS,
  currentMonthKey,
  lastMonthsRange,
  monthLabel,
  stepRange,
  type MonthRange,
} from '@/lib/salesExport';
import { withProf } from '@/utils/perf';

type Mode = (typeof EXPORT_PRESET_MONTHS)[number] | 'custom';

const chipClass = (active: boolean) =>
  `min-h-[44px] px-4 rounded-full border items-center justify-center active:opacity-80 ${
    active ? 'bg-ink-900 border-ink-900' : 'bg-paper-50 border-ink-200'
  }`;

function MonthStepper({
  label,
  value,
  onStep,
  canNext,
}: {
  label: string;
  value: string;
  onStep: (delta: number) => void;
  canNext: boolean;
}) {
  const { t } = useTranslation('salesExport');
  return (
    <View className="flex-row items-center py-1">
      <StyledText variant="semibold" className="w-16 text-sm text-ink-600">
        {label}
      </StyledText>
      <Pressable
        onPress={() => onStep(-1)}
        accessibilityRole="button"
        accessibilityLabel={t('prevMonth', { edge: label })}
        className="w-11 h-11 items-center justify-center active:opacity-70"
      >
        <FontAwesome name="chevron-left" size={14} color="#2A1A0E" />
      </Pressable>
      <StyledText variant="semibold" className="flex-1 text-center text-base text-ink-900">
        {monthLabel(value)}
      </StyledText>
      <Pressable
        onPress={() => onStep(1)}
        disabled={!canNext}
        accessibilityRole="button"
        accessibilityLabel={t('nextMonth', { edge: label })}
        accessibilityState={{ disabled: !canNext }}
        className={`w-11 h-11 items-center justify-center active:opacity-70 ${canNext ? '' : 'opacity-30'}`}
      >
        <FontAwesome name="chevron-right" size={14} color="#2A1A0E" />
      </Pressable>
    </View>
  );
}

function SalesExport() {
  const { t } = useTranslation('salesExport');
  const bottomOffset = useTabBarBottomOffset();
  const { profile } = useProfile();
  const [mode, setMode] = useState<Mode>(DEFAULT_EXPORT_MONTHS);
  const [custom, setCustom] = useState<MonthRange>(() =>
    lastMonthsRange(DEFAULT_EXPORT_MONTHS),
  );
  const range = mode === 'custom' ? custom : lastMonthsRange(mode);
  const { data: rows, isLoading, isError, refetch } = useMonthlySales(range);
  const share = useShareSalesExport();
  const cur = currentMonthKey();

  const pickMode = (next: Mode) => {
    if (next === 'custom' && mode !== 'custom') setCustom(range);
    setMode(next);
  };

  const total = rows?.reduce((s, r) => s + r.total, 0) ?? 0;
  const count = rows?.reduce((s, r) => s + r.count, 0) ?? 0;

  const onShare = async () => {
    if (!rows) return;
    const ok = await share.mutateAsync({
      storeName: profile?.storeName?.trim() || 'SariSari',
      rows,
    });
    if (!ok) Alert.alert(t('shareFailed'));
  };

  return (
    <View className="flex-1 bg-paper-200">
      <MoreDetailHeader
        title={t('title')}
        subtitle={t('subtitle')}
        onBack={goBackToMore}
        backAccessibilityLabel={t('back')}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomOffset + 24 }}
      >
        <View className="px-4 pt-3 gap-y-3">
          <View>
            <StyledText variant="semibold" className="text-ink-600 text-xs mb-2">
              {t('rangeLabel')}
            </StyledText>
            <View className="flex-row flex-wrap gap-2">
              {EXPORT_PRESET_MONTHS.map((n) => (
                <Pressable
                  key={n}
                  onPress={() => pickMode(n)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: mode === n }}
                  className={chipClass(mode === n)}
                >
                  <StyledText
                    variant="semibold"
                    className={`text-sm ${mode === n ? 'text-paper-50' : 'text-ink-700'}`}
                  >
                    {t('lastMonths', { count: n })}
                  </StyledText>
                </Pressable>
              ))}
              <Pressable
                onPress={() => pickMode('custom')}
                accessibilityRole="button"
                accessibilityState={{ selected: mode === 'custom' }}
                className={chipClass(mode === 'custom')}
              >
                <StyledText
                  variant="semibold"
                  className={`text-sm ${mode === 'custom' ? 'text-paper-50' : 'text-ink-700'}`}
                >
                  {t('custom')}
                </StyledText>
              </Pressable>
            </View>
          </View>

          {mode === 'custom' ? (
            <View className="rounded-2xl border border-paper-300 bg-paper-50 px-3 py-2">
              <MonthStepper
                label={t('from')}
                value={custom.start}
                canNext={custom.start < cur}
                onStep={(d) => setCustom(stepRange(custom, 'start', d))}
              />
              <MonthStepper
                label={t('to')}
                value={custom.end}
                canNext={custom.end < cur}
                onStep={(d) => setCustom(stepRange(custom, 'end', d))}
              />
            </View>
          ) : null}

          {isLoading ? (
            <View className="py-12 items-center">
              <ActivityIndicator color="#623418" />
            </View>
          ) : isError || !rows ? (
            <View className="py-12 items-center">
              <StyledText variant="medium" className="text-ink-700 mb-3">
                {t('loadFailed')}
              </StyledText>
              <Pressable
                onPress={() => refetch()}
                accessibilityRole="button"
                className="px-4 py-3 rounded-xl bg-paper-50 border border-paper-300 active:opacity-70"
              >
                <StyledText variant="semibold" className="text-ink-900">
                  {t('retry')}
                </StyledText>
              </Pressable>
            </View>
          ) : (
            <>
              <SettingsSection title={`${t('colMonth')} / ${t('colTotal')}`}>
                {rows.map((r) => (
                  <View
                    key={r.month}
                    accessible
                    accessibilityLabel={`${monthLabel(r.month)}, ${formatPesos(r.total)}, ${r.count} ${t('colCount')}`}
                    className="flex-row items-center px-4 py-3"
                  >
                    <View className="flex-1">
                      <StyledText variant="semibold" className="text-base text-ink-900">
                        {monthLabel(r.month)}
                      </StyledText>
                      <StyledText variant="regular" className="text-xs text-ink-600">
                        {r.count} {t('colCount')}
                        {r.month === cur ? ` · ${t('partialTag')}` : ''}
                      </StyledText>
                    </View>
                    <StyledText variant="semibold" className="text-base text-ink-900">
                      {formatPesos(r.total)}
                    </StyledText>
                  </View>
                ))}
                <View className="flex-row items-center px-4 py-3 border-t border-paper-300">
                  <StyledText variant="extrabold" className="flex-1 text-base text-ink-900">
                    {t('total')} · {count} {t('colCount')}
                  </StyledText>
                  <StyledText variant="extrabold" className="text-base text-ink-900">
                    {formatPesos(total)}
                  </StyledText>
                </View>
              </SettingsSection>

              {count === 0 ? (
                <StyledText variant="medium" className="text-ink-700 text-sm px-1">
                  {t('noSales')}
                </StyledText>
              ) : null}
              <StyledText variant="regular" className="text-ink-600 text-xs px-1">
                {t('excludedNote')}
              </StyledText>
              <StyledText variant="regular" className="text-ink-600 text-xs px-1">
                {t('permitsNote')}
              </StyledText>

              <Pressable
                onPress={onShare}
                disabled={share.isPending}
                accessibilityRole="button"
                style={{ minHeight: 48 }}
                className="rounded-xl bg-persimmon-600 items-center justify-center active:opacity-80"
              >
                <StyledText variant="extrabold" className="text-paper-50 text-base">
                  {share.isPending ? t('sharing') : t('share')}
                </StyledText>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

export default withProf(SalesExport, 'settings/sales-export');

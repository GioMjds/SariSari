import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { useTabBarBottomOffset } from '@/components/layout';
import { SariMascot } from '@/components/mascot';
import { goBackToMore, MoreDetailHeader } from '@/components/more';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusPill } from '@/components/ui/StatusPill';
import { groupPermits, permitStatus } from '@/database/storePermits';
import { useStorePermits } from '@/hooks/useStorePermits';
import { formatLong, todayIso } from '@/lib/calendar';
import { daysUntilExpiry } from '@/lib/expiry';
import {
  loadPermitsGuideDismissed,
  setPermitsGuideDismissed,
} from '@/lib/permitsGuideStorage';
import type { PermitStatus, StorePermit } from '@/types/storePermits.types';
import { withProf } from '@/utils/perf';

const PRESETS = [
  { key: 'dti', label: 'presetDti' },
  { key: 'barangay', label: 'presetBarangay' },
  { key: 'mayor', label: 'presetMayor' },
  { key: 'bir', label: 'presetBir' },
  { key: 'sanitary', label: 'presetSanitary' },
  { key: 'fire', label: 'presetFire' },
] as const;

const STATUS_VARIANT = {
  no_expiry: 'neutral',
  ok: 'success',
  expiring: 'warning',
  expired: 'danger',
} as const satisfies Record<PermitStatus, string>;

// Icon tints matching the StatusPill text tokens, so tone never relies on color alone.
const TONE = {
  danger: { bg: 'bg-semantic-danger-50', text: 'text-semantic-danger', icon: '#C13030' },
  warning: { bg: 'bg-semantic-warning-50', text: 'text-semantic-warning-700', icon: '#8F5A0A' },
  ok: { bg: 'bg-sage-50', text: 'text-sage-700', icon: '#2C4413' },
  neutral: { bg: 'bg-ink-100', text: 'text-ink-700', icon: '#564E45' },
} as const;

const MUTED_ICON = '#564E45';
const CHEVRON = '#A89F90';

const openForm = (params: { id?: string; preset?: string } = {}) =>
  router.push({ pathname: '/settings/permit-form', params } as unknown as Href);

function GuideCard({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useTranslation('permits');
  const steps = ['guideStep1', 'guideStep2', 'guideStep3'] as const;
  return (
    <View className="rounded-2xl border border-paper-300 bg-paper-50 p-4">
      <View className="flex-row items-center mb-3">
        <Ionicons name="information-circle-outline" size={20} color="#A1370C" />
        <StyledText
          variant="extrabold"
          accessibilityRole="header"
          className="ml-2 text-ink-900 text-base"
        >
          {t('guideTitle')}
        </StyledText>
      </View>
      {steps.map((key, i) => (
        <View key={key} className="flex-row mb-2.5">
          <View className="mr-3 h-6 w-6 items-center justify-center rounded-full bg-persimmon-50">
            <StyledText variant="extrabold" className="text-persimmon-700 text-xs">
              {i + 1}
            </StyledText>
          </View>
          <StyledText variant="medium" className="flex-1 text-ink-800 text-sm leading-5">
            {t(key)}
          </StyledText>
        </View>
      ))}
      <Pressable
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel={t('guideDismissA11y')}
        className="mt-1 min-h-[44px] rounded-xl border border-ink-200 bg-paper-50 items-center justify-center active:bg-paper-100"
      >
        <StyledText variant="semibold" className="text-ink-900 text-sm">
          {t('guideDismiss')}
        </StyledText>
      </Pressable>
    </View>
  );
}

function SummaryCard({
  attention,
  expired,
  ok,
  noExpiry,
}: {
  attention: number;
  expired: number;
  ok: number;
  noExpiry: number;
}) {
  const { t } = useTranslation('permits');
  const tone =
    attention > 0
      ? expired > 0
        ? TONE.danger
        : TONE.warning
      : ok === 0
        ? TONE.neutral
        : TONE.ok;
  const icon =
    attention > 0 ? 'alert-circle' : ok === 0 ? 'calendar-outline' : 'checkmark-circle';
  const title =
    attention > 0
      ? t('summaryAttention', { count: attention })
      : ok === 0
        ? t('summaryNoDates')
        : t('summaryAllGood');
  const hint =
    attention > 0
      ? expired > 0
        ? t('summaryExpired', { count: expired })
        : t('summaryExpiringOnly')
      : ok === 0
        ? t('summaryNoDatesHint')
        : t('summaryAllGoodHint');

  const stats = [
    { label: t('countAttention'), value: attention, tone: attention > 0 ? tone : TONE.neutral },
    { label: t('countOk'), value: ok, tone: TONE.ok },
    { label: t('countNoExpiry'), value: noExpiry, tone: TONE.neutral },
  ];

  return (
    <View
      accessible
      accessibilityLabel={`${title}. ${hint}. ${stats
        .map((s) => `${s.label}: ${s.value}`)
        .join(', ')}`}
      className="rounded-2xl border border-paper-300 bg-paper-50 p-4"
    >
      <View className="flex-row items-start">
        <View className={`mr-3 h-10 w-10 items-center justify-center rounded-full ${tone.bg}`}>
          <Ionicons name={icon} size={22} color={tone.icon} />
        </View>
        <View className="flex-1">
          <StyledText variant="extrabold" className={`text-base ${tone.text}`}>
            {title}
          </StyledText>
          <StyledText variant="regular" className="mt-0.5 text-sm text-ink-600 leading-5">
            {hint}
          </StyledText>
        </View>
      </View>
      <View className="mt-4 flex-row border-t border-paper-300 pt-3">
        {stats.map((s, i) => (
          <View
            key={s.label}
            className={`flex-1 ${i > 0 ? 'border-l border-paper-300 pl-3' : ''}`}
          >
            <StyledText
              variant="extrabold"
              className={`text-2xl ${s.value > 0 ? s.tone.text : 'text-ink-400'}`}
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {s.value}
            </StyledText>
            <StyledText variant="medium" className="text-xs text-ink-600">
              {s.label}
            </StyledText>
          </View>
        ))}
      </View>
    </View>
  );
}

function PermitCard({ permit }: { permit: StorePermit }) {
  const { t } = useTranslation('permits');
  const status = permitStatus(permit.expiresOn, permit.remindDaysBefore, todayIso());
  const days = permit.expiresOn ? daysUntilExpiry(permit.expiresOn) : null;
  const date = permit.expiresOn ? (formatLong(permit.expiresOn) ?? permit.expiresOn) : null;

  const pillText =
    status === 'expired' && days !== null
      ? t('statusExpired', { count: -days })
      : status === 'expiring' && days !== null
        ? t('statusExpiring', { count: days })
        : status === 'ok'
          ? t('sectionOk')
          : t('statusNoExpiry');

  const dateLine = date
    ? status === 'expired'
      ? t('expiredOn', { date })
      : t('expiresOn', { date })
    : t('noExpiryHint');
  const reminderLine = date
    ? permit.remindDaysBefore === 0
      ? t('reminderSameDay')
      : t('reminderLine', { count: permit.remindDaysBefore })
    : null;
  const number = permit.permitNumber
    ? t('numberPrefix', { number: permit.permitNumber })
    : null;

  return (
    <Pressable
      onPress={() => openForm({ id: permit.id })}
      accessibilityRole="button"
      accessibilityLabel={[permit.name, number, pillText, dateLine, reminderLine]
        .filter(Boolean)
        .join('. ')}
      accessibilityHint={t('rowHint')}
      className="flex-row rounded-2xl border border-paper-300 bg-paper-50 p-3 active:bg-paper-100"
    >
      {permit.photoPath ? (
        <Image
          source={{ uri: new File(Paths.document, permit.photoPath).uri }}
          accessibilityIgnoresInvertColors
          className="mr-3 h-16 w-14 rounded-lg bg-paper-100"
          resizeMode="cover"
        />
      ) : (
        <View className="mr-3 h-16 w-14 items-center justify-center rounded-lg border border-dashed border-ink-200 bg-paper-100">
          <Ionicons name="document-text-outline" size={22} color={MUTED_ICON} />
          <StyledText variant="medium" className="mt-0.5 text-[11px] text-ink-500">
            {t('noPhoto')}
          </StyledText>
        </View>
      )}

      <View className="flex-1 mr-1">
        <StyledText variant="semibold" className="text-base text-ink-900 leading-5">
          {permit.name}
        </StyledText>
        {number ? (
          <StyledText
            variant="regular"
            className="mt-0.5 text-xs text-ink-600"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {number}
          </StyledText>
        ) : null}
        <View className="mt-2 flex-row">
          <StatusPill variant={STATUS_VARIANT[status]} size="sm" dot>
            {pillText}
          </StatusPill>
        </View>
        <View className="mt-2 flex-row items-center">
          <Ionicons
            name={date ? 'calendar-outline' : 'add-circle-outline'}
            size={14}
            color={date ? MUTED_ICON : '#A1370C'}
          />
          <StyledText
            variant={date ? 'regular' : 'semibold'}
            className={`ml-1.5 flex-1 text-xs ${date ? 'text-ink-700' : 'text-persimmon-700'}`}
          >
            {dateLine}
          </StyledText>
        </View>
        {reminderLine ? (
          <View className="mt-1 flex-row items-center">
            <Ionicons name="notifications-outline" size={14} color={MUTED_ICON} />
            <StyledText variant="regular" className="ml-1.5 flex-1 text-xs text-ink-600">
              {reminderLine}
            </StyledText>
          </View>
        ) : null}
      </View>
      <View className="justify-center">
        <Ionicons name="chevron-forward" size={18} color={CHEVRON} />
      </View>
    </Pressable>
  );
}

function Section({ title, permits }: { title: string; permits: StorePermit[] }) {
  if (permits.length === 0) return null;
  return (
    <View className="gap-y-2">
      <StyledText
        variant="semibold"
        accessibilityRole="header"
        className="px-1 text-sm text-ink-700"
      >
        {title} · {permits.length}
      </StyledText>
      {permits.map((p) => (
        <PermitCard key={p.id} permit={p} />
      ))}
    </View>
  );
}

function LoadingCards() {
  const { t } = useTranslation('permits');
  return (
    <View accessible accessibilityLabel={t('loading')} className="gap-y-3">
      <Skeleton width="100%" height={128} borderRadius={16} />
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          className="flex-row rounded-2xl border border-paper-300 bg-paper-50 p-3"
        >
          <Skeleton width={56} height={64} borderRadius={8} />
          <View className="ml-3 flex-1 gap-y-2">
            <Skeleton width="70%" height={16} />
            <Skeleton width="40%" height={12} />
            <Skeleton width="50%" height={20} borderRadius={10} />
          </View>
        </View>
      ))}
    </View>
  );
}

function Permits() {
  const { t } = useTranslation('permits');
  const bottomOffset = useTabBarBottomOffset();
  const { data: permits, isLoading, isError, refetch } = useStorePermits();
  // null until the saved flag is read, so the guide never flashes for a returning owner.
  const [guideDismissed, setGuideDismissed] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void loadPermitsGuideDismissed().then((v) => {
      if (active) setGuideDismissed(v);
    });
    return () => {
      active = false;
    };
  }, []);

  const setGuide = (dismissed: boolean) => {
    setGuideDismissed(dismissed);
    void setPermitsGuideDismissed(dismissed);
  };

  const list = permits ?? [];
  const groups = groupPermits(list, todayIso());
  const taken = new Set(list.map((p) => p.name.trim().toLowerCase()));
  const presets = PRESETS.filter((p) => !taken.has(t(p.label).toLowerCase()));
  const ready = !isLoading && !isError;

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
        <View className="w-full max-w-[640px] self-center px-4 pt-3 gap-y-5">
          {guideDismissed === false ? (
            <GuideCard onDismiss={() => setGuide(true)} />
          ) : null}

          {isLoading ? (
            <LoadingCards />
          ) : isError ? (
            <View className="items-center rounded-2xl border border-paper-300 bg-paper-50 px-4 py-8">
              <SariMascot state="error" size={96} animated={false} />
              <StyledText
                variant="semibold"
                accessibilityRole="alert"
                className="mt-3 mb-3 text-ink-900"
              >
                {t('loadFailed')}
              </StyledText>
              <Pressable
                onPress={() => refetch()}
                accessibilityRole="button"
                className="min-h-[44px] px-5 rounded-xl border border-ink-200 bg-paper-50 items-center justify-center active:bg-paper-100"
              >
                <StyledText variant="semibold" className="text-ink-900">
                  {t('retry')}
                </StyledText>
              </Pressable>
            </View>
          ) : list.length === 0 ? (
            <View className="items-center px-4 pt-4">
              <SariMascot state="empty" size={112} />
              <StyledText variant="extrabold" className="mt-3 text-lg text-ink-900">
                {t('empty')}
              </StyledText>
              <StyledText
                variant="regular"
                className="mt-1 text-sm text-ink-600 text-center leading-5"
              >
                {t('emptyHint')}
              </StyledText>
            </View>
          ) : (
            <>
              <SummaryCard
                attention={groups.attention.length}
                expired={groups.expiredCount}
                ok={groups.ok.length}
                noExpiry={groups.noExpiry.length}
              />
              <Section title={t('sectionAttention')} permits={groups.attention} />
              <Section title={t('sectionOk')} permits={groups.ok} />
              <Section title={t('sectionNoExpiry')} permits={groups.noExpiry} />
            </>
          )}

          {ready ? (
            <View className="gap-y-3">
              <Pressable
                onPress={() => openForm()}
                accessibilityRole="button"
                className="min-h-[48px] flex-row rounded-xl bg-persimmon-600 items-center justify-center active:bg-persimmon-700"
              >
                <Ionicons name="add" size={20} color="#FAFAF7" />
                <StyledText variant="extrabold" className="ml-1.5 text-paper-50 text-base">
                  {t('add')}
                </StyledText>
              </Pressable>

              {presets.length > 0 ? (
                <View className="rounded-2xl border border-dashed border-ink-300 p-4">
                  <StyledText
                    variant="semibold"
                    accessibilityRole="header"
                    className="text-sm text-ink-900"
                  >
                    {t('presetsLabel')}
                  </StyledText>
                  <StyledText
                    variant="regular"
                    className="mt-0.5 mb-3 text-xs text-ink-600 leading-4"
                  >
                    {t('presetsHint')}
                  </StyledText>
                  <View className="flex-row flex-wrap gap-2">
                    {presets.map((p) => (
                      <Pressable
                        key={p.key}
                        onPress={() => openForm({ preset: p.key })}
                        accessibilityRole="button"
                        accessibilityLabel={`${t('add')}: ${t(p.label)}`}
                        className="min-h-[44px] flex-row px-3.5 rounded-full border border-ink-200 bg-paper-50 items-center justify-center active:bg-paper-100"
                      >
                        <Ionicons name="add" size={16} color="#A1370C" />
                        <StyledText variant="semibold" className="ml-1 text-sm text-ink-800">
                          {t(p.label)}
                        </StyledText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}

          {guideDismissed === true ? (
            <Pressable
              onPress={() => setGuide(false)}
              accessibilityRole="button"
              className="min-h-[44px] flex-row items-center justify-center"
            >
              <Ionicons name="help-circle-outline" size={16} color="#A1370C" />
              <StyledText variant="semibold" className="ml-1.5 text-persimmon-700 text-sm">
                {t('guideShow')}
              </StyledText>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

export default withProf(Permits, 'settings/permits');

import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { File, Paths } from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { useTabBarBottomOffset } from '@/components/layout';
import { goBackToMore, MoreDetailHeader } from '@/components/more';
import { StatusPill } from '@/components/ui/StatusPill';
import { permitStatus } from '@/database/storePermits';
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

const openForm = (params: { id?: string; preset?: string } = {}) =>
  router.push({ pathname: '/settings/permit-form', params } as unknown as Href);

function GuideCard({ onDismiss }: { onDismiss: () => void }) {
  const { t } = useTranslation('permits');
  const steps = ['guideStep1', 'guideStep2', 'guideStep3'] as const;
  return (
    <View className="rounded-2xl border border-paper-300 bg-paper-50 p-4">
      <StyledText variant="extrabold" className="text-ink-900 text-base mb-2">
        {t('guideTitle')}
      </StyledText>
      {steps.map((key, i) => (
        <View key={key} className="flex-row mb-2">
          <StyledText variant="extrabold" className="text-persimmon-700 w-6">
            {i + 1}.
          </StyledText>
          <StyledText variant="medium" className="flex-1 text-ink-800 text-sm">
            {t(key)}
          </StyledText>
        </View>
      ))}
      <Pressable
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel={t('guideDismissA11y')}
        className="mt-1 min-h-[44px] rounded-xl bg-ink-900 items-center justify-center active:opacity-80"
      >
        <StyledText variant="extrabold" className="text-paper-50 text-sm">
          {t('guideDismiss')}
        </StyledText>
      </Pressable>
    </View>
  );
}

function PermitRow({ permit }: { permit: StorePermit }) {
  const { t } = useTranslation('permits');
  const status = permitStatus(
    permit.expiresOn,
    permit.remindDaysBefore,
    todayIso(),
  );
  const days = permit.expiresOn ? daysUntilExpiry(permit.expiresOn) : null;

  const statusText =
    status === 'no_expiry' || days === null
      ? t('statusNoExpiry')
      : status === 'expired'
        ? t('statusExpired', { count: -days })
        : status === 'expiring'
          ? t('statusExpiring', { count: days })
          : t('statusValid', { date: formatLong(permit.expiresOn ?? '') ?? permit.expiresOn });

  const subtitle = permit.permitNumber
    ? t('numberPrefix', { number: permit.permitNumber })
    : null;

  return (
    <Pressable
      onPress={() => openForm({ id: permit.id })}
      accessibilityRole="button"
      accessibilityLabel={`${permit.name}. ${statusText}`}
      accessibilityHint={t('rowHint')}
      style={{ minHeight: 64 }}
      className="flex-row items-center rounded-2xl border border-paper-300 bg-paper-50 px-4 py-3 active:opacity-80"
    >
      {permit.photoPath ? (
        <Image
          source={{ uri: new File(Paths.document, permit.photoPath).uri }}
          accessibilityIgnoresInvertColors
          className="mr-3 h-12 w-12 rounded-lg bg-paper-100"
        />
      ) : (
        <View className="mr-3 h-12 w-12 items-center justify-center rounded-lg bg-paper-100">
          <Ionicons name="document-text-outline" size={22} color="#564E45" />
        </View>
      )}
      <View className="flex-1 mr-2">
        <StyledText variant="semibold" className="text-base text-ink-900">
          {permit.name}
        </StyledText>
        {subtitle ? (
          <StyledText variant="regular" className="text-xs text-ink-600">
            {subtitle}
          </StyledText>
        ) : null}
        <View className="mt-1 flex-row">
          <StatusPill variant={STATUS_VARIANT[status]} size="sm" dot>
            {statusText}
          </StatusPill>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#A89F90" />
    </Pressable>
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
  const taken = new Set(list.map((p) => p.name.trim().toLowerCase()));
  const presets = PRESETS.filter(
    (p) => !taken.has(t(p.label).toLowerCase()),
  );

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
          {guideDismissed === false ? (
            <GuideCard onDismiss={() => setGuide(true)} />
          ) : null}

          {isLoading ? (
            <View className="py-12 items-center">
              <ActivityIndicator color="#623418" />
            </View>
          ) : isError ? (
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
          ) : list.length === 0 ? (
            <View className="py-6 items-center">
              <StyledText variant="semibold" className="text-ink-900 mb-1">
                {t('empty')}
              </StyledText>
              <StyledText variant="regular" className="text-ink-600 text-center">
                {t('emptyHint')}
              </StyledText>
            </View>
          ) : (
            list.map((permit) => <PermitRow key={permit.id} permit={permit} />)
          )}

          {!isLoading && !isError && presets.length > 0 ? (
            <View>
              <StyledText variant="semibold" className="text-ink-600 text-xs mb-2">
                {t('presetsLabel')}
              </StyledText>
              <View className="flex-row flex-wrap gap-2">
                {presets.map((p) => (
                  <Pressable
                    key={p.key}
                    onPress={() => openForm({ preset: p.key })}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('add')}: ${t(p.label)}`}
                    className="min-h-[44px] px-4 rounded-full border border-ink-200 bg-paper-50 items-center justify-center active:bg-paper-100"
                  >
                    <StyledText variant="semibold" className="text-sm text-ink-700">
                      {t(p.label)}
                    </StyledText>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <Pressable
            onPress={() => openForm()}
            accessibilityRole="button"
            className="min-h-[48px] rounded-xl bg-cinnamon-500 items-center justify-center active:opacity-80"
          >
            <StyledText variant="extrabold" className="text-paper-50 text-base">
              {t('add')}
            </StyledText>
          </Pressable>

          {guideDismissed === true ? (
            <Pressable
              onPress={() => setGuide(false)}
              accessibilityRole="button"
              className="min-h-[44px] items-center justify-center"
            >
              <StyledText variant="semibold" className="text-persimmon-700 text-sm">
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

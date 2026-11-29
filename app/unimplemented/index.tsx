import type { ComponentProps } from 'react';
import { FontAwesome } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { MotiView } from 'moti';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { withProf } from '@/utils/perf';
import { StyledText } from '@/components/elements';
import { SariMascot } from '@/components/mascot';
import { getFeatureByRoute, type FeatureStatus } from '@/configs/features';

type SearchParams = {
  route?: string | string[];
  title?: string | string[];
  description?: string | string[];
};

type IconName = ComponentProps<typeof FontAwesome>['name'];

const ICON_SIZE = 14;
const MASCOT_SIZE = 190;

const COLORS = {
  statusBar: '#F7F6F2',
  onPrimary: '#FBF7EE',
  onSecondary: '#623418',
} as const;

const SHADOW_STYLE = {
  shadowColor: '#564E45',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.08,
  shadowRadius: 16,
  elevation: 3,
} as const;

const ENTRANCE_ANIMATION = {
  from: { opacity: 0, scale: 0.94, translateY: 16 },
  animate: { opacity: 1, scale: 1, translateY: 0 },
  transition: { type: 'timing' as const, duration: 400 },
};

const STATUS_LABEL_KEYS = {
  'in-progress': 'common:statusInProgress',
  testing: 'common:statusTesting',
  planned: 'common:statusPlanned',
} as const satisfies Record<FeatureStatus, string>;

function firstString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function StatusBadge({ label }: { label: string }) {
  return (
    <View className="flex-row items-center px-3.5 py-1.5 rounded-pill bg-persimmon-50 border border-persimmon-200 mb-4">
      <MotiView
        from={{ opacity: 0.4 }}
        animate={{ opacity: 1 }}
        transition={{ type: 'timing', duration: 800, loop: true }}
        className="w-2.5 h-2.5 rounded-full bg-persimmon-500 mr-2"
      />
      <StyledText variant="extrabold" className="text-xs text-persimmon-700">
        {label}
      </StyledText>
    </View>
  );
}

type ActionButtonProps = {
  onPress: () => void;
  icon: IconName;
  label: string;
  accessibilityLabel: string;
  accessibilityHint?: string;
  variant: 'primary' | 'secondary';
};

function ActionButton({
  onPress,
  icon,
  label,
  accessibilityLabel,
  accessibilityHint,
  variant,
}: ActionButtonProps) {
  const isPrimary = variant === 'primary';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      className={
        isPrimary
          ? 'bg-cinnamon-500 active:bg-cinnamon-600 min-h-[48px] px-6 py-3.5 rounded-2xl flex-row items-center justify-center w-full active:scale-[0.99]'
          : 'bg-paper-100 active:bg-paper-200 border border-ink-200 min-h-[48px] px-6 py-3.5 rounded-2xl flex-row items-center justify-center w-full active:scale-[0.99]'
      }
    >
      <FontAwesome
        name={icon}
        size={ICON_SIZE}
        color={isPrimary ? COLORS.onPrimary : COLORS.onSecondary}
        style={{ marginRight: 8 }}
      />
      <StyledText
        variant="extrabold"
        className={
          isPrimary ? 'text-paper-50 text-sm' : 'text-cinnamon-700 text-sm'
        }
      >
        {label}
      </StyledText>
    </Pressable>
  );
}

function UnimplementedScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<SearchParams>();

  const route = firstString(params.route) ?? '';
  const titleParam = firstString(params.title);
  const descriptionParam = firstString(params.description);

  const featureMeta = getFeatureByRoute(route);

  const displayTitle =
    titleParam ||
    featureMeta?.title ||
    t('common:featureInDevelopmentTitle', 'Feature Under Construction');

  const displayDescription =
    descriptionParam ||
    featureMeta?.description ||
    t(
      'common:featureInDevelopmentSub',
      "This screen is currently being built for SariSari. It's not broken, just getting ready for your store.",
    );

  const statusLabel = featureMeta
    ? t(STATUS_LABEL_KEYS[featureMeta.status])
    : t('common:statusComingSoon');

  const handleGoBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const handleGoHome = () => {
    router.replace('/');
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView className="flex-1 bg-paper-200" edges={['top', 'bottom']}>
        <StatusBar style="dark" backgroundColor={COLORS.statusBar} />

        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 20,
            paddingVertical: 24,
          }}
          showsVerticalScrollIndicator={false}
        >
          <MotiView
            {...ENTRANCE_ANIMATION}
            className="bg-paper-50 rounded-3xl p-6 border border-paper-300 items-center w-full"
            style={SHADOW_STYLE}
          >
            {/* Decorative mascot — hidden from screen readers, copy carries the meaning. */}
            <View className="items-center justify-center mb-4 relative">
              <View className="w-48 h-48 rounded-full bg-persimmon-500/10 absolute -top-1" />
              <SariMascot state="unimplemented" size={MASCOT_SIZE} />
            </View>

            <StatusBadge label={statusLabel} />

            <StyledText
              variant="black"
              className="text-2xl text-ink-900 text-center mb-2 leading-tight"
            >
              {displayTitle}
            </StyledText>

            <StyledText
              variant="regular"
              className="text-sm text-ink-600 text-center leading-6 mb-6 px-2"
            >
              {displayDescription}
            </StyledText>

            <View className="w-full gap-2.5">
              <ActionButton
                variant="primary"
                icon="arrow-left"
                label={t('common:goBackAction', 'Bumalik')}
                onPress={handleGoBack}
                accessibilityLabel={t(
                  'common:goBackToMain',
                  'Bumalik sa Huling Screen',
                )}
                accessibilityHint={t(
                  'common:goBackHint',
                  'Returns to previous screen',
                )}
              />
              <ActionButton
                variant="secondary"
                icon="home"
                label={t('common:goHomeAction', 'Pumunta sa Home')}
                onPress={handleGoHome}
                accessibilityLabel={t('common:goHomeAction', 'Pumunta sa Home')}
              />
            </View>
          </MotiView>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}

export default withProf(UnimplementedScreen, 'unimplemented/index');

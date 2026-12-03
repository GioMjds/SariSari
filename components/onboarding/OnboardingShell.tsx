import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  View,
  type ScrollView,
} from 'react-native';
import Animated from 'react-native-reanimated';
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
  useKeyboardState,
} from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import type { TargetRect } from '@/components/guides';
import { LegalConsentDialog } from '@/components/settings/legal';
import { stepIndex, type StepId } from '@/lib/onboardingFlow';
import { NameField } from './NameField';
import { ONBOARDING_COLORS } from './palette';
import { FinishStep } from './FinishStep';
import { PaymentStep } from './PaymentStep';
import { ProductStep } from './ProductStep';
import { RestockStep } from './RestockStep';
import { SaleStep } from './SaleStep';
import { UtangStep } from './UtangStep';
import { CONTENT_MAX, SariStage, STAGE_LAYOUT } from './SariStage';
import { Spotlight, useOnboardingTarget } from './Spotlight';
import {
  isHeroSubStep,
  lineFor,
  sariStateFor,
  TARGET,
  targetFor,
} from './stageScript';
import { StepTransition } from './StepTransition';
import { TopBar } from './TopBar';
import type { useOnboarding } from './useOnboarding';

// Primary button (60) plus the bar's top padding, so a focused field scrolls clear of it.
const ACTION_BAR_HEIGHT = 76;

type OnboardingShellProps = ReturnType<typeof useOnboarding>;

/**
 * Full-screen onboarding layout, edge to edge: top bar, Sari's stage, a work
 * area that scrolls on its own, and an action bar that rides above the keyboard.
 */
export function OnboardingShell(props: OnboardingShellProps) {
  const {
    state,
    saving,
    canGoOn,
    primary,
    primaryLabel,
    skip,
    moment,
    cheer,
    wave,
  } = props;
  const { t } = useTranslation('onboarding');
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardState((s) => s.isVisible);
  const index = state ? stepIndex(state.step) : 0;
  const previous = useRef(index);
  const direction: 1 | -1 = index >= previous.current ? 1 : -1;
  previous.current = index;
  const scrollRef = useRef<ScrollView>(null);
  const [landedStep, setLandedStep] = useState<StepId | null>(null);
  const [pointAt, setPointAt] = useState<TargetRect | null>(null);
  const step = state?.step;

  useEffect(() => setLandedStep(null), [step]);
  // Stable, so the memoized stage skips renders caused by typing.
  const onLanded = useCallback(() => setLandedStep(step ?? null), [step]);

  // Paint the page colour while progress loads, so the screen never flashes blank.
  if (!state)
    return (
      <View className="flex-1 bg-paper-200">
        <StatusBar style="dark" hidden />
      </View>
    );

  const showSkip = state.step !== 'welcome' && state.step !== 'finish';
  const hero = isHeroSubStep(state) && !keyboardOpen;
  const spotTarget = landedStep === state.step ? targetFor(state) : null;

  return (
    <View
      className="flex-1 items-center bg-paper-200"
      // The status bar is hidden; the inset still keeps content clear of a notch.
      style={{ paddingTop: Math.max(insets.top, 8) }}
    >
      <StatusBar style="dark" hidden />
      {/* One centred column, so tablets and wide windows keep phone-sized lines. */}
      <View className="w-full flex-1" style={{ maxWidth: CONTENT_MAX }}>
      <TopBar
        step={state.step}
        onSkip={showSkip ? skip : undefined}
        onBack={showSkip ? props.back : undefined}
      />
      <SariStage
        state={sariStateFor(state, moment)}
        line={lineFor(t, state, moment)}
        stepKey={index}
        mode={hero ? 'hero' : 'compact'}
        onLanded={onLanded}
        pointAt={spotTarget ? pointAt : null}
        cheer={cheer}
        onPress={state.step === 'welcome' ? wave : undefined}
      />
      <Animated.View layout={STAGE_LAYOUT} className="flex-1">
        <KeyboardAwareScrollView
          ref={scrollRef}
          className="flex-1"
          bottomOffset={ACTION_BAR_HEIGHT + 16}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 16,
            paddingTop: 8,
            // Keeps the last work-area button well clear of the action bar.
            paddingBottom: 24,
          }}
        >
          <Spotlight
            targetId={spotTarget}
            scrollRef={scrollRef}
            onTarget={setPointAt}
          >
            <StepTransition stepKey={index} direction={direction}>
              <WorkArea {...props} />
            </StepTransition>
          </Spotlight>
        </KeyboardAwareScrollView>
      </Animated.View>
      <KeyboardStickyView offset={{ opened: insets.bottom }}>
        <View
          className="border-t border-paper-300 bg-paper-200 px-4 pt-4"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <Pressable
            onPress={primary}
            disabled={!canGoOn}
            accessibilityRole="button"
            accessibilityLabel={primaryLabel}
            accessibilityState={{ disabled: !canGoOn, busy: saving }}
            style={{ minHeight: 60 }}
            className={`items-center justify-center rounded-lg px-4 py-4 ${
              canGoOn
                ? 'bg-persimmon-600 active:bg-persimmon-700'
                : 'bg-paper-400'
            }`}
          >
            {saving ? (
              <ActivityIndicator color={ONBOARDING_COLORS.onAction} />
            ) : (
              <StyledText
                variant="extrabold"
                className={`text-lg ${canGoOn ? 'text-paper-50' : 'text-ink-500'}`}
              >
                {primaryLabel}
              </StyledText>
            )}
          </Pressable>
        </View>
      </KeyboardStickyView>
      </View>
      <LegalConsentDialog
        visible={props.consentOpen}
        onAccept={props.acceptConsent}
        onClose={props.closeConsent}
      />
    </View>
  );
}

function WorkArea(props: OnboardingShellProps) {
  const { state, ownerError, primary, setStoreName, setOwnerName, fixedT } =
    props;
  const { t } = useTranslation('onboarding');
  const storeTarget = useOnboardingTarget(TARGET.storeName);
  if (!state) return null;

  if (state.step === 'welcome') {
    if (state.subStep !== 'askName') return null;
    return (
      <View {...storeTarget}>
        <NameField
          label={t('storeNameLabel')}
          hint={t('storeNameHint')}
          placeholder={fixedT('storeNamePlaceholder')}
          value={state.storeName}
          onChangeText={setStoreName}
          onSubmit={primary}
        />
      </View>
    );
  }

  if (state.step === 'product') {
    return (
      <ProductStep
        state={state}
        draft={props.draft}
        issue={props.issue}
        setDraftField={props.setDraftField}
        pickSample={props.pickSample}
        onSubmit={primary}
      />
    );
  }

  if (state.step === 'sale')
    return <SaleStep state={state} tapTile={props.tapTile} />;

  if (state.step === 'utang') {
    return (
      <UtangStep
        state={state}
        draft={props.draft}
        issue={props.issue}
        setDraftField={props.setDraftField}
        tapTile={props.tapTile}
        chooseMethod={props.chooseMethod}
        enableReminders={props.enableReminders}
        advanceHere={props.advanceHere}
        onSubmit={primary}
      />
    );
  }

  if (state.step === 'payment') {
    return (
      <PaymentStep
        state={state}
        draft={props.draft}
        issue={props.issue}
        setDraftField={props.setDraftField}
        advanceHere={props.advanceHere}
        onSubmit={primary}
      />
    );
  }

  if (state.step === 'restock') {
    return (
      <RestockStep
        state={state}
        draft={props.draft}
        issue={props.issue}
        setDraftField={props.setDraftField}
        advanceHere={props.advanceHere}
      />
    );
  }

  if (state.step === 'finish') {
    if (state.subStep !== 'ownerName')
      return (
        <FinishStep state={state} setKeepProducts={props.setKeepProducts} />
      );
    return (
      <NameField
        label={t('ownerNameLabel')}
        hint={t('ownerNameHint')}
        placeholder={t('ownerNamePlaceholder')}
        value={state.ownerName}
        onChangeText={setOwnerName}
        onSubmit={primary}
        error={ownerError ? t('ownerNameError') : undefined}
      />
    );
  }

  return null;
}

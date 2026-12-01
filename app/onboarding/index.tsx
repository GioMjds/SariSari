import { withProf } from '@/utils/perf';
import { StyledText } from '@/components/elements';
import { BeatScene } from '@/components/onboarding/BeatScene';
import { DayClock } from '@/components/onboarding/DayClock';
import { LanguageToggle } from '@/components/onboarding/LanguageToggle';
import { ONBOARDING_COLORS } from '@/components/onboarding/palette';
import { ProfileStep } from '@/components/onboarding/ProfileStep';
import { ReadyStep } from '@/components/onboarding/ReadyStep';
import { HomeCloseReplica } from '@/components/onboarding/replicas/HomeCloseReplica';
import { InventoryReplica } from '@/components/onboarding/replicas/InventoryReplica';
import { PosReplica } from '@/components/onboarding/replicas/PosReplica';
import { StepTransition } from '@/components/onboarding/StepTransition';
import { BEAT_COPY, BEAT_ORDER, type BeatId } from '@/constants/onboardingDay';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { markOnboardingComplete } from '@/lib';
import {
  createDaySeed,
  dayReducer,
  firstUnfinishedBeat,
  outcomeParams,
  scriptFor,
} from '@/lib/onboardingDay';
import {
  Step,
  TOTAL_STEPS,
  back,
  indexOf,
  next,
  skipToProfile,
  skipToReady,
} from '@/lib/onboardingStepMachine';
import { useToastStore } from '@/stores';
import { OnboardingProfile } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  BackHandler,
  TouchableOpacity,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

/** Delay between Show me taps when motion is allowed. */
const AUTOPLAY_STEP_MS = 400;

function OnboardingPage() {
  const [step, setStep] = useState<Step>({ kind: 'beat', beat: 'utang' });
  const [profile, setProfile] = useState<OnboardingProfile>({
    ownerName: '',
    storeName: '',
  });
  const [day, dispatch] = useReducer(dayReducer, undefined, createDaySeed);
  const [saving, setSaving] = useState<boolean>(false);
  const [submitAttempt, setSubmitAttempt] = useState(0);
  const [editingFromReady, setEditingFromReady] = useState(false);
  const [autoplayingBeat, setAutoplayingBeat] = useState<BeatId | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const router = useRouter();
  // Preview mode (opened from Settings) never saves, so real data stays intact.
  const { preview } = useLocalSearchParams<{ preview?: string }>();
  const isPreview = preview === '1';
  const addToast = useToastStore((state) => state.addToast);
  const reducedMotion = useReducedMotion();
  const { t } = useTranslation('onboarding');

  const currentIndex = indexOf(step);
  const previousIndex = useRef(currentIndex);
  const direction: 1 | -1 = currentIndex >= previousIndex.current ? 1 : -1;

  useEffect(() => {
    previousIndex.current = currentIndex;
  }, [currentIndex]);

  const beat = step.kind === 'beat' ? step.beat : null;
  const isProfile = step.kind === 'profile';
  const isReady = step.kind === 'ready';
  const isLastBeat = beat === BEAT_ORDER[BEAT_ORDER.length - 1];
  const beatLocked = beat !== null && !day.beatDone[beat];

  const isProfileComplete =
    profile.ownerName.trim().length > 0 && profile.storeName.trim().length > 0;

  const cancelAutoplay = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setAutoplayingBeat(null);
  }, []);

  useEffect(() => cancelAutoplay, [currentIndex, cancelAutoplay]);

  useEffect(() => {
    if (autoplayingBeat !== null && day.beatDone[autoplayingBeat]) {
      cancelAutoplay();
    }
  }, [day.beatDone, autoplayingBeat, cancelAutoplay]);

  const doneBefore = useRef(day.beatDone);
  useEffect(() => {
    for (const id of BEAT_ORDER) {
      if (day.beatDone[id] && !doneBefore.current[id]) {
        const message = t(BEAT_COPY[id].outcomeKey, outcomeParams(id, day));
        AccessibilityInfo.announceForAccessibility(message);
      }
    }
    doneBefore.current = day.beatDone;
  }, [day, t]);

  const handleShowMe = (target: BeatId) => {
    if (day.beatDone[target] || autoplayingBeat !== null) return;
    if (reducedMotion) {
      dispatch({ type: 'autoplay', beat: target });
      return;
    }
    setAutoplayingBeat(target);
    const script = scriptFor(target);
    script.forEach((action, i) => {
      timers.current.push(
        setTimeout(() => dispatch(action), AUTOPLAY_STEP_MS * (i + 1)),
      );
    });
    // Safety net: a stray tap mid-playback cannot leave the beat stuck.
    timers.current.push(
      setTimeout(
        () => {
          dispatch({ type: 'autoplay', beat: target });
          timers.current = [];
          setAutoplayingBeat(null);
        },
        AUTOPLAY_STEP_MS * (script.length + 1),
      ),
    );
  };

  const previousStep = useCallback((): Step => {
    if (step.kind === 'profile') {
      const pending = firstUnfinishedBeat(day);
      if (pending !== null) return { kind: 'beat', beat: pending };
    }
    return back(step);
  }, [step, day]);

  const handleBack = () => {
    if (saving) return;
    setStep(previousStep());
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (saving) return true;
        if (step.kind === 'profile' && editingFromReady) {
          setEditingFromReady(false);
          setStep(skipToReady());
          return true;
        }
        // First beat has nowhere to go back to: let the OS leave the flow.
        if (indexOf(step) === 0) return false;
        setStep(previousStep());
        return true;
      },
    );
    return () => subscription.remove();
  }, [step, saving, editingFromReady, previousStep]);

  const handleOpenStore = async () => {
    if (saving) return;
    const ownerName = profile.ownerName.trim();
    const storeName = profile.storeName.trim();
    if (!ownerName || !storeName) {
      addToast({
        message: t('toastMissingFields'),
        variant: 'danger',
        duration: 3500,
      });
      return;
    }

    if (isPreview) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      await markOnboardingComplete({ ownerName, storeName });
      addToast({
        message: t('toastWelcome'),
        variant: 'success',
        duration: 1800,
      });
      router.replace('/home');
    } catch {
      addToast({
        message: t('toastSaveFailed'),
        variant: 'danger',
        duration: 4000,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleNext = () => {
    if (isProfile && !isProfileComplete) {
      setSubmitAttempt((n) => n + 1);
      return;
    }
    if (isProfile && editingFromReady) {
      setEditingFromReady(false);
      setStep(skipToReady());
      return;
    }
    if (beatLocked) return;
    setStep(next(step));
  };
  // Names are required, so skipping the demo lands on the profile step.
  const handleSkip = () => setStep(skipToProfile());
  const handleEditProfile = () => {
    if (saving) return;
    setEditingFromReady(true);
    setStep({ kind: 'profile' });
  };

  const showSkip = beat !== null;

  const primaryLabel = isReady
    ? t('readyCta')
    : isProfile
      ? t('profileCta')
      : isLastBeat
        ? t('finishDay')
        : t('next');
  const primaryDisabled = saving || beatLocked;

  const timeLabel =
    beat !== null
      ? t(BEAT_COPY[beat].clockKey)
      : t('clockClosed');

  return (
    <SafeAreaView className="flex-1 bg-background">
      <StatusBar style="dark" backgroundColor={ONBOARDING_COLORS.page} />

      <View className="px-6 pt-4 gap-3 w-full max-w-[560px] self-center">
        <View className="items-end">
          <LanguageToggle />
        </View>
        <DayClock
          currentIndex={currentIndex}
          totalSteps={TOTAL_STEPS}
          timeLabel={timeLabel}
          counterText={t('progressCount', {
            current: currentIndex + 1,
            total: TOTAL_STEPS,
          })}
          label={t('clockA11y', {
            time: timeLabel,
            current: currentIndex + 1,
            total: TOTAL_STEPS,
          })}
        />
      </View>

      <View className="flex-1">
        <StepTransition stepKey={currentIndex} direction={direction}>
          <KeyboardAwareScrollView
            bottomOffset={24}
            className="flex-1"
            contentContainerStyle={{
              width: '100%',
              maxWidth: 560,
              alignSelf: 'center',
              paddingHorizontal: 24,
              paddingTop: 20,
              paddingBottom: 16,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {isProfile && (
              <ProfileStep
                profile={profile}
                onChange={setProfile}
                submitAttempt={submitAttempt}
                onSubmit={handleNext}
              />
            )}
            {beat !== null && (
              <BeatScene
                beat={beat}
                state={day}
                storeName={profile.storeName.trim()}
                autoplaying={autoplayingBeat === beat}
                onShowMe={() => handleShowMe(beat)}
              >
                {beat === 'utang' ? (
                  <PosReplica state={day} dispatch={dispatch} />
                ) : beat === 'restock' ? (
                  <InventoryReplica state={day} dispatch={dispatch} />
                ) : (
                  <HomeCloseReplica state={day} dispatch={dispatch} />
                )}
              </BeatScene>
            )}
            {isReady && (
              <ReadyStep
                profile={profile}
                saving={saving}
                onEditProfile={handleEditProfile}
              />
            )}
          </KeyboardAwareScrollView>
        </StepTransition>
      </View>

      <View className="px-6 pb-4 pt-2 w-full max-w-[560px] self-center">
        <View className="flex-row gap-3 items-center">
          {isProfile && editingFromReady ? null : (
            <TouchableOpacity
              onPress={handleBack}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel={t('backA11y')}
              accessibilityState={{ disabled: saving }}
              className={`h-[52px] w-[52px] items-center justify-center rounded-md border border-paper-400 bg-paper-50 press-scale active:bg-paper-100 ${
                saving ? 'opacity-50' : ''
              }`}
            >
              <Ionicons
                name="chevron-back"
                size={22}
                color={ONBOARDING_COLORS.action}
              />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={isReady ? () => handleOpenStore() : handleNext}
            disabled={primaryDisabled}
            accessibilityRole="button"
            accessibilityLabel={primaryLabel}
            accessibilityHint={beatLocked ? t('continueLockedHint') : undefined}
            accessibilityState={{ disabled: primaryDisabled, busy: saving }}
            className={`flex-1 min-h-[52px] flex-row items-center justify-center gap-2 rounded-md px-4 press-scale ${
              beatLocked
                ? 'bg-paper-300'
                : 'bg-persimmon-600 active:bg-persimmon-700'
            }`}
          >
            {saving ? (
              <ActivityIndicator color={ONBOARDING_COLORS.onAction} />
            ) : (
              <>
                <StyledText
                  variant="extrabold"
                  className={`text-base ${beatLocked ? 'text-ink-500' : 'text-paper-50'}`}
                >
                  {primaryLabel}
                </StyledText>
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={
                    beatLocked
                      ? ONBOARDING_COLORS.muted
                      : ONBOARDING_COLORS.onAction
                  }
                />
              </>
            )}
          </TouchableOpacity>
        </View>

        {showSkip ? (
          <TouchableOpacity
            onPress={handleSkip}
            accessibilityRole="button"
            accessibilityLabel={t('skipA11y')}
            className="mt-1 min-h-[48px] items-center justify-center active:opacity-70"
          >
            <StyledText
              variant="semibold"
              className="text-persimmon-700 text-sm"
            >
              {t('skipTour')}
            </StyledText>
          </TouchableOpacity>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

export default withProf(OnboardingPage, 'onboarding/index');

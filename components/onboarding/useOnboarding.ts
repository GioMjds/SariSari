import { useEffect, useReducer, useRef, useState } from 'react';
import { BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  flowReducer,
  stepDone,
  SUB_STEPS,
  type FlowAction,
  type OnboardingFlowState,
} from '@/lib/onboardingFlow';
import { startOnboarding } from '@/lib/onboardingStart';
import {
  clearOnboardingProgress,
  markOnboardingComplete,
  saveOnboardingProgress,
} from '@/lib/onboardingStorage';
import { useToastStore } from '@/stores';

type Action = { type: 'load'; state: OnboardingFlowState } | FlowAction;

const reducer = (state: OnboardingFlowState | null, action: Action) =>
  action.type === 'load' ? action.state : state && flowReducer(state, action);

/**
 * Drives the onboarding screen: loads or resumes the run, saves progress,
 * handles hardware back, and finishes the run. A preview run (from Settings)
 * never reads or writes progress and never marks onboarding complete.
 */
export function useOnboarding() {
  const router = useRouter();
  const { preview } = useLocalSearchParams<{ preview?: string }>();
  const isPreview = preview === '1';
  const addToast = useToastStore((s) => s.addToast);
  const { t } = useTranslation('onboarding');

  const [state, dispatch] = useReducer(reducer, null);
  const [saving, setSaving] = useState(false);
  const [ownerError, setOwnerError] = useState(false);
  const latest = useRef(state);
  latest.current = state;

  useEffect(() => {
    let alive = true;
    startOnboarding(isPreview).then((s) => {
      if (alive) dispatch({ type: 'load', state: s });
    });
    return () => {
      alive = false;
    };
  }, [isPreview]);

  // Save when the owner moves or practices; typing a name alone does not write each keystroke.
  useEffect(() => {
    if (latest.current && !isPreview) saveOnboardingProgress(latest.current);
  }, [state?.step, state?.subStep, state?.sandbox, isPreview]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const s = latest.current;
      // The first screen has nowhere to go back to: let the OS leave the flow.
      if (!s || s.step === 'welcome') return false;
      dispatch({ type: 'back' });
      return true;
    });
    return () => sub.remove();
  }, []);

  // A ref, not state: a fast double tap must not save and navigate twice.
  const finishing = useRef(false);
  const finish = async (s: OnboardingFlowState) => {
    if (finishing.current) return;
    if (isPreview) {
      router.back();
      return;
    }
    finishing.current = true;
    setSaving(true);
    try {
      await markOnboardingComplete({
        ownerName: s.ownerName.trim(),
        storeName: s.storeName.trim(),
      });
      await clearOnboardingProgress();
      dispatch({ type: 'complete' });
      addToast({ message: t('toastWelcome'), variant: 'success', duration: 1800 });
      router.replace('/home');
    } catch {
      addToast({ message: t('toastSaveFailed'), variant: 'danger', duration: 4000 });
      finishing.current = false;
      setSaving(false);
    }
  };

  const subs: readonly string[] = state ? SUB_STEPS[state.step] : [];
  const atLast = !!state && subs.indexOf(state.subStep) === subs.length - 1;
  const canGoOn =
    !!state && !saving && (!atLast || state.step === 'finish' || stepDone(state.step, state.sandbox));

  const primary = () => {
    if (!state || !canGoOn) return;
    // The owner name is the only required field: owner sign-in depends on it.
    const needsOwner = state.step === 'finish' && (state.subStep === 'ownerName' || atLast);
    if (needsOwner && !state.ownerName.trim()) {
      setOwnerError(true);
      return;
    }
    if (state.step === 'finish' && atLast) finish(state);
    else dispatch({ type: 'advance', from: state });
  };

  const primaryLabel = !state
    ? ''
    : atLast && state.step === 'welcome'
      ? t('start')
      : atLast && state.step === 'finish'
        ? t('openStore')
        : t('next');

  return {
    state,
    saving,
    ownerError,
    canGoOn,
    primary,
    primaryLabel,
    skip: () => dispatch({ type: 'skip' }),
    setStoreName: (name: string) => dispatch({ type: 'setStoreName', name }),
    setOwnerName: (name: string) => {
      setOwnerError(false);
      dispatch({ type: 'setOwnerName', name });
    },
  };
}

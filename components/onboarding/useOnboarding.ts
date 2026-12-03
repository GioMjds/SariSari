import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import i18n from '@/lib/i18n';
import {
  flowReducer,
  stepDone,
  SUB_STEPS,
  type FlowAction,
  type OnboardingFlowState,
} from '@/lib/onboardingFlow';
import { requestNotificationPermissions } from '@/lib/notifications';
import { startOnboarding } from '@/lib/onboardingStart';
import {
  clearOnboardingProgress,
  markOnboardingComplete,
  saveOnboardingProgress,
} from '@/lib/onboardingStorage';
import { useToastStore } from '@/stores';
import { PRACTICE_SAMPLE_PRODUCTS, type PracticeSampleKey } from '@/constants';
import {
  EMPTY_DRAFT,
  primaryAction,
  tileAction,
  type Draft,
  type Issue,
} from './practiceStep';
import type { Moment } from './stageScript';

// How long Sari holds a reaction pose and line before she returns to the guide.
const MOMENT_MS = 2600;

type Action = { type: 'load'; state: OnboardingFlowState } | FlowAction;

function reducer(
  state: OnboardingFlowState | null,
  action: Action,
): OnboardingFlowState | null {
  if (action.type === 'load') return action.state;
  return state ? flowReducer(state, action) : state;
}

const isLastSubStep = (state: OnboardingFlowState): boolean => {
  const subs = SUB_STEPS[state.step];
  const lastSubStep = subs.at(-1);
  return lastSubStep === undefined || state.subStep === lastSubStep;
};

const canAdvance = (
  state: OnboardingFlowState,
  saving: boolean,
  atLast: boolean,
): boolean =>
  !saving &&
  (!atLast || state.step === 'finish' || stepDone(state.step, state.sandbox));

const requiresOwnerName = (
  state: OnboardingFlowState,
  atLast: boolean,
): boolean =>
  state.step === 'finish' && (state.subStep === 'ownerName' || atLast);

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
  // Practice form text (Screens 2, 4 and 5). Not saved with progress: a run resumed mid-form re-asks the fields in order.
  const [draft, setDraft] = useState<Draft>(() => ({
    ...EMPTY_DRAFT,
    customer: t('customerDefault'),
  }));
  // The field the owner got wrong stays marked until they edit it or move on.
  const [issue, setIssue] = useState<Issue | null>(null);
  // A reaction (refused field, tap on Sari) that replaces Sari's pose and line for a beat.
  const [moment, setMoment] = useState<Moment | null>(null);
  // Bumped on each correct action; Sari hops once per change.
  const [cheer, setCheer] = useState(0);

  const alive = useRef(true); // guards setState after unmount
  const hydrated = useRef(false); // skips the redundant save right after load
  const finishing = useRef(false); // fast double-tap guard
  const latest = useRef<OnboardingFlowState | null>(null);

  useEffect(() => {
    latest.current = state;
  }, [state]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    startOnboarding(isPreview)
      .then((loaded) => {
        if (!cancelled) dispatch({ type: 'load', state: loaded });
      })
      .catch(() => {
        if (cancelled) return;
        addToast({
          message: t('toastLoadFailed'),
          variant: 'danger',
          duration: 4000,
        });
      });

    return () => {
      cancelled = true;
    };
    // Runs once per mode: a language change must not reload and reset the flow.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPreview]);

  useEffect(() => {
    const snapshot = latest.current;
    if (!snapshot) return;

    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }

    if (isPreview) return;

    void saveOnboardingProgress(snapshot).catch(() => {});
  }, [state?.step, state?.subStep, state?.sandbox, isPreview]);

  useEffect(() => {
    if (!moment) return;
    const id = setTimeout(() => setMoment(null), MOMENT_MS);
    return () => clearTimeout(id);
  }, [moment]);

  useEffect(() => {
    setIssue(null);
    setMoment(null);
    // A typed payment applies to one sub-step only; the next one shows its own story amount.
    setDraft((d) => (d.amount ? { ...d, amount: '' } : d));
  }, [state?.step, state?.subStep]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const s = latest.current;
      if (!s || s.step === 'welcome') return false;
      dispatch({ type: 'back' });
      return true;
    });
    return () => sub.remove();
  }, []);

  const finish = useCallback(
    async (s: OnboardingFlowState) => {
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

        if (!alive.current) return;

        dispatch({ type: 'complete' });
        router.replace('/home');
      } catch {
        if (!alive.current) return;

        addToast({
          message: t('toastSaveFailed'),
          variant: 'danger',
          duration: 4000,
        });
        finishing.current = false;
        setSaving(false);
      }
    },
    [isPreview, router, addToast, t],
  );

  const atLast = state ? isLastSubStep(state) : false;
  const canGoOn = state ? canAdvance(state, saving, atLast) : false;

  const primary = useCallback(() => {
    if (!state || !canGoOn) return;

    if (requiresOwnerName(state, atLast) && !state.ownerName.trim()) {
      setOwnerError(true);
      return;
    }

    if (state.step === 'finish' && atLast) {
      void finish(state);
      return;
    }

    const action = primaryAction(state, draft, new Date().toISOString());
    if (action.type === 'issue') {
      setIssue(action.issue);
      setMoment({ kind: 'issue', issue: action.issue });
      return;
    }
    action.actions.forEach(dispatch);
    if (action.cheer) setCheer((n) => n + 1);
  }, [state, canGoOn, atLast, finish, draft]);

  const language = state?.language ?? 'tl';
  const fixedT = useMemo(
    () => i18n.getFixedT(language, 'onboarding'),
    [language],
  );

  const primaryLabel = (() => {
    if (!state) return '';
    if (atLast) {
      if (state.step === 'welcome') return fixedT('start');
      if (state.step === 'finish') return t('openStore');
    }
    const key = `${state.step}.${state.subStep}`;
    if (key === 'product.save') return t('save');
    if (key === 'sale.confirm') return t('payNow');
    if (key === 'utang.confirm') return t('listUtang');
    if (key === 'payment.amount' || key === 'payment.nextDay')
      return t('receivePayment');
    return t('next');
  })();

  const skip = useCallback(() => dispatch({ type: 'skip' }), []);

  const setStoreName = useCallback(
    (name: string) => dispatch({ type: 'setStoreName', name }),
    [],
  );

  const setOwnerName = useCallback((name: string) => {
    setOwnerError(false);
    dispatch({ type: 'setOwnerName', name });
  }, []);

  return {
    state,
    saving,
    ownerError,
    canGoOn,
    primary,
    primaryLabel,
    skip,
    setStoreName,
    setOwnerName,
    draft,
    issue,
    moment,
    cheer,
    fixedT,
    setLanguage: (next: 'tl' | 'en') =>
      dispatch({ type: 'setLanguage', language: next }),
    setDraftField: (field: keyof Draft, value: string) => {
      setIssue(null);
      setDraft((d) => ({ ...d, [field]: value }));
    },
    pickSample: (key: PracticeSampleKey) => {
      const sample = PRACTICE_SAMPLE_PRODUCTS.find((p) => p.key === key);
      if (!sample || !state) return;
      setIssue(null);
      setDraft((d) => ({
        ...d,
        name: t(`samples.${key}`),
        price: String(sample.price),
        stock: String(sample.stock),
      }));
      if (state.step === 'product' && state.subStep === 'samples') {
        dispatch({ type: 'advance', from: state });
      }
    },
    tapTile: (productId: number, delta: 1 | -1) => {
      const action = state && tileAction(state, productId, delta);
      if (!action) return;
      dispatch(action);
      if (delta > 0) setCheer((n) => n + 1);
    },
    /** Taps on the practice Cash/Utang chips; only Utang is the story's answer. */
    chooseMethod: (method: 'cash' | 'credit') => {
      if (!state || state.step !== 'utang' || state.subStep !== 'credit')
        return;
      if (method === 'cash') {
        setIssue('notCredit');
        setMoment({ kind: 'issue', issue: 'notCredit' });
        return;
      }
      if (!state.sandbox.customers.length) return;
      dispatch({ type: 'advance', from: state });
      setCheer((n) => n + 1);
    },
    /** Moves on from the current sub-step; safe to double-tap because the reducer checks `from`. */
    advanceHere: () => {
      if (state) dispatch({ type: 'advance', from: state });
    },
    /** "Sige" on the reminder card asks the system once, then moves on whatever the answer. */
    enableReminders: async () => {
      const s = latest.current;
      if (!s || s.step !== 'utang' || s.subStep !== 'notifPrime') return;
      await requestNotificationPermissions();
      if (alive.current) dispatch({ type: 'advance', from: s });
    },
    wave: () => {
      if (state?.step === 'welcome' && !issue) setMoment({ kind: 'wave' });
    },
  };
}

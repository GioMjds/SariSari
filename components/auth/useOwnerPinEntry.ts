import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import {
  getOwnerPinCredentials,
  verifyOwnerPin,
  type OwnerPinCredentials,
} from '@/database/auth';
import { verifyPin } from '@/lib/auth/crypto';
import { useAuthStore } from '@/stores/useAuthStore';
import type { PinBoxStatus } from './PinBoxes';
import { OWNER_PIN_LENGTH } from './OwnerPinSetupFlow';

const WRONG_PIN_CLEAR_MS = 400;

/** Shared keypad state, verification, and lockout for every Owner PIN challenge. */
export const useOwnerPinEntry = (active: boolean, onSuccess: () => void) => {
  const { t } = useTranslation('settings');
  const registerFailedAttempt = useAuthStore((s) => s.registerFailedAttempt);
  const resetFailedAttempts = useAuthStore((s) => s.resetFailedAttempts);
  const clearExpiredLockout = useAuthStore((s) => s.clearExpiredLockout);
  const lockoutUntil = useAuthStore((s) => s.lockoutUntil);
  const [pin, setPin] = useState('');
  const [status, setStatus] = useState<PinBoxStatus>('idle');
  const [shakeKey, setShakeKey] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Refs mirror state so the key handlers keep a stable identity and never read a stale pin.
  const pinRef = useRef('');
  const statusRef = useRef<PinBoxStatus>('idle');
  const blockedRef = useRef(false);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const setPinValue = useCallback((next: string) => {
    pinRef.current = next;
    setPin(next);
  }, []);

  // Preloaded on open so the 6th digit skips the SQLite hop; dropped on close.
  const credsRef = useRef<OwnerPinCredentials | null>(null);

  useEffect(() => {
    if (active) {
      let cancelled = false;
      getOwnerPinCredentials()
        .then((c) => {
          if (!cancelled) credsRef.current = c;
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }
    credsRef.current = null;
    setPinValue('');
    setStatus('idle');
    setErrorMsg('');
    return undefined;
  }, [active, setPinValue]);

  useEffect(
    () => () => {
      if (clearTimer.current) clearTimeout(clearTimer.current);
    },
    [],
  );

  const lockedOut = lockoutUntil !== null && lockoutUntil > now;
  useEffect(() => {
    if (!active || lockoutUntil === null) return;
    setNow(Date.now());
    const id = setInterval(() => {
      setNow(Date.now());
      clearExpiredLockout();
    }, 1000);
    return () => clearInterval(id);
  }, [active, lockoutUntil, clearExpiredLockout]);

  const secondsLeft = lockedOut
    ? Math.max(0, Math.ceil(((lockoutUntil ?? 0) - now) / 1000))
    : 0;

  statusRef.current = status;
  // The wrong-PIN window stays open for typing: the next digit starts a fresh PIN.
  blockedRef.current = lockedOut || isVerifying || status === 'success';

  const submit = useCallback(
    async (value: string) => {
      setIsVerifying(true);
      try {
        const creds = credsRef.current;
        const ok = creds
          ? await verifyPin(value, creds.salt, creds.hash)
          : await verifyOwnerPin(value);
        if (ok) {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          );
          resetFailedAttempts();
          setStatus('success');
          onSuccessRef.current();
          return;
        }
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        registerFailedAttempt();
        const until = useAuthStore.getState().lockoutUntil;
        const current = Date.now();
        setNow(current);
        setStatus('error');
        setShakeKey((k) => k + 1);
        setErrorMsg(t('pin.wrong_pin'));
        // Announced once here instead of a live region, which iOS ignores and TalkBack repeats every tick.
        AccessibilityInfo.announceForAccessibility(
          until !== null && until > current
            ? t('pin.locked_out', { seconds: Math.ceil((until - current) / 1000) })
            : t('pin.wrong_pin'),
        );
        clearTimer.current = setTimeout(() => {
          setPinValue('');
          setStatus('idle');
        }, WRONG_PIN_CLEAR_MS);
      } catch {
        setPinValue('');
        setErrorMsg(t('pin.verify_failed'));
        AccessibilityInfo.announceForAccessibility(t('pin.verify_failed'));
      } finally {
        setIsVerifying(false);
      }
    },
    [registerFailedAttempt, resetFailedAttempts, setPinValue, t],
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (blockedRef.current) return;
      let base = pinRef.current;
      if (statusRef.current === 'error') {
        if (clearTimer.current) clearTimeout(clearTimer.current);
        setStatus('idle');
        base = '';
      }
      if (base.length >= OWNER_PIN_LENGTH) return;
      setErrorMsg('');
      const next = base + digit;
      setPinValue(next);
      if (next.length === OWNER_PIN_LENGTH) void submit(next);
    },
    [setPinValue, submit],
  );

  const handleBackspace = useCallback(() => {
    if (blockedRef.current || statusRef.current !== 'idle') return;
    setErrorMsg('');
    setPinValue(pinRef.current.slice(0, -1));
  }, [setPinValue]);

  return {
    pin,
    boxStatus: lockedOut ? ('error' as const) : status,
    shakeKey,
    lockedOut,
    isVerifying,
    showError: lockedOut || status === 'error' || Boolean(errorMsg),
    message: lockedOut ? t('pin.locked_out', { seconds: secondsLeft }) : errorMsg,
    handleDigit,
    handleBackspace,
  };
};

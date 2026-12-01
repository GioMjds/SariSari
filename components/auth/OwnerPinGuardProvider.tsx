import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  FC,
} from 'react';
import { getAppSetting } from '@/database/settings';
import {
  authenticateOwner,
  getBiometricCapability,
} from '@/lib/auth/biometrics';
import { isOwnerPinConfigured } from '@/database/auth';
import { useAuthStore } from '@/stores/useAuthStore';
import { OwnerPinModal } from '@/components/auth/OwnerPinModal';
import { OwnerPinSetupModal } from '@/components/auth/OwnerPinSetupModal';
import { OwnerPinRecoveryModal } from '@/components/auth/OwnerPinRecoveryModal';
import { Alert } from '@/utils';
import { t } from 'i18next';
import { isPinRequired, type PinActionId } from '@/lib/auth/pin-actions';

export interface GuardOptions {
  actionId: PinActionId;
  title?: string;
  actionDescription?: string;
  onApproved: () => Promise<void> | void;
  onCancel?: () => void;
}

export interface OwnerPinGuardContextType {
  runWithPinGuard: (options: GuardOptions) => Promise<void>;
}

export const OwnerPinGuardContext =
  createContext<OwnerPinGuardContextType | null>(null);

export const OwnerPinGuardProvider: FC<{
  children: React.ReactNode;
  isReady?: boolean;
}> = ({ children, isReady = true }) => {
  // Narrow selector: a whole-store subscription re-rendered every consumer on each failed attempt.
  const setIsPinConfigured = useAuthStore((s) => s.setIsPinConfigured);
  const [activeOptions, setActiveOptions] = useState<GuardOptions | null>(null);
  const [showChallenge, setShowChallenge] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);

  useEffect(() => {
    if (!isReady) return;
    let isMounted = true;
    isOwnerPinConfigured()
      .then((configured) => {
        if (isMounted) {
          setIsPinConfigured(configured);
        }
      })
      .catch(() => {
        if (isMounted) {
          setIsPinConfigured(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [isReady, setIsPinConfigured]);

  const tryBiometricApproval = async (
    options: GuardOptions,
  ): Promise<'approved' | 'aborted' | 'fall-through'> => {
    if (useAuthStore.getState().isLockedOut()) return 'fall-through';
    let enabled: boolean = false;
    try {
      enabled = (await getAppSetting('biometric_unlock_enabled')) === '1';
    } catch {
      return 'fall-through';
    }
    if (!enabled) return 'fall-through';

    const capability = await getBiometricCapability();
    if (!capability.available || !capability.enrolled) return 'fall-through';

    const reason =
      options.actionDescription ??
      t('biometrics.reason_default', { ns: 'settings' });
    const result = await authenticateOwner(reason);

    if (result === 'success') {
      useAuthStore.getState().resetFailedAttempts();
      setActiveOptions(null);
      await options.onApproved();
      return 'approved';
    }
    if (result === 'cancelled') {
      setActiveOptions(null);
      options.onCancel?.();
      return 'aborted';
    }
    return 'fall-through';
  };

  const inFlight = useRef(false);

  const runGuard = async (options: GuardOptions) => {
    // Independent reads run together; an unreadable PIN row stays null and fails closed below.
    const [required, configuredOrNull] = await Promise.all([
      isPinRequired(options.actionId, getAppSetting),
      isOwnerPinConfigured().catch(() => null),
    ]);
    if (!required) {
      await options.onApproved();
      return;
    }
    setActiveOptions(options);
    const configured = configuredOrNull === true;
    if (configuredOrNull === null) {
      setActiveOptions(null);
      Alert.alert(
        t('pin.unavailable_title', { ns: 'settings' }),
        t('pin.unavailable_body', { ns: 'settings' }),
      );
      options.onCancel?.();
      return;
    }
    setIsPinConfigured(configured);
    if (!configured) {
      setShowSetup(true);
      return;
    }
    if ((await tryBiometricApproval(options)) === 'fall-through') {
      setShowChallenge(true);
    }
  };

  // Latest runGuard via ref keeps runWithPinGuard (and the context value) stable across renders.
  const runGuardRef = useRef(runGuard);
  runGuardRef.current = runGuard;
  // Drops re-entrant calls so a double tap cannot run onApproved twice.
  const runWithPinGuard = useCallback(async (options: GuardOptions) => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      await runGuardRef.current(options);
    } finally {
      inFlight.current = false;
    }
  }, []);
  const contextValue = useMemo(() => ({ runWithPinGuard }), [runWithPinGuard]);

  const handleChallengeSuccess = async () => {
    setShowChallenge(false);
    if (activeOptions) {
      const opts = activeOptions;
      setActiveOptions(null);
      await opts.onApproved();
    }
  };

  const handleSetupSuccess = async () => {
    setShowSetup(false);
    setIsPinConfigured(true);
    if (activeOptions) {
      const opts = activeOptions;
      setActiveOptions(null);
      await opts.onApproved();
    }
  };

  const handleRecoverySuccess = () => {
    setShowRecovery(false);
    setShowChallenge(true);
  };

  const handleCancel = () => {
    const opts = activeOptions;
    setShowChallenge(false);
    setShowSetup(false);
    setShowRecovery(false);
    setActiveOptions(null);
    opts?.onCancel?.();
  };

  return (
    <OwnerPinGuardContext.Provider value={contextValue}>
      {children}
      {showChallenge && (
        <OwnerPinModal
          visible={showChallenge}
          {...(activeOptions?.title !== undefined && {
            title: activeOptions.title,
          })}
          {...(activeOptions?.actionDescription !== undefined && {
            actionDescription: activeOptions.actionDescription,
          })}
          onSuccess={handleChallengeSuccess}
          onCancel={handleCancel}
          onForgotPin={() => {
            setShowChallenge(false);
            setShowRecovery(true);
          }}
        />
      )}
      {showSetup && (
        <OwnerPinSetupModal
          visible={showSetup}
          onSuccess={handleSetupSuccess}
          onCancel={handleCancel}
        />
      )}
      {showRecovery && (
        <OwnerPinRecoveryModal
          visible={showRecovery}
          onSuccess={handleRecoverySuccess}
          onCancel={handleCancel}
        />
      )}
    </OwnerPinGuardContext.Provider>
  );
};

import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Switch, TextInput, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { useAppSetting, useSetAppSetting } from '@/hooks/useAppSetting';
import { useOwnerPinGuard } from '@/hooks/useOwnerPinGuard';
import { useToastStore } from '@/stores';
import { Alert } from '@/utils';

/** Store-wide credit limit for suki without their own, and the over-limit block switch. */
export function CreditPolicyCard() {
  const { t } = useTranslation('settings');
  const addToast = useToastStore((s) => s.addToast);
  const queryClient = useQueryClient();
  const { runWithPinGuard } = useOwnerPinGuard();
  const limit = useAppSetting('default_credit_limit');
  const block = useAppSetting('block_over_limit');
  const saveLimit = useSetAppSetting('default_credit_limit');
  const saveBlock = useSetAppSetting('block_over_limit');
  const [draft, setDraft] = useState<string | null>(null);

  // Show the stored value once it has loaded, then let the owner edit freely.
  useEffect(() => {
    if (draft === null && !limit.isLoading) setDraft(limit.value ?? '');
  }, [limit.isLoading, limit.value, draft]);

  // A changed limit or switch must reach checkout straight away.
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ['customer-credit-summary'] });

  const guarded = (onApproved: () => Promise<void>) =>
    void runWithPinGuard({
      actionId: 'credit_limit_override',
      title: t('credit_policy.guard_title'),
      actionDescription: t('credit_policy.guard_desc'),
      onApproved: async () => {
        try {
          await onApproved();
          await refresh();
          addToast({ message: t('saved'), variant: 'success' });
        } catch {
          Alert.alert(t('credit_policy.section'), t('save_failed'));
        }
      },
    });

  const onSaveLimit = () => {
    const trimmed = (draft ?? '').trim();
    if (trimmed !== '' && !/^[1-9]\d{0,8}$/.test(trimmed)) {
      Alert.alert(t('credit_policy.limit_title'), t('credit_policy.limit_invalid'));
      return;
    }
    guarded(() => saveLimit.mutateAsync(trimmed));
  };

  // Blocking is on unless the stored value is '0'.
  const blocking = block.value !== '0';

  return (
    <View>
      <View className="p-4">
        <StyledText variant="semibold" className="mb-2 text-sm text-ink-800">
          {t('credit_policy.limit_title')}
        </StyledText>
        <TextInput
          value={draft ?? ''}
          onChangeText={(text) => setDraft(text.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
          placeholder={t('credit_policy.limit_placeholder')}
          accessibilityLabel={t('credit_policy.limit_title')}
          className="mb-2 rounded-xl border border-paper-300 bg-paper-50 p-3 text-base text-ink-900"
        />
        <StyledText variant="regular" className="mb-3 text-sm text-ink-600">
          {t('credit_policy.limit_help')}
        </StyledText>
        <Pressable
          onPress={onSaveLimit}
          disabled={saveLimit.isPending || draft === null}
          accessibilityRole="button"
          style={{ minHeight: 48 }}
          className="items-center justify-center rounded-2xl bg-cinnamon-500 active:opacity-80 disabled:opacity-50"
        >
          {saveLimit.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <StyledText variant="extrabold" className="text-base text-paper-50">
              {t('save')}
            </StyledText>
          )}
        </Pressable>
      </View>

      <View
        style={{ minHeight: 56 }}
        className="px-4 py-3 flex-row items-center border-t border-paper-300"
      >
        <View className="flex-1 mr-3">
          <StyledText variant="semibold" className="text-sm text-ink-700">
            {t('credit_policy.block_title')}
          </StyledText>
          <StyledText variant="regular" className="text-sm text-ink-600 mt-0.5">
            {t('credit_policy.block_help')}
          </StyledText>
        </View>
        <Switch
          value={blocking}
          disabled={block.isLoading || saveBlock.isPending}
          accessibilityLabel={t('credit_policy.block_title')}
          onValueChange={(next) =>
            guarded(() => saveBlock.mutateAsync(next ? '1' : '0'))
          }
        />
      </View>
    </View>
  );
}

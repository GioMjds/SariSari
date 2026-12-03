import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { SariMascot } from '@/components/mascot';

export type ActivityEmptyStatus = 'empty' | 'filtered' | 'error';

interface ActivityEmptyProps {
  status: ActivityEmptyStatus;
  onRetry: () => void;
  onShowAll: () => void;
}

const BUTTON =
  'mt-3 px-5 min-h-[48px] rounded-xl border border-ink-200 bg-paper-50 items-center justify-center active:bg-paper-100';

export const ActivityEmpty = memo(function ActivityEmpty({
  status,
  onRetry,
  onShowAll,
}: ActivityEmptyProps) {
  const { t } = useTranslation('common');
  const ns = 'dashboard.recentActivity.';
  const title = t(
    status === 'error'
      ? `${ns}error`
      : status === 'filtered'
        ? `${ns}emptyFilteredTitle`
        : `${ns}emptyTitle`,
  );
  const body =
    status === 'error'
      ? null
      : t(status === 'filtered' ? `${ns}emptyFilteredBody` : `${ns}emptyBody`);
  const action =
    status === 'error' ? onRetry : status === 'filtered' ? onShowAll : null;
  const actionLabel = t(status === 'error' ? `${ns}retry` : `${ns}showAll`);

  return (
    <View className="items-center py-10 px-6">
      <SariMascot
        state={status === 'error' ? 'error' : 'empty'}
        size={112}
        animated={false}
      />
      <StyledText
        variant="extrabold"
        className="text-ink-900 text-base text-center mt-3"
      >
        {title}
      </StyledText>
      {body ? (
        <StyledText
          variant="regular"
          className="text-ink-600 text-sm text-center mt-1.5"
        >
          {body}
        </StyledText>
      ) : null}
      {action ? (
        <Pressable
          onPress={action}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          className={BUTTON}
        >
          <StyledText variant="semibold" className="text-ink-800 text-sm">
            {actionLabel}
          </StyledText>
        </Pressable>
      ) : null}
    </View>
  );
});

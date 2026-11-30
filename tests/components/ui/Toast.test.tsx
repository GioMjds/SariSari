import { render, screen, fireEvent } from '@testing-library/react-native';
import { ToastItem } from '@/components/ui/Toast';

jest.mock('moti', () => {
  const { View } = jest.requireActual('react-native');
  return { MotiView: View, AnimatePresence: ({ children }: any) => children };
});
jest.mock('react-native-reanimated', () => ({ Easing: { linear: 0 } }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@expo/vector-icons', () => ({ FontAwesome: () => null }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k }) }));
jest.mock('@/hooks/useReducedMotion', () => ({ useReducedMotion: () => false }));

const base = { id: 't1', message: 'Saved', variant: 'success' as const, duration: 4000 };

describe('ToastItem', () => {
  it('keeps action and dismiss buttons outside the labelled message element', async () => {
    const onPress = jest.fn();
    const onDismiss = jest.fn();
    await render(
      <ToastItem
        toast={{ ...base, action: { label: 'UNDO', onPress } }}
        index={0}
        onDismiss={onDismiss}
      />,
    );
    await fireEvent.press(screen.getByLabelText('UNDO'));
    expect(onPress).toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('toastDismissA11y'));
    expect(onDismiss).toHaveBeenCalledWith('t1');
    expect(screen.getByLabelText('toastToneSuccess: Saved')).toBeTruthy();
  });

  it('toggles expand only when stacked', async () => {
    const onToggle = jest.fn();
    const { rerender } = await render(
      <ToastItem toast={base} index={0} onDismiss={jest.fn()} onToggleExpand={onToggle} />,
    );
    await fireEvent.press(screen.getByLabelText('toastToneSuccess: Saved'));
    expect(onToggle).not.toHaveBeenCalled();
    await rerender(
      <ToastItem toast={base} index={0} totalCount={2} onDismiss={jest.fn()} onToggleExpand={onToggle} />,
    );
    await fireEvent.press(screen.getByLabelText('toastToneSuccess: Saved'));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('hides invisible stack toasts from the accessibility tree', async () => {
    await render(<ToastItem toast={base} index={3} totalCount={4} onDismiss={jest.fn()} />);
    expect(screen.queryByLabelText('toastToneSuccess: Saved')).toBeNull();
  });

  it('hides an expanded row that does not fit', async () => {
    await render(
      <ToastItem toast={base} index={1} totalCount={2} isExpanded fits={false} onDismiss={jest.fn()} />,
    );
    expect(screen.queryByLabelText('toastToneSuccess: Saved')).toBeNull();
  });
});

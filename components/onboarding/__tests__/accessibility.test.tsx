import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SpeechBubble } from '../SpeechBubble';
import { TopBar } from '../TopBar';

let mockReduced = true;

jest.mock('@/hooks/useReducedMotion', () => ({
  useReducedMotion: () => mockReduced,
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params ? `${key}:${JSON.stringify(params)}` : key,
  }),
}));
jest.mock('react-native-reanimated', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View },
    Easing: { out: (f: unknown) => f, quad: 0 },
    ReduceMotion: { Never: 'never' },
    useAnimatedStyle: (fn: () => object) => fn(),
    useReducedMotion: () => false,
    useSharedValue: (v: unknown) => ({ value: v }),
    withDelay: (_ms: number, v: unknown) => v,
    withTiming: (v: unknown) => v,
  };
});

const LINE = 'Ayan, nadagdag na ang Kape';

beforeEach(() => {
  mockReduced = true;
  jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => {})
    .mockClear();
});
afterEach(() => jest.restoreAllMocks());

describe('SpeechBubble accessibility', () => {
  it('announces each line once and labels the bubble with the full line', async () => {
    const { rerender } = await render(
      <SpeechBubble line={LINE} tail="up" show />,
    );
    await rerender(<SpeechBubble line={LINE} tail="up" show />);
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledTimes(1);
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      LINE,
    );
    expect(screen.getByLabelText(LINE)).toBeTruthy();
  });

  it('stays silent while Sari is still travelling', async () => {
    await render(<SpeechBubble line={LINE} tail="up" show={false} />);
    expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
  });

  it('under Reduce Motion shows the whole line at once', async () => {
    await render(<SpeechBubble line={LINE} tail="left" show />);
    expect(screen.getByText(LINE, { exact: false })).toBeTruthy();
  });

  it('without Reduce Motion reveals word by word and a tap shows the rest', async () => {
    jest.useFakeTimers();
    mockReduced = false;
    await render(<SpeechBubble line={LINE} tail="up" show />);
    await act(async () => {
      jest.advanceTimersByTime(35);
    });
    await fireEvent.press(screen.getByLabelText(LINE));
    expect(screen.getByText(LINE, { exact: false })).toBeTruthy();
    jest.useRealTimers();
  });
});

describe('TopBar accessibility', () => {
  it('describes progress as text and offers Skip as a labelled button', async () => {
    const onSkip = jest.fn();
    await render(<TopBar step="sale" onSkip={onSkip} />);
    expect(screen.getByLabelText(/progressA11y/)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('skipA11y'));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('hides Skip where skipping makes no sense', async () => {
    await render(<TopBar step="welcome" />);
    expect(screen.queryByLabelText('skipA11y')).toBeNull();
    expect(screen.queryByLabelText('backA11y')).toBeNull();
  });

  it('offers a labelled Back button on middle screens', async () => {
    const onBack = jest.fn();
    await render(<TopBar step="utang" onBack={onBack} />);
    await fireEvent.press(screen.getByLabelText('backA11y'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

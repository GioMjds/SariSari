import { useToastStore } from '@/stores/ToastStore';

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 's', Error: 'e', Warning: 'w' },
}));

const ids = () => useToastStore.getState().toasts.map((t) => t.id);

describe('ToastStore timers', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useToastStore.getState().clearToasts();
    useToastStore.setState({ holds: 0, leftMs: {} });
  });
  afterEach(() => jest.useRealTimers());

  it('removes a toast after its duration', () => {
    useToastStore.getState().addToast({ message: 'a' });
    jest.advanceTimersByTime(3999);
    expect(ids()).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(ids()).toHaveLength(0);
  });

  it('keeps action toasts for 8000 ms', () => {
    useToastStore.getState().addToast({
      message: 'a',
      action: { label: 'UNDO', onPress: jest.fn() },
    });
    jest.advanceTimersByTime(7999);
    expect(ids()).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(ids()).toHaveLength(0);
  });

  it('pauses on hold and resumes with the time left', () => {
    const { addToast, hold, release } = useToastStore.getState();
    const id = addToast({ message: 'a' });
    jest.advanceTimersByTime(1000);
    hold();
    expect(useToastStore.getState().leftMs[id]).toBe(3000);
    jest.advanceTimersByTime(60000);
    expect(ids()).toHaveLength(1);
    release();
    jest.advanceTimersByTime(2999);
    expect(ids()).toHaveLength(1);
    jest.advanceTimersByTime(1);
    expect(ids()).toHaveLength(0);
  });

  it('resumes only after the last release', () => {
    const { addToast, hold, release } = useToastStore.getState();
    addToast({ message: 'a' });
    hold();
    hold();
    release();
    jest.advanceTimersByTime(10000);
    expect(ids()).toHaveLength(1);
    release();
    jest.advanceTimersByTime(4000);
    expect(ids()).toHaveLength(0);
  });

  it('starts a toast added during a hold only after release', () => {
    const { addToast, hold, release } = useToastStore.getState();
    hold();
    addToast({ message: 'a' });
    jest.advanceTimersByTime(10000);
    expect(ids()).toHaveLength(1);
    release();
    jest.advanceTimersByTime(4000);
    expect(ids()).toHaveLength(0);
  });

  it('ignores a release with no hold', () => {
    useToastStore.getState().addToast({ message: 'a' });
    useToastStore.getState().release();
    expect(useToastStore.getState().holds).toBe(0);
    jest.advanceTimersByTime(4000);
    expect(ids()).toHaveLength(0);
  });

  it('keeps the newest 5 and evicts the oldest with its timer', () => {
    const { addToast } = useToastStore.getState();
    const all = Array.from({ length: 6 }, (_, i) => addToast({ message: String(i) }));
    expect(ids()).toEqual(all.slice(1));
    jest.advanceTimersByTime(4000);
    expect(ids()).toHaveLength(0);
  });
});

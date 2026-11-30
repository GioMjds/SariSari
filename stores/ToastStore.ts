import { Toast, ToastVariant } from '@/types/ui/Toast.types';
import { create } from 'zustand';
import * as Haptics from 'expo-haptics';

interface Timer {
  handle?: ReturnType<typeof setTimeout> | undefined;
  left: number;
  startedAt: number;
}

const MAX_TOASTS = 5;

// Countdowns live outside state so a tick never re-renders; keyed by toast id.
const timers = new Map<string, Timer>();

const hapticFor = (variant: ToastVariant) => {
  switch (variant) {
    case 'success':
      return Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      );
    case 'danger':
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    case 'warning':
      return Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Warning,
      );
    default:
      return Promise.resolve();
  }
};

interface State {
  toasts: Toast[];
  // Open holds pause every countdown (touch, expanded list); the last release resumes them.
  holds: number;
  // Time left per toast, snapshotted when a hold starts so the progress bar can resume from it.
  leftMs: Record<string, number>;
  addToast: (toast: Omit<Toast, 'id'>) => string;
  removeToast: (id: string) => void;
  clearToasts: () => void;
  hold: () => void;
  release: () => void;
}

export const useToastStore = create<State>((set, get) => {
  const run = (id: string, t: Timer) => {
    t.startedAt = Date.now();
    t.handle = setTimeout(() => get().removeToast(id), Math.max(0, t.left));
  };

  const drop = (id: string) => {
    const t = timers.get(id);
    if (t?.handle) clearTimeout(t.handle);
    timers.delete(id);
  };

  return {
    toasts: [],
    holds: 0,
    leftMs: {},

    addToast: (toast) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
      const variant = toast.variant || 'default';
      // Toasts with an action stay longer so the user can reach UNDO or RETRY.
      const duration = toast.duration ?? (toast.action ? 8000 : 4000);
      const newToast: Toast = { id, variant, duration, ...toast };

      // Past the cap the oldest toast goes, so a new toast is never queued unseen.
      const over = get().toasts.length + 1 - MAX_TOASTS;
      get()
        .toasts.slice(0, Math.max(0, over))
        .forEach((x) => get().removeToast(x.id));
      set((s) => ({ toasts: [...s.toasts, newToast] }));
      hapticFor(variant);

      if (duration > 0) {
        const t: Timer = { left: duration, startedAt: 0 };
        timers.set(id, t);
        if (get().holds === 0) run(id, t);
      }

      return id;
    },

    removeToast: (id) => {
      drop(id);
      set((s) => {
        const { [id]: _gone, ...leftMs } = s.leftMs;
        return { toasts: s.toasts.filter((x) => x.id !== id), leftMs };
      });
    },

    clearToasts: () => {
      for (const id of [...timers.keys()]) drop(id);
      set({ toasts: [], leftMs: {} });
    },

    hold: () => {
      if (get().holds > 0) return set((s) => ({ holds: s.holds + 1 }));
      const leftMs: Record<string, number> = {};
      timers.forEach((t, id) => {
        if (t.handle) {
          clearTimeout(t.handle);
          t.handle = undefined;
          t.left -= Date.now() - t.startedAt;
        }
        leftMs[id] = t.left;
      });
      set({ holds: 1, leftMs });
    },

    release: () => {
      if (get().holds === 0) return;
      const holds = get().holds - 1;
      set({ holds });
      if (holds === 0) timers.forEach((t, id) => !t.handle && run(id, t));
    },
  };
});

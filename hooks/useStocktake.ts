import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getActiveSession,
  getSessionById,
  listCounts,
  listRecentSessions,
  startSession,
  upsertCount,
  commitSession,
  abandonSession,
} from '@/database/stocktake';
import type {
  UpsertCountInput,
  CommitReasonPerLine,
  StocktakeCount,
} from '@/types/stocktake.types';
import { invalidateProductDependencies } from './useProducts';

export const stocktakeKeys = {
  all: ['stocktake'] as const,
  active: () => [...stocktakeKeys.all, 'active'] as const,
  session: (id: string) => [...stocktakeKeys.all, 'session', id] as const,
  counts: (sessionId: string) =>
    [...stocktakeKeys.all, 'counts', sessionId] as const,
  history: () => [...stocktakeKeys.all, 'history'] as const,
};

export function useActiveStocktakeSession() {
  return useQuery({
    queryKey: stocktakeKeys.active(),
    queryFn: () => getActiveSession(),
  });
}

export function useStocktakeSession(id: string | null) {
  return useQuery({
    queryKey: id ? stocktakeKeys.session(id) : ['stocktake', 'none'],
    queryFn: () => (id ? getSessionById(id) : null),
    enabled: Boolean(id),
  });
}

export function useStocktakeCounts(sessionId: string | null) {
  return useQuery({
    queryKey: sessionId
      ? stocktakeKeys.counts(sessionId)
      : ['stocktake', 'counts', 'none'],
    queryFn: () => (sessionId ? listCounts(sessionId) : []),
    enabled: Boolean(sessionId),
    // The app is the only writer during a session, so the optimistic cache is the truth; a mount refetch could clobber it.
    staleTime: Infinity,
  });
}

export function useRecentStocktakeSessions(limit = 20) {
  return useQuery({
    queryKey: stocktakeKeys.history(),
    queryFn: () => listRecentSessions(limit),
  });
}

export function useStartStocktake() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (note?: string) => startSession(note),
    // Not awaited: the count screen loads its own session, so the push must not wait on refetches.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stocktakeKeys.active() });
      queryClient.invalidateQueries({ queryKey: stocktakeKeys.history() });
    },
  });
}

export function useUpsertStocktakeCount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertCountInput) => upsertCount(input),
    // Synchronous optimistic write with no refetch: one cache update per tap, no full re-read.
    onMutate: (input) => {
      const key = stocktakeKeys.counts(input.sessionId);
      // Not awaited: cancelling takes effect at once and keeps the optimistic write synchronous.
      void queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<StocktakeCount[]>(key);

      if (previous) {
        const updated = [...previous];
        const idx = updated.findIndex((x) => x.productId === input.productId);
        if (idx >= 0 && updated[idx]) {
          updated[idx] = {
            ...updated[idx],
            countedQty: input.countedQty,
          };
        } else {
          // First count for this item; the temp id is only a React key, commit reads the DB.
          updated.push({
            id: `temp-${input.productId}`,
            sessionId: input.sessionId,
            productId: input.productId,
            expectedQty: input.expectedQty,
            countedQty: input.countedQty,
            costPriceAtCount: null,
            reasonCode: null,
            note: null,
            committedAt: null,
          });
        }
        queryClient.setQueryData(key, updated);
      }

      return { previous };
    },
    onError: (_err, input, context) => {
      const key = stocktakeKeys.counts(input.sessionId);
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

export function useCommitStocktake() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      sessionId,
      reasonPerLine,
    }: {
      sessionId: string;
      reasonPerLine: CommitReasonPerLine;
    }) => commitSession(sessionId, reasonPerLine),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: stocktakeKeys.all });
      queryClient.invalidateQueries({ queryKey: stocktakeKeys.history() });
      // Shared helper also refreshes the movements list and reports that stock changes touch.
      invalidateProductDependencies(queryClient);
    },
  });
}

export function useAbandonStocktake() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => abandonSession(sessionId),
    // Clear the session locally so the screen leaves counting mode without waiting for refetch.
    onSuccess: (_data, sessionId) => {
      queryClient.setQueryData(stocktakeKeys.active(), null);
      // Mark stale without refetching: a mounted count screen must not flip to closed mid-transition.
      queryClient.invalidateQueries({
        queryKey: stocktakeKeys.session(sessionId),
        refetchType: 'none',
      });
      queryClient.invalidateQueries({ queryKey: stocktakeKeys.history() });
    },
  });
}

export function useStocktakeGuard(): {
  isActive: boolean;
  reason: string | null;
} {
  const { data: activeSession } = useActiveStocktakeSession();
  const isActive = Boolean(activeSession);
  return {
    isActive,
    reason: isActive
      ? 'Stocktake in progress — manual stock changes are paused.'
      : null,
  };
}

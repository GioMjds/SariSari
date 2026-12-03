import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from '@tanstack/react-query';
import { getRecentActivity, nextActivityCursor } from '@/database/activity';
import type { ActivityCursor, ActivityFilter } from '@/types/activity.types';

export const activityKeys = {
  all: ['activity'] as const,
  list: (limit: number, kind: ActivityFilter) =>
    [...activityKeys.all, 'list', limit, kind] as const,
  feed: (kind: ActivityFilter) => [...activityKeys.all, 'feed', kind] as const,
};

// staleTime 0 so every focus refetches: the feed spans many tables and their mutations do not all share a key.
export function useRecentActivity(
  limit: number,
  kind: ActivityFilter = 'all',
  enabled = true,
) {
  return useQuery({
    queryKey: activityKeys.list(limit, kind),
    queryFn: () => getRecentActivity(limit, kind),
    staleTime: 0,
    enabled,
  });
}

/** Paged feed for the Activity screen; each page resumes from the last time shown. */
export function useActivityFeed(kind: ActivityFilter, pageSize: number) {
  return useInfiniteQuery({
    queryKey: activityKeys.feed(kind),
    queryFn: ({ pageParam }) => getRecentActivity(pageSize, kind, pageParam),
    initialPageParam: undefined as ActivityCursor | undefined,
    getNextPageParam: (last) =>
      last.length < pageSize ? undefined : (nextActivityCursor(last) ?? undefined),
    staleTime: 0,
    placeholderData: keepPreviousData,
  });
}

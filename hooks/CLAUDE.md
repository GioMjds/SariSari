# hooks/

TanStack Query layer between screens/components and `@/database/*`, plus a few plain React hooks.

## Structure and naming

- One domain per file, camelCase `useX.ts` (`useCategories.ts`, `useSales.ts`). No subfolders.
- `hooks/index.ts` is a barrel (`export * from './useX'`). Add new hooks to it.
  Known gap: some hooks are not in the barrel yet; import those by path (`@/hooks/useX`).
- Hook tests live in `tests/hooks/`, not here.

## Conventions

- Reads: `useQuery({ queryKey: [...], queryFn: getX })`. Use `enabled: !!id` when an argument can be missing (`useGetCategory(id)`).
- Writes: `useMutation`. In `onSuccess`, call `queryClient.invalidateQueries` for every key the write affects, then show a toast.
- Toasts: `useToastStore((s) => s.addToast)` with `variant: 'success' | 'danger'`. Text comes from `i18n.t('toastX', { ns: '<namespace>' })` using the instance in `@/lib/i18n`, because hooks cannot use `useTranslation` in callbacks.
- Query keys are string arrays, named after the data (`'categories-with-count'`, `'price-history'`). When one hook file owns many keys, define a key factory `as const` (`useAppSetting.ts`).
- Optimistic updates use `onMutate`, `cancelQueries`, `setQueryData` and roll back in `onError` (`useAppSetting.ts`).
- A hook file may return a bag of named queries and mutations, or be a single-purpose hook. Match the file you are extending.
- Non-data hooks (`useNetworkStatus`, `useReducedMotion`) are plain React hooks with no query.

## Do not

- Do not write SQL or touch `db`. Call a function from `@/database/<domain>`.
- Do not return JSX.
- Do not put pure helpers here. They belong in `utils/`.
- Do not define global state. Use `stores/`.
- Do not hardcode toast or error text. Use i18n keys, and add them to both locales.
- Do not forget invalidation: a write that leaves a related list stale is a bug.

## Imports

`@/database/<domain>`, `@/stores/ToastStore`, `@/types/<x>.types`, `@/lib/i18n`, `@/constants`, `@/utils`.

# stores/

Global client state with Zustand. Not a cache of database rows.

## Structure and naming

- UI stores are PascalCase `XStore.ts` (`CartStore.ts`, `ToastStore.ts`). Hook-style stores are `useX.ts` or `useXStore.ts` (`useAuthStore.ts`, `useViewModeStore.ts`). Follow the neighbouring store when adding one.
- Each file exports a `useXStore` hook (or the existing hook name) and its state type.
- `stores/index.ts` is a barrel.
  Known gap: `useAuthStore` is not in it; import `@/stores/useAuthStore`.
- Tests live in `tests/stores/`.

## Conventions

- Shape: `create<State>((set, get) => ({ ...state, ...actions }))`. Actions live in the store.
- Select narrowly in components: `useToastStore((s) => s.addToast)`. Do not subscribe to the whole store.
- Persistence is opt-in. Only `useViewModeStore` uses `persist` with `createJSONStorage`. Auth lockout persists through `setAppSetting` into the database.
- Keep state serializable and minimal. Derive values with selectors or in `lib/`.

## Sensitive: pause and confirm before editing

- `useAuthStore.ts`: PIN attempt counting and lockout.
- `CartStore.ts`: drives sale totals at checkout.

## Do not

- Do not import `@/components` or `@/app`.
- Do not write SQL or cache query results. Server and DB data belongs to TanStack Query in `hooks/`.
- Do not put money math or business rules here. Use `lib/` and `utils/`.
- Do not use React Context for state that a store already covers.

## Imports

`@/types`, `@/lib`, `@/utils`, `@/configs`. Reach `@/database/settings` only for persisting settings, as `useAuthStore` does.

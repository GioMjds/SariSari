# app/

Expo Router routes only. The file tree in this folder IS the navigation. A screen wires hooks to domain components; it does not own UI or data logic.

## Expo Router naming rules

Every file here becomes a screen (and a web page), so only route files and layouts belong in `app/`. Folder and file names are kebab-case.

- `index.tsx` is the folder's own route and adds no URL segment. `sales/index.tsx` is `/sales`; `app/index.tsx` is `/`.
- `name.tsx` is a static route: `settings/backup.tsx` is `/settings/backup`. A folder with `index.tsx` plus siblings is a list-plus-detail pair.
- `[id].tsx` is a dynamic segment: `sale-details/[id].tsx` matches `/sale-details/12`. Read it with `useLocalSearchParams<{ id: string }>()` from `expo-router`. Params are strings; convert with `Number(id)` where the DB id is numeric.
- Name the param after what it identifies: `[id]`, `[productId]`, `[supplierId]`. Nested dynamic folders use `[id]/index.tsx` and `[id]/review.tsx`.
- `[...rest].tsx` is a catch-all and returns `string[]`. Do not add one without a reason; `+not-found.tsx` already handles unmatched URLs.
- `(group)/` is a route group. The parentheses are not part of the URL: `(tabs)/sales/pos.tsx` is `/sales/pos`. Use groups to share a layout, not to organize files.
- In code, a group still appears in typed hrefs when the project uses them: `router.push('/(tabs)/sales/receipts' as Href)`.
- `_layout.tsx` defines the navigator (Stack, Tabs) for its folder and wraps every route below it. It is not a route.
- `+not-found.tsx` and other `+` files are reserved by Expo Router. Do not name a screen with a leading `+`.
- Two files cannot resolve to the same URL (`sales.tsx` plus `sales/index.tsx`, or the same path in two groups). Check before adding a route.
- Renaming or moving a file changes its URL. Update every `router.push`, `Link` and `Href` that points to it.

## Screen conventions

- Thin screens. Call one `useXxx(id)` hook from `@/components/<domain>` and render domain components. Example: `(edit-forms)/sale-details/[id].tsx` uses `useSaleDetails`.
- Default-export the screen wrapped for profiling: `export default withProf(Screen, 'route/name')` from `@/utils/perf`.
- Top spacing: `useSafeAreaInsets()` with `paddingTop: insets.top` on a `flex-1 bg-background` root view.
- Layouts are stateless. Define options as a module-level `const SCREEN_OPTIONS = {...} as const` (`(edit-forms)/_layout.tsx`).
- Strings: `useTranslation('<namespace>')`, one namespace per call. No hardcoded user-facing text.
- Owner-only actions: `const { runWithPinGuard } = useOwnerPinGuard()` from `@/hooks/useOwnerPinGuard`.
- Lists: `RefreshableFlatList` from `@/components/ui`, plus `useScreenGuide` and `GuideTarget` for onboarding guides (`(tabs)/sales/receipts.tsx`).
- Animations respect `useReducedMotion`.
- Unbuilt features are placeholder screens. List them in `UNIMPLEMENTED_FEATURES` in `configs/features.ts`.

## Do not

- Do not put reusable components, helpers, constants, types or tests in `app/`. Each would become a route. Put them in `components/<domain>/`, `utils/`, `constants/`, `types/` or `tests/app/`.
- Do not put business logic in a screen. Move it into the domain hook.
- Do not query the database from a screen. Go through `@/hooks` or a `components/<domain>` hook.
  Known gap: `(tabs)/sales/pos.tsx`, `settings/owner-pin-setup.tsx`, `settings/permit-form.tsx` and `settings/permits.tsx` import `@/database`. Do not add more.
- Do not use relative imports across folders. Use `@/`. The only relative import is `../global.css` in the root layout.
- Do not ship a route without the `withProf` export and an i18n namespace.

## Imports

`@/components/<domain>` (through the domain barrel), `@/components/ui`, `@/hooks`, `@/stores`, `@/utils`, `@/types`, `@/constants`, `@/configs`.

# components/

All UI and the feature hooks that drive it. Routes in `app/` render what lives here.

## Structure and naming

- Group by domain (`sales/`, `inventory/`, `customers/`, ...). Shared building blocks live in `ui/`, `elements/` and `layout/`; do not duplicate them inside a domain.
- Component files are PascalCase `.tsx` (`SaleRow.tsx`). Nested sub-features use kebab-case folders (`sales/sale-details/`).
- A screen's data hook sits beside its components as `useXxx.ts` (`sales/sale-details/useSaleDetails.ts`). It owns data, derived values and actions so the route only renders.
- Non-JSX helpers next to a feature are camelCase `.ts` (`saleStatus.ts`, `layout.ts`).
- Every domain folder has an `index.ts` barrel with `export * from './X'`. A nested folder is re-exported from its parent barrel. Add new exports to the barrel.
- Tests sit in a local `__tests__/` as `*.test.ts(x)`.

## Conventions

- Props: `interface XProps` above the component. Callbacks are typed (`onPress: (id: number) => void`). Do not use `React.FC`.
- List rows are wrapped in `React.memo(function Name(...))` (`sales/SaleRow.tsx`).
- Styling: NativeWind `className` with theme tokens from `DESIGN.md` (`bg-paper-50`, `text-ink-900`, `rounded-card`). Render text through `StyledText`. Raw hex only for icon colors.
- Strings: `useTranslation('<namespace>')` and `t()`. New code must not hardcode user-facing text. Add keys to both `locales/en` and `locales/tl`.
- Accessibility: set `accessibilityRole`, `accessibilityLabel` and `accessibilityHint` on interactive elements. Prefer semantic roles over bare `Pressable`.
- Data: use hooks from `@/hooks`. A feature hook may compose them with `@/stores`, `useOwnerPinGuard` and Haptics.
- Owner-gated actions run through `useOwnerPinGuard().runWithPinGuard`. The PIN UI lives in `auth/`.
- Honor `useReducedMotion` for Moti animations.

## Do not

- Do not call `@/database` functions or write SQL here. Importing types from `@/database` is fine.
  Known gap: `auth/` calls `@/database/auth` and `@/database/settings` directly. Do not add more.
- Do not add route files. Routes belong in `app/`.
- Do not import a sibling domain's internal files. Import from its barrel (`@/components/sales`) or `@/components/ui`.
- Do not hardcode colors, strings or spacing that a token or i18n key already covers.

## Imports

`@/hooks`, `@/stores`, `@/utils`, `@/lib`, `@/types`, `@/constants`. Inside a domain use `./X`. Use `import type` for types.

# types/

Shared TypeScript types. Declarations only.

## Structure and naming

- One file per domain: `<domain>.types.ts` (`credits.types.ts`, `stock-intelligence.types.ts`). UI types go in `ui/*.types.ts`.
- `env.d.ts` and `expo-file-system-shim/` hold ambient declarations.
- `types/index.ts` re-exports domain files. Add new files to it.
  Known gap: some files are not exported there; import those by path (`@/types/<x>.types`).

## Conventions

- Row types mirror database columns in snake_case (`created_at`, `total_credits`).
- Input types are separate from row types: `Customer` and `NewCustomer`.
- Use `interface` for object shapes and unions for fixed value sets.
- Money is typed `number` (whole pesos). The branded `Pesos` type lives in `lib/money.ts`.
- The tsconfig is strict, with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`. Mark optional fields `?` only when the value can be absent, not `undefined`.
- When a database column changes, update its type here in the same change.

## Do not

- Do not put runtime code, constants or logic here.
- Do not import from `@/components`, `@/hooks`, `@/stores` or `@/database`. Types depend on nothing upward.
  Known gap: `constants/onboardingDay.ts` imports a type from `@/components/mascot`. Do not add more.
- Do not duplicate a type that already exists. Search first.

## Imports

Consumers use `import type { X } from '@/types'`, or `@/types/<x>.types` when the barrel lacks it.

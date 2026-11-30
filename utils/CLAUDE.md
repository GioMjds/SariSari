# utils/

Small shared helpers with no feature ownership. Mostly pure functions.

## Structure and naming

- camelCase files (`formatters.ts`, `receipts.ts`, `saleItems.ts`); a kebab-case name exists (`dashboard-metrics.ts`) but prefer camelCase for new files.
- Named exports only, no default exports.
- `utils/index.ts` is the barrel. Add new helper files to it.
  Known gap: `perf.tsx` (`withProf`) is not in the barrel; import it as `@/utils/perf`.
- Tests live in `utils/__tests__/*.test.ts`.

## Conventions

- Keep helpers pure. Pass the clock in with a default so tests can inject it: `getDateRangeFromType(type, now = new Date())`.
- Money formatting delegates to `@/lib/money`; do not reimplement peso formatting.
- Dates: `date-fns` for math, `parseStoredTimestamp` and `getCurrentLocalTimestamp` from `utils/timezone.ts` for stored values.
- Missing input returns `null`, not `NaN` or `0` (`calculateProfit`, `calculateMargin`).
- Receipt and sale-item rules (refs like `SR-0001`, cancelled/credit/cash classification, `soldQty`, `saleProfit`) live in `receipts.ts` and `saleItems.ts`. Reuse them; do not re-derive totals in components.
- A new non-trivial helper ships with a test in `__tests__/`.

## Do not

- Do not access the database or call react-query here.
- Do not add components or JSX (`perf.tsx` is the only exception).
- Do not put feature-specific domain logic here. It belongs in `lib/` or the feature folder.
- Do not add side effects to a helper. Known gap: `dialPhone` and `smsPhone` call Haptics and Linking, and `alert.ts` wraps the modal store. Keep new helpers side-effect free.

## Imports

`@/lib/money`, `@/types`, `@/constants`, `date-fns`. Do not import from `@/components`, `@/hooks` or `@/app`.

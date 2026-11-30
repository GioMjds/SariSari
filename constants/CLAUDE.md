# constants/

Static, side-effect-free values shared across the app.

## Structure and naming

- One file per topic, kebab-case or camelCase (`stocks.ts`, `tabs.ts`, `filters.ts`, `sort-option.ts`). Follow the neighbouring file.
- Export scalar values as `UPPER_SNAKE_CASE` consts (`LOW_STOCK_THRESHOLD` in `stocks.ts`).
- `constants/index.ts` is the barrel. Add new files to it.
- Build-variant flags live in `env.ts`.

## Conventions

- A threshold or option list used in two places becomes a constant. A value used once stays local.
- Types that describe a constant (filter states in `filters.ts`, `Tab` in `tabs.ts`) may live beside it.
- Display text comes from i18n. `tabs.ts` takes a `TFunction` instead of embedding labels; new option tables should do the same.

## Do not

- Do not store secrets, credentials or `.env` values. Only public build flags belong in `env.ts`.
- Do not hold mutable or runtime state. Use `stores/`.
- Do not write SQL or call the database.
- Do not import from `@/components`, `@/hooks` or `@/stores`.
  Known gap: `onboardingDay.ts` imports a type from `@/components/mascot`. Do not add more.

## Imports

Leaf layer. At most `@/types` and `@/lib`.

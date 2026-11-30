# configs/

Runtime setup, not static values (those go in `constants/`).

## Structure and naming

- camelCase `.ts` files, one concern each: the database handle (`sqlite.ts`), startup sequence (`startup.ts`), the unimplemented-route map (`features.ts`), reason lists (`stocktakeReasons.ts`).
- Prefer adding to an existing file when the concern matches. Create a new file only for a new concern.

## Conventions

- `sqlite.ts` exports the single shared `db` handle. Every database module imports it from here.
- `startup.ts` owns the database init order, retry, and `whenDatabaseReady()`. New `initXTable` functions are registered there. The order matters because migrations run during startup.
- `features.ts` holds `UNIMPLEMENTED_FEATURES`, a metadata map keyed by route (title, description, status), and helpers such as `isRouteUnimplemented(route)`. Add a feature there with `satisfies Record<string, FeatureMetadata>` kept intact.
- `perfMark` probes run only when `__DEV__` or `EXPO_PUBLIC_PERF=1`. Do not enable them by default.

## Sensitive: pause and confirm before editing

`startup.ts` and `sqlite.ts`. A wrong init order or a second database handle can corrupt migrations or lock the database.

## Do not

- Do not open a second database with `openDatabaseSync`.
- Do not put business queries or domain logic here. Use `database/` and `lib/`.
- Do not put secrets or API keys here.
- Do not add static lists or thresholds. Use `constants/`.

## Imports

`startup.ts` is the only file that imports `@/database` init functions. Everything else may import `@/constants` and `@/types`.

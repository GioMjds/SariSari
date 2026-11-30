# database/

This is the repository layer: the only place that writes SQL.

## Structure and naming

- One file per domain (`sales.ts`, `credits.ts`, `supplierPayables.ts`). Each exports an `initXTable` function and plain async functions (`insertCustomer`, `getCustomerWithDetails`). No classes.
- `migrations.ts` runs schema upgrades. `seed*.ts` is development data.
- `index.ts` re-exports domain files. Add new domain files to it.
  Known gap: some files are imported by path only (`priceHistory`, `pin-policy`, `seed*`). The SQL files in `migrations/` have no importer; the real migrations are inline in `migrations.ts`.
- Tests live in `tests/database/`.

## Conventions

- Get the handle with `import { db } from '../configs/sqlite'`. Never open another database.
- Queries are parameterized with `?`. Never concatenate values into SQL.
- Use `db.getAllAsync`, `getFirstAsync`, `runAsync`, `execAsync`. Wrap multi-statement writes in `db.withTransactionAsync`.
- Money columns are `INTEGER` whole pesos (`price`, `amount`, `balance`).
- Timestamps are `TEXT`. App-side values come from `getCurrentLocalTimestamp()` in `utils/timezone`.
- IDs: older tables use `INTEGER PRIMARY KEY AUTOINCREMENT`; newer ones use `TEXT` ids from `expo-crypto`. Follow the table you extend.
- A schema change goes in two places: `initXTable` for new installs and a new migration for existing ones.

## Migrations

- Add one new `if (currentVersion < N)` block at the end of `migrations.ts`, with N one higher than the last.
- Make the block idempotent with `PRAGMA table_info` checks, and run it inside `withTransactionAsync`.
- End the block with `await db.execAsync('PRAGMA user_version = N;')`.
- Rebuild a table by creating `*_new`, copying, dropping and renaming, with `foreign_keys` off.
- Never edit an earlier block. Existing devices already ran it.

## Sensitive: pause and confirm before editing

`migrations.ts`, every `init*Table`, `auth.ts`, `pin-policy.ts`, `credits.ts`, `cash.ts`, `financial.ts`, `sales.ts`. These hold PIN data, payments and money.

## Do not

- Do not import React, `@/components`, `@/hooks` or `@/stores`.
- Do not store PINs unhashed, or secrets in plain columns.
- Do not change a table outside `init*Table` and `migrations.ts`.

## Imports

`../configs/sqlite`, `@/types`, `@/constants`, `@/lib` (`payment-channels`, `receipt-storage`), `@/utils/timezone`.

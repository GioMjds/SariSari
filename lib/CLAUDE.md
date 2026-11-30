# lib/

Domain logic and platform services with no UI: money, auth, backup, barcodes, i18n setup, storage helpers.

## Structure and naming

- Flat camelCase or kebab-case files (`payment-channels.ts`, `receipt-storage.ts`, `dueDates.ts`).
- Multi-file services get a folder with `types.ts` and an `index.ts` (`auth/`, `backup/`, `barcodes/`).
- `lib/index.ts` is a partial barrel. Import by path when a file is not exported there.
- Tests live in `tests/lib/`.

## Conventions

- Money is whole pesos (`MONEY_UNIT_DOC` in `money.ts`). Use the branded `Pesos` type with `parsePesosInput` (throws on invalid input) and `formatPesos` / `formatPesosCompact`. Do not format money with raw `toFixed`.
- PIN handling uses `hashPin(pin, salt)` in `auth/crypto.ts` (salted SHA-256). Never store or log a raw PIN or recovery code.
- Key-value persistence goes through the `*Storage.ts` helpers (AsyncStorage or SecureStore), not ad hoc calls. Secrets use SecureStore.
- Backup (Google Drive plus a sync queue) keeps restore and integrity checks. Do not bypass them.
- Functions are plain exports. Prefer pure functions that take their inputs as arguments.

## Sensitive: pause and confirm before editing

`auth/*`, `backup/restore.ts`, `money.ts`, `payment-channels.ts`. Errors here lose data, expose PINs or miscount money.

## Do not

- Do not add JSX or components.
- Do not write SQL here. Use `@/database/<domain>`.
- Do not hold UI state here. Use `stores/`.
- Do not add an import cycle. `lib` is already the most connected layer and has some imports from `database/` and `stores/`; keep new code dependent on `types`, `constants`, `configs` and `utils` first.

## Imports

`@/types`, `@/constants`, `@/configs`, `@/utils`. Reach `@/database` or `@/stores` only where a module in `lib/` already does.

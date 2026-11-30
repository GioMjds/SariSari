# tests/

Jest tests for code that does not sit beside its source.

## Structure and naming

- `tests/<area>/<name>.test.ts(x)`, where the area mirrors the source folder (`app`, `database`, `hooks`, `lib`, `stores`).
- Name files in kebab-case, or mirror the source name when it is a hook or store (`useAuthStore.test.ts`).
- Shared test setup is in `tests/__setup__/`. Global setup is `jest.setup.ts` at the repo root.
- Component and util tests are colocated instead: `components/**/__tests__/` and `utils/__tests__/`.

## Run

- `npm test` runs all tests. `npx jest <path>` runs one file.
- `npm run typecheck` checks types. Run both before calling work done.

## Conventions

- `jest.setup.ts` already mocks `@/configs/sqlite` with an in-memory `better-sqlite3` database (`tests/__setup__/expo-sqlite-mock.ts`), plus Expo and native modules. Do not re-mock them in a test.
- Database tests call real `@/database` functions: run `init*Table()` and `runMigrations`, and call `resetMockDb()` between tests. If you add a table, add it to the reset list in the mock.
- Mock only what the global setup does not: `expo-crypto` ids (`jest.mock('expo-crypto', ...)`), `expo-print`, `expo-sharing`, `expo-file-system` (see `tests/lib/sales-export-pdf.test.ts`).
- Hook tests use `renderHook` and `act` from `@testing-library/react-native`, awaited.
- Screen tests mock `react-i18next`, `expo-router` and `@/database/*` per file (`tests/app/owner-pin-setup.test.tsx`).
- Inject the clock into pure helpers instead of faking timers where possible.
- Test behavior and money totals with concrete numbers, not snapshots of whole outputs.

## Do not

- Do not put product code here.
- Do not call real native modules, the network or a real device database.
- Do not commit tests that depend on the current date or test order.
- Do not skip or delete a failing test to make a change pass. Fix the cause.

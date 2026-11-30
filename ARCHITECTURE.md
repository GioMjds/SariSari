# Architecture

How SariSari app is organized, how its folders depend on each other, and where new code goes. Diagrams are Mermaid, so GitHub renders them inline.

Read next: [README.md](./README.md) for setup, [PRODUCT.md](./PRODUCT.md) for users and strategy, [DESIGN.md](./DESIGN.md) for visual tokens, [CLAUDE.md](./CLAUDE.md) for contributor and AI rules. Each root folder also has its own `CLAUDE.md` with the detailed rules for that folder.

Stack: Expo, React Native, Expo Router, NativeWind, TanStack Query, Zustand, SQLite (`expo-sqlite`), i18next, Jest.

## 1. Layer map

The app is layered. Imports flow downward: a folder may import the ones below it, not the ones above it. Dashed red edges are known gaps (see section 9): they exist today, but new code must not copy them.

```mermaid
flowchart TD
  subgraph UI["UI layer"]
    APP["app/<br/>routes only"]
    CMP["components/<br/>UI and feature hooks"]
  end
  subgraph LOGIC["State and server data"]
    HK["hooks/<br/>TanStack Query"]
    ST["stores/<br/>Zustand"]
  end
  subgraph DATA["Data layer"]
    DB["database/<br/>SQL and migrations"]
    CFG["configs/<br/>db handle and startup"]
    SQL[("SQLite<br/>sarisari.db")]
  end
  subgraph SHARED["Shared, no UI: every layer may import these"]
    LIB["lib/<br/>domain logic and services"]
    UT["utils/<br/>pure helpers"]
    TY["types/"]
    CO["constants/"]
    LOC["locales/<br/>en and tl JSON"]
  end

  APP --> CMP
  CMP --> HK
  CMP --> ST
  HK --> ST
  HK --> DB
  DB --> CFG
  CFG --> SQL
  CFG -->|"startup.ts runs init"| DB
  LOC --> LIB

  APP -.->|"gap"| DB
  CMP -.->|"gap: auth/"| DB
  HK -.->|"gap"| CMP
  DB -.->|"gap"| ST
  CO -.->|"gap"| CMP

  linkStyle 9,10,11,12,13 stroke:#c0392b,stroke-dasharray:4 3,color:#c0392b
```

Strongest real dependencies:

| From         | Mostly imports                                 |
| ------------ | ---------------------------------------------- |
| `app`        | `components`, `hooks`, `utils`, `lib`, `types` |
| `components` | `lib`, `types`, `hooks`, `stores`, `utils`     |
| `hooks`      | `database`, `types`, `lib`, `stores`           |
| `database`   | `configs`, `types`, `lib`, `utils`             |
| `stores`     | `types`, `lib`                                 |

## 2. Folder roles

| Folder        | Role                                                                             | Never holds                                   | Rules                                          |
| ------------- | -------------------------------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------- |
| `app/`        | Expo Router routes. A screen wires a hook to domain components.                  | Reusable components, logic, SQL, helper files | [app/CLAUDE.md](./app/CLAUDE.md)               |
| `components/` | All UI, grouped by domain, plus the feature hook that drives each screen.        | Routes, SQL                                   | [components/CLAUDE.md](./components/CLAUDE.md) |
| `hooks/`      | TanStack Query layer. Wraps `database/` calls, invalidates caches, shows toasts. | SQL, JSX, pure helpers                        | [hooks/CLAUDE.md](./hooks/CLAUDE.md)           |
| `stores/`     | Zustand client state (cart, toasts, auth lockout, view mode).                    | Database rows, SQL, money math                | [stores/CLAUDE.md](./stores/CLAUDE.md)         |
| `database/`   | Repository layer. The only place that writes SQL. Owns schema and migrations.    | React, UI, hooks, stores                      | [database/CLAUDE.md](./database/CLAUDE.md)     |
| `configs/`    | Runtime setup: the single `db` handle, startup order, feature map.               | Business queries, secrets                     | [configs/CLAUDE.md](./configs/CLAUDE.md)       |
| `lib/`        | Domain logic and platform services: money, auth, backup, barcodes, i18n setup.   | JSX, SQL, UI state                            | [lib/CLAUDE.md](./lib/CLAUDE.md)               |
| `utils/`      | Small pure helpers: formatters, receipts, sale items, timezone.                  | DB access, react-query, components            | [utils/CLAUDE.md](./utils/CLAUDE.md)           |
| `types/`      | Shared TypeScript types.                                                         | Runtime code, constants                       | [types/CLAUDE.md](./types/CLAUDE.md)           |
| `constants/`  | Static, side-effect-free values.                                                 | Secrets, runtime state, SQL                   | [constants/CLAUDE.md](./constants/CLAUDE.md)   |
| `locales/`    | i18next JSON. `en` is the default, `tl` is the translation.                      | Code, a key in one language only              | [locales/CLAUDE.md](./locales/CLAUDE.md)       |
| `tests/`      | Jest tests for app, database, hooks, lib and stores.                             | Product code, real native calls               | [tests/CLAUDE.md](./tests/CLAUDE.md)           |

Outside the layers: `assets/` (fonts and images), `android/` (generated native project), `docs/` (activity log, decisions, screenshots), `scripts/` and `plugins/` (tooling), `obsidian-vault/` (notes and mirrored decision records).

## 3. App startup

`RootLayout` renders nothing but a gate until the database and fonts are ready. If the database fails after 3 attempts, the user sees a retry screen instead of a broken app.

```mermaid
flowchart TD
  RL["app/_layout.tsx<br/>RootLayout"] --> UB["hooks/useAppBootstrap"]
  UB --> FN["Load fonts"]
  FN --> INIT["configs/startup.ts<br/>initializeDatabases"]
  FN --> I18["lib/i18n.ts<br/>initI18n"]
  INIT --> TB["11 init functions<br/>in a fixed order"]
  TB --> MG["runMigrations<br/>PRAGMA user_version"]
  MG --> VW["initCashMovementsView"]
  VW --> DBR["dbReady"]
  INIT -->|"fails 3 times"| ERR["DatabaseErrorScreen<br/>with retry"]
  I18 --> UIR["uiReady"]
  UIR --> SPL["Hide splash"]
  DBR --> PV["Providers<br/>Query, Guide, OwnerPinGuard, AppLockGate"]
  PV --> RT["Stack routes<br/>plus Toast and GlobalModal"]
```

In development only, `seedDatabase()` adds sample data after the tables are ready.

## 4. Data flow: read and write

A screen never talks to SQL. It reads through a hook, and a write goes through a mutation that refreshes the affected queries.

```mermaid
sequenceDiagram
  participant R as app route
  participant F as components feature hook
  participant H as hooks data hook
  participant D as database domain file
  participant Q as configs db handle
  participant T as stores ToastStore

  Note over R,Q: Read path
  R->>F: useSaleDetails(id)
  F->>H: useQuery with a query key
  H->>D: queryFn calls getX
  D->>Q: db.getAllAsync with ? params
  Q-->>D: rows
  D-->>H: typed rows
  H-->>F: data
  F-->>R: derived values and actions

  Note over R,T: Write path
  R->>F: user action
  F->>F: runWithPinGuard when owner only
  F->>H: mutate
  H->>D: write function
  D->>Q: runAsync inside a transaction
  H->>H: invalidateQueries for every affected key
  H->>T: addToast with i18n.t message
```

## 5. Where does new code go?

```mermaid
flowchart TD
  S{"What are you adding?"} --> A{"A route or URL?"}
  A -->|"yes"| R["app/<br/>kebab-case file"]
  A -->|"no"| B{"Renders UI?"}
  B -->|"yes"| C["components/domain/<br/>PascalCase plus index.ts export"]
  B -->|"no"| D{"Writes SQL or changes the schema?"}
  D -->|"yes"| DB["database/domain.ts<br/>plus a migration for schema changes"]
  D -->|"no"| E{"Calls the database from React?"}
  E -->|"yes"| H["hooks/useX.ts<br/>query, mutation, invalidate, toast"]
  E -->|"no"| F{"Client state shared across screens?"}
  F -->|"yes"| ST["stores/"]
  F -->|"no"| G{"User-facing text?"}
  G -->|"yes"| LOC["locales/en and locales/tl<br/>same keys in both"]
  G -->|"no"| I{"Static value or option list?"}
  I -->|"yes"| CO["constants/"]
  I -->|"no"| J{"Runtime setup or startup order?"}
  J -->|"yes"| CF["configs/"]
  J -->|"no"| K{"Type only?"}
  K -->|"yes"| TY["types/domain.types.ts"]
  K -->|"no"| L{"Small, pure, no feature owner?"}
  L -->|"yes"| UT["utils/ plus a test"]
  L -->|"no"| LB["lib/<br/>domain logic or platform service"]
```

## 6. Adding a feature, in order

Build from the bottom up so each step has something to import.

```mermaid
flowchart TD
  T1["1. types/<br/>row and New types"] --> T2["2. database/<br/>initXTable plus migration"]
  T2 --> T3["3. hooks/<br/>query and mutation"]
  T3 --> T4["4. locales/<br/>en and tl keys"]
  T4 --> T5["5. components/<br/>UI plus feature hook"]
  T5 --> T6["6. app/<br/>route with withProf"]
  T6 --> T7["7. tests/<br/>database, hook, screen"]
  T7 --> T8["8. docs/activity-log.md"]
```

A schema change needs both `initXTable` (fresh installs) and a new `if (currentVersion < N)` block at the end of `database/migrations.ts` (existing installs). Never edit an earlier migration block.

## 7. Naming conventions

| Kind                 | Convention                                                | Example                                                       |
| -------------------- | --------------------------------------------------------- | ------------------------------------------------------------- |
| Route file or folder | kebab-case                                                | `app/settings/sales-export.tsx`                               |
| Folder's own route   | `index.tsx`, adds no URL segment                          | `app/(edit-forms)/add-product/index.tsx`                      |
| Dynamic route        | `[name].tsx`, named for what it identifies                | `sale-details/[id].tsx`, `supplier-payables/[supplierId].tsx` |
| Route group          | `(group)/`, parentheses stay out of the URL               | `app/(tabs)/sales/pos.tsx` is `/sales/pos`                    |
| Layout               | `_layout.tsx`, not a route                                | `app/(tabs)/_layout.tsx`                                      |
| Component            | PascalCase `.tsx`                                         | `components/sales/SaleRow.tsx`                                |
| Feature hook         | `useX.ts` beside its components                           | `components/sales/sale-details/useSaleDetails.ts`             |
| Data hook            | `hooks/useX.ts`, one domain per file                      | `hooks/useCategories.ts`                                      |
| Store                | `XStore.ts` or `useXStore.ts`                             | `stores/CartStore.ts`, `stores/useAuthStore.ts`               |
| Database domain      | camelCase or kebab-case, one per domain                   | `database/supplierPayables.ts`                                |
| Type file            | `<domain>.types.ts`                                       | `types/credits.types.ts`                                      |
| Locale file          | `<namespace>.json`, same name in `en` and `tl`            | `locales/en/sales.json`                                       |
| Barrel               | `index.ts` with `export * from './X'`                     | `components/sales/index.ts`                                   |
| Test                 | `*.test.ts(x)` in `tests/<area>/` or a local `__tests__/` | `tests/database/payment-proofs.test.ts`                       |
| Markdown             | kebab-case, except root conventions                       | `docs/activity-log.md`                                        |

Imports use the `@/` alias (repo root) across folders and `./` inside a domain.

## 8. Sensitive areas

Pause and confirm with the owner before changing any of these, as the root [CLAUDE.md](./CLAUDE.md) requires:

- Schema and migrations: `database/migrations.ts`, every `init*Table`, `configs/startup.ts`.
- Auth and PINs: `lib/auth/*`, `database/auth.ts`, `database/pin-policy.ts`, `stores/useAuthStore.ts`.
- Money and payments: `lib/money.ts`, `lib/payment-channels.ts`, `database/credits.ts`, `database/cash.ts`, `database/financial.ts`, `database/sales.ts`, `stores/CartStore.ts`.
- Backup and restore: `lib/backup/restore.ts`.

Money is whole pesos. Format and parse it only through `lib/money.ts`.

## 9. Known gaps

These break the layer rules above and exist for historical reasons. Do not copy them, and move them when you touch the file.

- `app/` imports `@/database` in four screens: `(tabs)/sales/pos.tsx`, `settings/owner-pin-setup.tsx`, `settings/permit-form.tsx`, `settings/permits.tsx`.
- `components/auth/` calls `@/database/auth` and `@/database/settings` directly.
- `hooks/` imports `components/` in two places. Check before extending.
- `database/` imports `stores/` in one place.
- `constants/onboardingDay.ts` imports a type from `@/components/mascot`.
- Several barrels are incomplete (`hooks/index.ts`, `stores/index.ts`, `types/index.ts`, `database/index.ts`, `lib/index.ts`). Import those files by path.
- `database/migrations/*.sql` has no importer. The real migrations are inline in `database/migrations.ts`.

## 10. Maintaining this document

- Update it when a root folder is added, removed or changes role, or when a layer rule changes. Update the matching folder `CLAUDE.md` in the same change.
- Re-check the layer map and the import table with this command (relative `../` imports are counted too, so treat numbers as approximate):

```bash
for f in app components hooks stores lib database utils types constants configs; do
  echo "== $f"
  grep -rhoE "from '(@/|\.\./)(app|components|hooks|stores|lib|database|utils|types|constants|configs|locales)\b" "$f" \
    --include=*.ts --include=*.tsx | sed -E "s/from '(@\/|\.\.\/)//" | sort | uniq -c | sort -rn
done
```

- A new import from a lower layer to a higher one is a new gap. Either fix it or add it to section 9.
- Log structural changes in `docs/activity-log.md`.

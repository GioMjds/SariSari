# Next task: continue tab navigation performance

Picks up the plan in `C:\Users\giomj\.claude\plans\polymorphic-soaring-cake-of-009f4a1d-9cb5-4ca7-b07c-998ed6d2095b.md`. Log of finished work: `docs/activity-log.md`.

## Done

- Tier 1 (commit `f4b8653`, plus parts in `e2c1b93`): no more `refetchType: 'all'`; cash sales skip credit keys; removed duplicate refetch after stock writes.
- Tier 2 (commit `a110f76`, user's commit): `subscribed: useIsFocused()` on Home, Receipts, Inventory products/movements/restock, More.
- MotiView to View in `components/inventory` (commit `3a0df67`).

## Open blockers

- 3 database suites fail: `no such table: digital_transactions` (`credit-limit`, `price-correction`, `credit-void-aging-loyalty`). Caused by the E-Services migration in progress, not by perf work. Fix or confirm with the user before trusting the full suite.
- Typecheck: `utils/formatters.ts:65` (not all code paths return). Pre-existing.
- Shake feedback on the ledger form was removed with Moti. Decide: keep removed, or restore with `Animated`.
- Nothing measured on a device yet for Tier 1 or 2. User reports the inventory change is faster; get numbers per action (first tap, repeat tap, after a sale).

## Next steps, in order

1. **Tier 3 (small fixes), not started:**
   - `app/(tabs)/inventory/products.tsx:134`: remove the `useFocusEffect` that calls `refetchProducts()` on every focus.
   - `hooks/useInventoryOverview.ts:39,68`: `Date.now()` is a memo dependency, so the O(N) loop re-runs every render. Compute the day once, not per render.
   - `app/(tabs)/inventory/products.tsx`: debounce the search (SearchBar `debounceMs`, as Ledger does at 200 ms).
   - `components/sales/pos/CheckoutModal.tsx:68`: stop calling `useCart()` a second time; pass values down from `pos.tsx`.
   - `components/layout/StyledTab.tsx:352`: stable per-tab `onPress`, so `memo` works.
   - `useCart.ts:25` and `useParkedCarts.ts:161`: shared module-level empty-array constant instead of `?? []`.
   - Per change: `npx tsc --noEmit`, `npx jest`, log entry in `docs/activity-log.md`. Commit only named paths (`git commit -- <paths>`), and check `git log -1 --stat` first; the user's commits have swept my files before.

2. **Tier 4 (slim mount queries):**
   - Remove `useTodayStats` from `useCart` after grepping that POS and CheckoutModal never read it.
   - `useBarcodeResolver`: per-scan lookup instead of loading all products. Behavior change; test the continuous scanner first.
   - POS customer list: `enabled: visible` so it loads only when the picker opens.
   - Count-only queries: `GettingStartedCard` (customer count), More (`getRepriceFlags` length), header alert badge. Use `COUNT(*)` or `enabled` gates.
   - Inventory: split mutation-only `useProducts()` / `useCategories()` from list queries; mount sheets and modals only when open.
   - More: move `listAutoSnapshots` (synchronous file-system calls) off the mount path.

3. **Tier 5 (needs explicit user approval first):**
   - `database/sales.ts` `getAllSales`: page or limit for Receipts (sensitive file).
   - `database/credits.ts` `getAllCustomers`, `getCollectionQueue`: lighter queries (sensitive file).
   - Move DELETEs out of read paths: `getParkedCarts` (`database/parkedCarts.ts`), `listReorderRecommendations` (`database/stock-intelligence.ts:181`).
   - Indexes: `products(LOWER(name))` or a stored lowercase column; `products(category)`. Each is a new migration block in `database/migrations.ts` (sensitive).

4. **Shared UI MotiView (optional, ask first):** `components/ui` (Modal, Toast, SearchBar, Pagination, MoneyText, StatusStamp) renders on every tab.

## Rules to keep

- Ask before touching sensitive files: `database/migrations.ts`, `init*Table`, `auth.ts`, `pin-policy.ts`, `credits.ts`, `cash.ts`, `financial.ts`, `sales.ts`, `configs/startup.ts`, `configs/sqlite.ts`.
- Measure in a release build with `EXPO_PUBLIC_PERF=1`. Dev timings are inflated by per-query logging and `EXPLAIN`.
- Do not add a second cache layer; React Query already caches.
- Do not auto-commit docs or activity logs.

## Start here next session

Ask the user: are the 3 failing database suites expected to stay failing, and what are the device numbers for the last change? Then begin Tier 3, item 1.

---
title: ADR-007 Permit Tracker and Sales Export
description: Owner-defined permit records with expiry reminders and a monthly sales export, for challenge 16. Tracker and exporter only, no official receipts.
type: adr
status: proposed
tags: [adr, architecture, permits, export, sqlite, offline-first]
created: 2026-11-29
---

## Status

Proposed on 2026-11-29. Not built. Resolves the first slice of challenge #16 in `docs/store-owner-challenges.md`. The permit list and what lenders ask for are the owner's input, not pilot-validated.

## Context

Owners hold a few permits (DTI Business Name Registration, Barangay Business Clearance, Mayor's / Business Permit, BIR Registration) and lose track of expiry dates. Lenders, suppliers, and programs ask for proof the store runs and sells. The app already holds the sales data. Only a BIR-registered business can issue a valid official receipt, so the app must not issue one or imply it does.

## Decision

1. **Tracker and exporter only.** No official receipt issuing, no tax computation, no plain sales slips.
2. **Migration v31, one table `store_permits`.** Permit types are owner-defined. The four common permits are one-tap presets that only prefill `name`.

   ```sql
   CREATE TABLE IF NOT EXISTS store_permits (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     permit_number TEXT,
     expires_on TEXT,
     remind_days_before INTEGER NOT NULL DEFAULT 30
       CHECK(remind_days_before >= 0),
     photo_path TEXT,
     archived_at TEXT,
     created_at TEXT NOT NULL
   );
   ```

   - `expires_on` is `YYYY-MM-DD`. NULL means the permit does not expire.
   - `permit_number` is optional because an owner may not know it yet.
   - `photo_path` holds one photo under `receipts/`, saved with `saveStagedReceipt` in `lib/receipt-storage.ts`.
   - Delete is soft (`archived_at`), matching `supplier_empties`.

3. **Reminders.** A local scheduled notification at `expires_on` minus `remind_days_before`, rebuilt on save and on app start (a restore clears scheduled notifications). `lib/notifications.ts` has no scheduled-date trigger today, so this is new code.
4. **Permits screen.** A new screen with a first-run guide shown once, dismissible, and re-openable. The dismiss flag follows `lib/gettingStartedStorage`.
5. **Sales export.** One PDF of monthly totals for 3, 6, or 12 months or a custom range, with 6 months the default, chosen at export time. Totals follow the existing rule: cash sales only, `cancelled_at IS NULL`, utang excluded. `database/reports.ts` groups by day today, so a new month-grouped query is needed. The PDF and share flow copies `lib/pdfGenerator.ts`. `DateRangeType` is not widened.

## Decision: photo backup (Option A, chosen 2026-11-29)

Local snapshots copy only `sarisari.db` (`lib/backup/snapshots.ts`). The Drive upload sends only the DB bytes (`performCloudUpload`). `createBackupBundle` has no caller, so nothing zips the `receipts/` folder, although `performRestore` can read a zip with receipts. A permit photo would be lost on a phone wipe, as are existing expense receipt photos.

- **A. Include `receipts/` in snapshots and Drive via `createBackupBundle`.** Fixes permits and expense receipts and challenge #2. Changes the backup format and the restore paths. Larger and riskier.
- **B. Store a small permit photo as a BLOB in `store_permits`.** Rides the existing DB backup. Needs image resizing and `expo-image-manipulator` is not installed. Bloats every snapshot.
- **C. Ship without photo backup and warn the owner.** Smallest. Leaves the loss risk in place.

Chosen: A, as its own change before the permits screen ships. Variant A2 (a separate `receipts.zip` sidecar, DB format unchanged) is specified in [[ADR-008-receipt-photo-backup-sidecar]].

## Consequences

- Owner sees every permit and its expiry in one place, and can hand over a sales page without help.
- The permits screen waits on the backup change (Option A), so photos are never stored without a backup path.
- Success is a hypothesis: owner finds a permit or its expiry in under 10 seconds, and a lender accepts the export. Validate in owner interviews.

## Deferred

- Supplier receipt photos, net income view, loan-readiness bundle, permit info note.
- Multiple photos per permit.

## Related

- [[ADR-004-supplier-payables]]
- [[ADR-006-supplier-empties-ledger]]
- [[decisions-moc]]

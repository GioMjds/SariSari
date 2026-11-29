---
title: ADR-008 Receipt Photo Backup Sidecar
description: Back up the receipts/ photo folder as a separate zip beside the DB snapshot and in Drive, so photos survive a phone loss without changing the DB backup format.
type: adr
status: accepted
tags: [adr, architecture, backup, receipts, offline-first]
created: 2026-11-29
---

## Status

Accepted on 2026-11-29. Build in progress. Required before the permits screen in [[ADR-007-permit-tracker-and-sales-export]]. Also closes the photo half of challenge #2 in `docs/store-owner-challenges.md`.

## Context

Local snapshots copy only `sarisari.db` (`lib/backup/snapshots.ts`). The Drive upload sends only the DB bytes (`performCloudUpload`). `restoreFromLocal` copies the snapshot file straight over the live DB and `validate()` expects raw SQLite. `createBackupBundle` and `performRestore` (the only zip-aware path) have no callers. Photos in `receipts/` (expense receipts today, permit photos next) are lost on a phone wipe.

## Decision

1. **Sidecar, not a combined zip (A2).** The `.db` snapshot and the Drive DB file keep their format. Photos go in a separate `receipts.zip`.
2. **Archive helper.** `lib/backup/bundle.ts` gets `createReceiptsArchive` and `extractReceiptsArchive`, using `fflate` and the same manifest and `canonicalReceiptPathOrThrow` checks as the existing bundle code. Only canonical `receipts/<basename>` files are included.
3. **Local.** After `createLocalSnapshot`, write one `receipts_latest.zip` next to the snapshots. Photos are not versioned, so no rolling copies. Skip when `receipts/` is empty. The disk-space check counts the zip size.
4. **Drive (deferred 2026-11-29, not built).** Existing Drive code sends the DB as a base64 string and writes the download back as UTF-8 text, so cloud DB backup does not work today. The photos zip waits until that is fixed. Planned design: a second file `sarisari_receipts.zip` next to `sarisari_backup.db`, uploaded after the DB upload. A photo upload failure never fails or rolls back the DB upload. It is reported as partial. Upload only when the photo set changed since the last sync, using the file count and newest modification time.
5. **Restore.** Photos restore before the DB overwrite, because the DB step reloads the app. The photo step reuses the backup-and-rollback loop in `performRestore`. A missing photos zip lets the DB restore proceed and tells the owner photos were not restored.
6. **Old backups.** A backup with no photos zip restores exactly as today.

## Alternatives Considered

### A1. One zip holding DB and photos

- _Pros:_ One file, one version, matches `createBackupBundle`.
- _Cons:_ Changes snapshots, Drive, `validate()`, the safety copy, and both restore paths. Old `.db` snapshots need a compatibility path.
- _Decision:_ Rejected because it puts the tested DB restore path at risk.

### B. Photo as a BLOB in the DB / C. Ship without photo backup

- _Decision:_ Rejected in ADR-007. B bloats every snapshot and needs `expo-image-manipulator`. C leaves the loss risk.

## Consequences

- Photos survive a phone loss. The DB restore path is untouched.
- Two files can drift apart. A restore can bring back DB rows whose photo is missing, so screens must show a placeholder for a missing file.
- Drive upload reads the zip into memory as base64. Large photo sets could be slow or run out of memory. Needs a size check on a real device.
- Open: encryption of the zip. Check how the manual encrypted backup (vault feature 17) handles it before building.

## References

- Code: `lib/backup/snapshots.ts`, `lib/backup/scheduler.ts`, `lib/backup/googleDrive.ts`, `lib/backup/restore.ts`, `lib/backup/bundle.ts`, `lib/receipt-storage.ts`
- Related: [[ADR-007-permit-tracker-and-sales-export]], [[decisions-moc]]

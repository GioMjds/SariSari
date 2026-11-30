---
title: ADR-012 E-Service Proof Screenshot
description: Require a customer phone and a transaction screenshot on cash-in and cash-out records so owners can settle GCash and Maya disputes from the E-Services ledger.
type: adr
status: accepted
tags: [adr, e-services, receipts, schema]
created: 2026-11-30
---

## Status

Accepted on 2026-11-30. Schema migration v34 approved by the owner through plan approval.

## Context

Owners log GCash, Maya and load transactions in the E-Services ledger after doing them in the real app. Customers dispute transfers ("I never got it", wrong number). The ledger kept no screenshot and the phone number was optional, so the owner had no proof. Photos already have a home: `receipts/` with `lib/receipt-storage.ts`, covered by the sidecar backup in [[ADR-008-receipt-photo-backup-sidecar]]. [[ADR-010-payment-proof-and-channel]] set the pattern.

## Decision

1. **Cash-in and cash-out:** customer phone and one screenshot are required. **E-load:** phone required, screenshot optional. **Float added and adjustment:** neither. Reference number stays optional everywhere.
2. **One image per record.** New nullable column `digital_transactions.proof_path` (migration v34) holds the relative path under `receipts/`. No child table.
3. **Enforced in `createDigitalTransaction`** through `assertProofRequirements` in `lib/digitalServices.ts`, not only in the form. The image is copied before the transaction and removed again if the insert fails.
4. **Voiding keeps the file.** The record is the dispute evidence.
5. **Search by phone.** `listDigitalTransactions` takes a `search` string. `phoneSearchTail` drops the `0` or `63` prefix so `0917...`, `+63917...` and `917...` match the same stored number. It combines with the date range.
6. **Screen:** phone search bar, compact wallet chips, one card per record with thumbnail, phone, amount, time and a green or red proof mark. Tapping a card opens a sheet with the full screenshot and a Void action.
7. Existing records have no screenshot and show "No proof". The rules apply to new records only.

## Consequences

- Screenshots ride the existing receipts backup, so no backup change.
- Phone numbers stay stored as typed. Search normalises at query time, so no backfill.
- No camera capture, no pinch-zoom, no editing proof after save, no customer name field.
- `expo-image-picker` is not listed in `app.json` plugins. Check the iOS photo permission string before shipping iOS.

---
title: ADR-010 Payment Proof and Bank Channel
description: Attach proof images and a bank or e-wallet name to utang payments so owners can settle "I already paid" disputes from the customer ledger.
type: adr
status: accepted
tags: [adr, utang, payments, receipts, schema]
created: 2026-11-29
---

## Status

Accepted on 2026-11-29. Schema migration v32 approved by the owner.

## Context

Utang payments store only `payment_method` (cash, bank_transfer, other). When a suki says "I already paid", the owner has no evidence. Photos already have a home: `receipts/` with `lib/receipt-storage.ts`, covered by the sidecar backup in [[ADR-008-receipt-photo-backup-sidecar]].

## Decision

1. **Cash:** proof images are optional. **Bank transfer:** at least one proof image and a channel are required. **Other:** neither.
2. **Many images per payment, max 5.** New child table `payment_proofs(id, payment_id, relative_path, slot 0-4, created_at)` with `ON DELETE CASCADE`, same shape as `financial_entry_receipts`.
3. **Channel** is one new nullable column `payments.channel`. It holds a key from `lib/payment-channels.ts` (`PAYMENT_CHANNELS`) or the free text typed under "Other". Add a bank or e-wallet by adding one line to that list.
4. **Enforced in `insertPayment`**, not only in the form. Images are copied before the transaction and removed again if the insert fails. `deletePayment` removes the files after the commit.
5. **Viewing:** the customer ledger payment row shows the channel and a proof count. Tapping it opens `PaymentProofModal`.
6. Existing payments are unchanged. The bank-transfer rules apply to new payments only.

## Consequences

- Proof images ride the existing receipts backup, so no backup change.
- Deleting a customer cascades the proof rows but leaves the image files behind. Accepted for now; a sweep of unreferenced `proof-*` files can be added later.
- Supplier payables payments are out of scope.
- No camera capture and no editing proof after save.

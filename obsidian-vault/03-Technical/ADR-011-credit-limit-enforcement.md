---
title: ADR-011 Credit Limit Enforcement
description: Block over-limit utang at sale time unless the owner approves with the PIN, using a store default limit and one overdue rule across all screens.
type: adr
status: accepted
tags: [adr, utang, credit-limit, owner-pin]
created: 2026-11-30
---

## Status

Accepted on 2026-11-30. No schema migration: the new settings use the existing `app_settings` key/value table.

## Context

Challenge 1 in [[store-owner-challenges]] (utang never collected). The code showed the limit as a meter and warned at checkout, but nothing stopped the sale. The hard-block path existed but was dead: nothing ever wrote `customers.block_on_exceed`. `insertSale` had no check, so any caller could skip the UI. Most suki have no limit set at all.

Utang numbers also disagreed between screens: voided credits still counted as owed, and overdue days came out three different ways.

## Decision

1. **Store default limit.** `app_settings.default_credit_limit` (whole pesos). A suki's own `credit_limit` overrides it. Unset or 0 means no default.
2. **One store-wide switch.** `app_settings.block_over_limit`, on unless stored as `0`. The per-suki `block_on_exceed` column is no longer read.
3. **Block with owner approval.** Over-limit credit cannot be rung up unless the owner records an override reason through the existing `credit_limit_override` PIN action. With the switch off, the old soft warning stays.
4. **Server-side backstop.** `insertSale` throws when a credit sale exceeds the effective limit and carries no override reason. `OverrideReasonCode` is only ever set by the limit override flow.
5. **Settings are owner-gated.** Changing the default or the switch goes through the same `credit_limit_override` PIN action, so a helper cannot raise the limit.
6. **Cancelled credits are not owed.** Every outstanding query excludes `status = 'cancelled'`. `isOpenCredit` in `lib/creditDetails.ts` does the same for lists, the payment form and the statement PDF.
7. **One overdue rule.** Days overdue is the oldest unpaid credit past its `due_date`, using the local date, in whole days. Overdue means one day or more. The per-suki `overdue_threshold_days` is no longer used for the overdue flag.
8. **Payment guard.** `insertPayment` rejects zero, negative and over-balance amounts, so the payment row and its allocations always add up.

## Consequences

- A suki with no limit and no store default is never blocked. Owners must set a default for enforcement to start.
- A trusted suki over the limit needs the owner PIN each sale. There is no per-suki "no limit" state while a store default exists; raising that suki's own limit is the way out.
- Aging report still buckets by sale age, not days overdue. That is the usual receivables meaning; the labels say days.
- Payments already made on a voided credit sale are left as they are and not refunded automatically.
- Loyalty tier and its counts still use rough numbers. Not part of this change.

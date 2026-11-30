---
title: ADR-013 E-Service Provider Logos and Full-Screen Forms
description: Pick wallets and e-load networks from a logo grid and move New Wallet and Record E-Service from bottom sheets to full screens.
type: adr
status: accepted
tags: [adr, e-services, schema, ui]
created: 2026-11-30
---

## Status

Accepted on 2026-11-30. Schema migration v35 approved by the owner through plan approval.

## Context

Owners typed a wallet name by hand, and the ledger showed no brand. Logos already exist in `assets/images/bank-transfer/` (mapped in `lib/payment-channels.ts`) and `assets/images/e-load/`. Both forms were cramped bottom sheets. Builds on [[ADR-012-e-service-proof-screenshot]].

## Decision

1. **Two full-screen routes** replace the sheets: `app/settings/e-services-wallet-new.tsx` and `app/settings/e-services-record.tsx` (param `type`). Logic lives in `useNewWalletForm` and `useRecordEServiceForm`. The ledger buttons push to them.
2. **New Wallet is logo first.** A grid of banks and e-wallets, a grid of load networks, and an Other tile. The name auto-fills from the provider and stays editable.
3. **Schema v35:** `digital_wallets.provider` (provider key) and `digital_transactions.network` (customer network, e-load only). `wallet_type` and its CHECK are unchanged; `walletTypeForProvider` maps a provider to an existing type.
4. **Registry:** `lib/eload-networks.ts` for networks; `lib/walletProviders.ts` resolves a logo or label from either list. `lib/payment-channels.ts` is reused unedited.
5. **Logos shown** in wallet chips, record cards, the detail sheet and the wallet and network pickers through `ProviderLogo`. Wallets created before v35 show a generic icon.
6. Network is optional on e-load. Other record types ignore it.

## Consequences

- Provider keys are stored as text, so adding a logo is one list entry.
- Large source images (BPI, Chinabank, ShopeePay) may need downscaled copies if the grid scrolls poorly.
- `load-3.svg` renders through expo-image and is untested on device.
- No wallet editing, so an old wallet cannot gain a provider yet.

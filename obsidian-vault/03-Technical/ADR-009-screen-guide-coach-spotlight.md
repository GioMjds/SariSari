---
title: ADR-009 Screen Guide Coach Spotlight
description: One reusable spotlight guide, styled with the Sari mascot and app tokens, replaces ad-hoc per-tab help cards and plays once per screen.
type: adr
status: accepted
tags: [adr, ui, onboarding, guides, i18n]
created: 2026-11-29
---

## Status

Accepted on 2026-11-29. Built on branch `ui/guide-detour-overlay`. Not yet verified on a device.

## Context

New users, and existing users who never opened a screen, had only a "?" and a text card per screen. `components/inventory/TabGuide.tsx` was an inventory-only collapsible card that was easy to skim past. A generic spotlight tour existed in `components/guides/` but used green, system fonts, hardcoded English and was not mounted anywhere.

## Decision

1. **Coach spotlight.** The real element stays lit. A Sari mascot and one short line sit in a bubble with a caret, progress dots and one large button. Chosen over a swipeable intro sheet, a sheet-plus-spotlight hybrid and tap-only hotspots.
2. **Registry-driven.** `components/guides/registry.ts` lists guides and their target ids. Text lives in `locales/{en,tl}/guides.json`, keyed by target id, so a new guide is one registry entry, one locale entry, a `GuideTarget` and a `useScreenGuide` call.
3. **Focus-based start.** `useScreenGuide` uses `useFocusEffect`. Inventory sub-tabs stay mounted off-screen, so mount-based start would fire for hidden tabs. The focused screen also registers itself as the active guide.
4. **Replay.** A round "?" in `StoreHeader`, beside the bell, replays the active screen's guide and hides when none is active. It reads a tiny external store, so the memoized header does not re-render on focus changes.
5. **Once per screen for everyone.** Stored in AsyncStorage as `guide:<id>:v<version>`. Storage failure counts as seen. Bumping `version` re-shows a guide.
6. **TabGuide removed.** Its Movements and Restock content moved into the registry. Saved `tab_guide_seen_*` flags are ignored, so those two inventory guides replay once.

## Consequences

- Guides cannot spotlight elements inside `Sheet` or `Modal`, which render above the overlay.
- A target missing after about one second is skipped (for example the first receipt row on an empty list).
- Mounted in `app/_layout.tsx` inside `AppLockGate`, so the PIN lock stays on top.
- Related: [[ADR-001-inventory-tab-architecture]].

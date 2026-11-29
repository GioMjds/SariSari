---
title: ADR-009 Screen Guide Coach Spotlight
description: One reusable spotlight guide lights real tappable components on a black dim, connects screens, and always ends on a "your turn" step whose lit button works.
type: adr
status: accepted
tags: [adr, ui, onboarding, guides, i18n]
created: 2026-11-29
updated: 2026-11-29
---

## Status

Accepted on 2026-11-29 and revised the same day (v2). Built on branch `ui/guide-detour-overlay`. Not yet verified on a device.

## Context

New users, and existing users who never opened a screen, had only a "?" and a text card per screen. `components/inventory/TabGuide.tsx` was an inventory-only collapsible card that was easy to skim past.

The first pass of the guide spotlighted summary containers and ended on a plain "Got it". The owner asked for five things:

- a black dim
- spotlights on the real buttons and tabs
- steps that show how screens connect
- a lead-in to each screen's first action
- an ending that tells the user to carry on alone

## Decision

1. **Coach spotlight.** The real element stays lit. A Sari mascot and one short line sit in a card with a caret, progress dots and one large button.

2. **Black dim with rounded holes.**
   - An SVG `Mask` cuts rounded holes in a black layer at 0.72 opacity.
   - A mask is used instead of an even-odd path so that adjacent holes, such as tabs, never cancel each other out.
   - Touches are blocked by plain Views, not by the SVG.

3. **Component-based targets.** Guides light the things the owner taps: bottom tabs (`tab.*`), sub-tab labels (`subtab.*`), the inventory FAB, first list rows, and primary buttons. Summary cards are not lit.
   - The tabs and sub-tabs are wrapped once, in `StyledTab` and `SubTabControl`, so every guide can point at them.
   - `GuideTarget` takes `radius` and `padding`.

4. **Connection steps.** A step may list several targets.
   - Example: on POS, Receipts, Inventory, Customers and Home light together, explaining that one sale updates all of them.
   - Targets whose rect is off-screen are dropped. This covers frozen tabs and sub-tab labels scrolled out of view.

5. **Always end with "your turn".**
   - `stepsOf(id)` appends a final step from the registry's `firstAction`, with copy at `<guideId>.yourTurn`.
   - The step is never skipped. If its target is missing, for example in an empty store, the card shows centered with no hole.
   - Elements that never appear together, such as a list button and its empty-state twin, share one id.

6. **Tap-through.** On the final step the hole is open.
   - `GuideTarget`'s `onTouchEnd` calls `touched(id)`, which marks the guide seen before the press runs its own action, so a navigating press cannot replay the guide.
   - Home ends on New sale, which opens POS, whose own guide then starts.

7. **Registry-driven.** `components/guides/registry.ts` lists guides with steps `{ key, targets }` and `firstAction`.
   - Text lives in `locales/{en,tl}/guides.json`.
   - Guides: `home`, `pos`, `receipts`, six `inventory.*`, `customers.all`, `customers.collection`.

8. **Focus-based start.** `useScreenGuide` uses `useFocusEffect`.
   - Inventory sub-tabs stay mounted off-screen, so a mount-based start would fire for hidden tabs.
   - The focused screen also registers itself as the active guide.

9. **Replay.** A round "?" in `StoreHeader`, beside the bell, replays the active screen's guide. It reads a tiny external store, so the memoized header does not re-render.

10. **Once per screen for everyone.**
    - Stored in AsyncStorage as `guide:<id>:v<version>`.
    - A storage failure counts as seen.
    - Versions stay at 1 because nothing has shipped.

11. **TabGuide removed.** Its Movements and Restock content moved into the registry.

## Consequences

- Guides cannot spotlight elements inside `Sheet` or `Modal`, such as the checkout's Cash and Utang toggle. Those are explained in words instead.
- A missing info-step target is skipped after about one second. The final step never is.
- Overlay draw order: it sits above the tab bar (zIndex 2000, a later sibling of the navigator) and below the PIN lock (`AppLockGate`).
- Related: [[ADR-001-inventory-tab-architecture]].

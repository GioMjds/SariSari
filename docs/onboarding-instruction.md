# Task: Build the SariSari first-run onboarding (interactive, full-screen, Sari-guided)

## Role and working style

You are a senior React Native engineer working in the SariSari repo (Expo + NativeWind + React Native Reanimated + react-native-svg). Work in small, typed, tested increments. Before writing code:

1. Read `DESIGN.md`, `tailwind.config.js`, `global.css` and everything in `components/mascot/`.
2. Find the existing navigation setup, local storage layer, and data models for products, sales, customers and utang entries.
3. Reply with a short plan, the files you'll touch, and any assumptions. Then wait for approval before starting increment 1.

Do not invent APIs or libraries. If something you need is missing, name it and ask.

## Product context

SariSari is an offline-first management app for Filipino sari-sari store owners. Users are busy at the counter, often interrupted, sometimes on weak signal, and not always comfortable with apps. The onboarding goal is **activation, not explanation**: by the end, the owner has done every core action once (add a product, record a sale, record utang, record a payment) in a guided practice run. The aha moment is seeing their own ₱ total and a settled utang.

## Non-negotiable constraints

- **Fully offline.** No network calls anywhere in onboarding. No account or OTP before the end.
- **Practice data is isolated.** All onboarding products, sales, customers and utang entries live in a separate in-memory sandbox store, not the real database. The real utang ledger is append-only, so demo entries must never reach it. At the end, the owner chooses what to keep (see Screen 7). The default is "start clean".
- **Resumable.** Persist the onboarding step and sandbox state with the app's existing local storage layer, so an interrupted owner resumes on the same screen after the app is killed.
- **Skippable.** Show "Laktawan" on every screen after Screen 1. Skipping jumps to Screen 7. Onboarding never shows again once completed or skipped, and can be replayed from Settings (in Developer Build).
- **Language.** Filipino by default, with an English toggle on Screen 1. All copy goes through the project's i18n setup; if none exists, create a typed `onboarding.copy.ts` keyed by language. Keep prices, OTP and legal text in plain words. Friendly Taglish is fine in Sari's lines.
- **Design system.** Use only tokens from `tailwind.config.js` and `DESIGN.md`: paper backgrounds, ink text, persimmon for actions only, cinnamon for totals, sage for success. Primary buttons use **persimmon-600** fill (paper-50 text on persimmon-500 is only 3.4:1). Cards are flat at rest with dashed receipt borders, radius 16 or less.

## Full-screen layout (every screen)

- Edge-to-edge: content draws under translucent status and navigation bars, with insets handled by `react-native-safe-area-context`. No white bars on Android.
- Fixed zones, top to bottom:
  1. **Top bar (56dp):** step progress dots on the left, "Laktawan" on the right (touch target 44dp or larger).
  2. **Stage:** Sari plus her speech bubble. Height adapts per screen: large on intro and celebration screens, compact beside the bubble on task screens.
  3. **Work area:** the real UI component being taught (product form, POS grid, utang ledger). Scrolls internally if needed.
  4. **Action bar:** one primary button (54dp tall), plus an optional secondary text button. It stays above the keyboard.
- Must work from 360×640 up to large phones. Handle the keyboard so inputs and the primary button are never hidden.
- Use the **real production components** (product form, POS tiles, ledger rows) inside the work area, fed from the sandbox store. This way the owner learns the actual UI, not a copy of it.

## Sari: motion and behavior

Reuse `SariMascot`, `sariParts.tsx`, `sariProps.tsx` and `useSariMotion.ts`. Add new states only where listed below, built from existing parts, and register them in `SARI_STATES`.

**Entrance (Screen 1) and screen transitions:**

- Sari enters from off-screen. On the first launch she comes from the **left**. Going forward, she exits to the right and the next screen's Sari enters from the left. Going back reverses the direction.
- Entrance motion:
  - Horizontal: a spring translateX from `-(size + 24)` to 0 (start at damping ≈ 14, stiffness ≈ 140, mass 1; tune by feel), plus a small 2–3 step hop while travelling.
  - Landing: reuse the hop squash-and-stretch keyframes (`SARI_HOP_T`), with the shadow scaling with height.
  - Then she settles into the screen's loop state.
- Size changes between hero and compact layouts animate with a shared value (about 450 ms, bezier 0.2, 0.8, 0.2, 1). Never jump-cut.
- **Speech bubble:** appears about 120 ms after Sari lands, scaling from 0.96 with a fade. Text reveals word by word at about 35 ms per word. Tapping the bubble shows the full line at once. Two lines maximum per bubble; split longer guidance into steps.
- **Language:** the onboarding strictly uses Tagalog/Filipino. No language toggle until the entire onboarding is complete. The English toggle on Screen 1 is only for the store name input placeholder and the "Simulan" button. After onboarding the default language is Tagalog/Filipino, but the owner can change it in Settings.
- **Pointing:** on task screens Sari uses the `guide` state (presenting arm). Her bubble tail points at the current target, and a spotlight dims everything except that target. Draw the spotlight as an SVG mask cutout positioned with `measureInWindow`, animated between targets over 300 ms.
- **Reactions:** correct action → a short reaction (happy-eyes blink or a mini hop) within 100 ms. Invalid input → the `error` state for one loop, plus inline help text. Never a blocking alert.
- **Performance:** all animation runs on the UI thread with Reanimated worklets, holding 60 fps on a mid-range Android. Only one Sari is mounted and animating at a time. Loops pause when the screen is unfocused (`useScreenFocused`).
- **Reduce Motion:** no travel, springs or loops. Sari appears in her rest pose with a 150 ms fade, and text appears in full.

## Screen flow and Sari state per screen

Each screen has: **goal → Sari state → interaction → done condition → copy.** Copy is a starting draft; keep it short.

### Screen 1: Welcome and setup

- **Goal:** first impression, and gather store name and language.
- **Sari:** enters from the left in `default` (wave), then switches to `onboarding` (hop with the little shop) once the store name is entered.
- **Interaction:** store name input (optional; falls back to "Ang tindahan mo"), the apps strictly starts with Tagalog/Filipino toggle, primary button "Simulan".
- **Copy (one bubble per line, in order):**
  1. On landing, while waving: "Uy, kumusta! Ako si Sari!"
  2. "Katuwang mo ako sa paninda, benta, at sa paglilista ng utang ng iyong mga suki."
  3. Spotlight on the store name input: "Teka, ano'ng pangalan ng tindahan mo?"
  4. After a name is entered (Sari switches to `onboarding`): "Wow, [storeName]! Ang ganda ng pangalan!"
  5. If the name is left blank on "Simulan": "Ayos lang kung wala pa. 'Ang tindahan mo' muna ang tawag natin."
  6. Before "Simulan": "Tara, simulan na natin! Madali lang 'to, pangako."
  - Tapping Sari makes her wave again: "Hehe, ako nga si Sari!"

### Screen 2: Add your first product (guided)

- **Goal:** the owner adds one mock product through the real product form.
- **Sari:** `inventory`, switching to `guide` while pointing at fields.
- **Reference:** above the form, a short horizontal "Halimbawa ng paninda" list (3–4 ready-made sample products with name, price and stock) so the owner sees what a finished product looks like. Tapping one fills the form as a shortcut. The owner can also type their own.
- **Guided steps:** spotlight on the name field → price field → stock field → Save. Each correct field advances the spotlight.
- **Validation:** name is required; price must be greater than 0. A blank name triggers the `error` reaction and "Ano'ng pangalan ng paninda? Ilagay muna natin." A price of 0 or blank triggers the `error` reaction and "Lagyan natin ng presyo para tama ang kita mo."
- **Done:** the product is saved to the sandbox. Celebrate with a mini hop, and the new product card drops into the list.
- **Copy (one bubble per line, in order):**
  1. Intro, in `inventory`: "Kailangan ng tindahan ng paninda. Idagdag natin ang iyong unang paninda!"
  2. Spotlight on the sample list: "Pwede kang pumili sa mga halimbawa, o mag-type ng sarili mo."
  3. Name field: "Una, ang pangalan ng paninda. Halimbawa: 'Kape'."
  4. Price field: "Magkano mo ito ibinebenta? Halimbawa: ₱10."
  5. Stock field: "Ilan ang hawak mong stock nito? Halimbawa: 25."
  6. Save button: "Ayos! Pindutin na ang 'I-save'."
  7. After save (mini hop): "Ayan, nadagdag na ang [product]! Galing!"

### Screen 3: Record your first sale (real-life scenario)

- **Goal:** record a sale through the real POS screen.
- **Scenario card:** "May bumibili! Si Mang Ben, kumuha ng 2 [product from Screen 2] at 1 softdrinks." Use the product the owner just added.
- **Sari:** `guide` while pointing, then `sales` (hop with a coin) when the sale completes.
- **Guided steps:** tap the product tile twice (the quantity badge bumps) → tap the softdrinks tile → watch the total in the cinnamon card animate → enter cash received (pre-filled with the exact amount; change is shown) → "Bayad na".
- **Validation:** cash below the total triggers the `error` reaction and "Kulang pa ang bayad. ₱[total] ang kabuuan."
- **Done:** the sale is recorded and stock is reduced (show this briefly, e.g. "Stock: 25 → 23"). The receipt slides up.
- **Copy (one bubble per line, in order):**
  1. With the scenario card: "May bumibili! Tulungan natin si Mang Ben."
  2. Product tile: "Pindutin ang [product] nang dalawang beses. Dalawa ang kuha niya."
  3. After the second tap (badge bumps): "Ayan, dalawa na! Ngayon, pindutin ang softdrinks."
  4. Total card: "Ito ang kabuuan. Ilagay kung magkano ang iniabot ni Mang Ben."
  5. Change shown: "Ako na ang bahala sa sukli. Pindutin ang 'Bayad na'."
  6. After the sale (`sales` hop with coin): "Ka-ching! Una mong benta 'yan!"
  7. Receipt: "Ito ang resibo. Kusang nababawasan ang stock sa bawat benta."

### Screen 4: Utang (credit) — interactive story

- **Goal:** understand and record an utang entry.
- **Scenario:** "Dumating si Aling Rosa, suki mo. ₱85 ang pinamili niya pero ₱50 lang ang dala. Sabi niya: 'Ilista mo na lang muna ang kulang, ha?'"
- **Sari:** `utang` (hugging the ledger) for the intro, `guide` during steps, `outstanding-balance` once the balance exists.
- **Guided steps:** add customer "Aling Rosa" (name only; phone is optional and explained as optional) → record a ₱85 sale paid with ₱50 → the app suggests "Ilista ang ₱35 bilang utang?" → confirm.
- **Teach the ledger:** the spotlight shows the customer's balance and the entry row (date, items, amount). Explain in one line that entries are never edited or deleted, only corrected with a new entry, so the record stays trustworthy.
- **Optional prompt (permission priming, not the OS dialog):** "Paalalahanan kita kapag matagal nang hindi nababayaran ang utang?" with "Sige" and "Mamaya na". Request the notification permission only if the owner taps "Sige", using the prime-then-request pattern. "Mamaya na" must work.
- **Done:** Aling Rosa shows a ₱35 outstanding balance.
- **Copy (one bubble per line, in order):**
  1. Intro, in `utang`: "Normal sa tindahan ang utang. Ilista natin para walang makalimutan at para di ka maloko."
  2. Customer form: "Idagdag muna natin si Aling Rosa. Pangalan lang ang kailangan."
  3. Phone field: "Hindi kailangan ang numero ng telepono. Pwedeng wala muna."
  4. Sale: "Ilagay ang ₱85 na inutang niya."
  5. Utang suggestion: "Nakita mo? Ako na ang nagtatanong kung ililista ang kulang."
  6. Balance (`outstanding-balance`): "Ito ang utang ng isa sa iyong suki na si Aling Rosa: ₱85."
  7. Entry row: "Hindi binubura o binabago ang listahan. Kapag may mali, magdagdag lang ng bagong tala."

### Screen 5: Record a payment and settle the utang

- **Goal:** record a partial payment, then a full one.
- **Scenario:** "Bumalik si Aling Rosa, may dalang ₱20." Record a ₱20 payment → the balance animates from ₱35 to ₱15 (Sari stays in `outstanding-balance`). Then: "Kinabukasan, binayaran na niya ang ₱15." Record the payment → the balance reaches ₱0.
- **Sari:** switches to `balance-cleared` (fist pumps and sparkles) when the balance hits ₱0. This is the emotional high point; give it about 1.5 s.
- **Guided steps:** spotlight on the "Tumanggap ng bayad" button → amount input → confirm. Overpayment is blocked with a gentle `error` reaction: "₱15 na lang ang utang niya."
- **Done:** the balance shows "Bayad na ✓" in sage, and the ledger shows 3 entries (utang, payment, payment).
- **Copy (one bubble per line, in order):**
  1. With the scenario: "Bumalik si Aling Rosa, may dalang ₱20 pambayad!"
  2. Payment button: "Pindutin ang 'Tumanggap ng bayad'."
  3. Amount input: "Ilagay ang ₱20, tapos kumpirmahin."
  4. After ₱85 → ₱65: "Bumaba na sa ₱65 ang utang niya. Ayos!"
  5. Next day: "Kinabukasan, dala na niya ang natitirang ₱65."
  6. Balance hits ₱0 (`balance-cleared`, about 1.5 s): "Yehey! Bayad na si Aling Rosa!"
  7. Ledger: "Kumpleto pa rin ang listahan: isang utang, dalawang bayad."

### Screen 6 (recommended): Restock a product

- **Goal:** the owner adds stock to a product through the real restock action, and learns why keeping stock counts right helps.
- **Scenario (story card, told as a short story):** "Kinabukasan, maagang pumunta ka sa palengke. Namili ka ng panindang paubos na sa tindahan mo, kasama ang 10 [product from Screen 2]. Pag-uwi mo, ilagay natin sa app ang mga binili mo."
- **Sari:** `inventory`, switching to `guide` while pointing, then a mini hop when the stock goes up.
- **Guided steps:** spotlight on the product card (stock shows the value left after Screen 3, e.g. 23) → the restock button (match the real UI label) → quantity input (pre-filled with 10; cost price and supplier stay optional and unspotlighted) → confirm.
- **Validation:** quantity must be greater than 0. Invalid input triggers the `error` reaction and "Ilan ang binili mo? Ilagay muna natin."
- **Done:** stock animates from 23 to 33 and a restock entry shows in the product history. This writes to the sandbox only.
- **Copy (one bubble per line, in order):**
  1. "Naubos na ang ilang paninda dahil sa dami ng bumili kaya maaga kang namalengke para makapag-restock."
  2. "Ayan, nakabili ka ng 10 [product] sa palengke. Iuwi na natin sa tindahan!"
  3. Product card: "Pagdating sa bahay, pindutin ang [product] para ilagay ang binili mo."
  4. Restock button: "Pindutin ang 'Dagdag stock'."
  5. Quantity input: "Ilan ang binili mo sa palengke? Sampu ang dala mo ngayon."
  6. Optional fields: "Pwede mo ring ilagay kung magkano mo ito nabili at kung kaninong tindahan. Hindi ito kailangan ngayon."
  7. After confirm (mini hop): "Ayos! Naging 33 na ang stock ng [product]. Handa ka na ulit magbenta!"
  8. Low-stock hint: "Sa susunod, ipapaalala ko kapag paubos na ang paninda para alam mo kung kailan ka mamamalengke."
- **Note:** the `reminder` Sari state and the backup offer are dropped from onboarding. The real backup nudge still triggers later in the app (after the first real utang entry or about 5 real sales).

### Screen 7 (recommended): Finish and handle practice data

- **Goal:** a clean handoff to the real app.
- **Sari:** `onboarding` hop, then `default`.
- **Interaction:** a summary of what the owner learned (4 check items with a sage progress bar). Then a choice: "Burahin ang pampraktis na datos at magsimula" (default) or "Itabi ang halimbawang paninda" (keeps only the products from Screen 2; never the practice sales or utang). Clearing shows the `delete` state for one loop.
- **Done:** the owner lands on Home, where Sari is idle in the header area.
- **Checklist labels:** "Nagdagdag ng paninda", "Nagbenta", "Naglista ng utang", "Tumanggap ng bayad".
- **Copy (one bubble per line, in order):**
  1. On landing (`onboarding` hop): "Ang galing mo! Tapos na ang pagsasanay!"
  2. Summary: "Kayang-kaya mo na ang tindahan!"
  3. Choice: "Itatabi ba natin ang paninda na idinagdag mo?"
  4. After the choice (`delete` for one loop if clearing): "Ayos! Handa na ang tindahan mo."
  5. Before Home (`default`): "Nandito lang ako kapag kailangan mo. Tara!"

## State and architecture

- Model onboarding as a **typed finite state machine** (a reducer plus discriminated unions): `step`, `subStep` (current spotlight target), `sandbox` (products, sales, customers, ledger entries), `language`, `storeName`, `completed`, `skipped`. Screens render from state; no hidden local flags.
- The sandbox exposes the same interface as the real repositories, so production components work unchanged (dependency injection through context).
- Persist `step`, `subStep` and `sandbox` on every transition; restore on launch.
- Every guided target registers through a `useOnboardingTarget(id)` hook that returns a ref and reports its layout to the spotlight.

## Accessibility

- Sari is decorative (`importantForAccessibility="no-hide-descendants"`). Her bubble text is a live region, read once per line.
- The spotlight never traps focus. Screen-reader users get each step's instruction as text plus a "Susunod" button, and can complete every step without gestures.
- Touch targets are 44dp or larger, font scaling is supported (no fixed text heights), and contrast is at least 4.5:1 for body text.

## Analytics (local first, sent later when online)

Track these events: `onboarding_started`, `onboarding_step_viewed{step}`, `onboarding_step_completed{step, ms}`, `onboarding_error{step, field}`, `onboarding_skipped{step}`, `onboarding_completed{kept_sample_products}`, `notif_prime_shown`, `notif_prime_accepted`. Queue them offline.

## Acceptance criteria

- [ ] Fresh install → the onboarding fills the screen edge to edge; Sari enters from the left smoothly at 60 fps on a mid-range Android.
- [ ] Each screen uses the Sari state listed above, and transitions never jump-cut.
- [ ] Killing the app mid-flow resumes on the same screen with the same sandbox data.
- [ ] No onboarding data ever appears in the real database unless the owner keeps sample products, and practice sales or utang are never kept.
- [ ] The whole flow works in airplane mode.
- [ ] Reduce Motion gives a still but complete flow.
- [ ] Skip from any screen reaches Screen 7; onboarding doesn't show again; it can be replayed from Settings.
- [ ] Filipino and English copy are complete; no hard-coded strings.

## Tests (Jest)

- Reducer: every valid transition, skip from each step, resume from persisted state.
- Sandbox: sale reduces stock; utang plus payments give the correct balance; overpayment rejected; ledger entries are append-only.
- Cleanup: "start clean" leaves the real stores empty; "keep products" copies products only.

## Delivery increments (stop for review after each)

1. FSM, sandbox store, persistence, plus a test skeleton.
2. Full-screen layout shell (zones, safe areas, keyboard), Sari entrance and transition motion, bubble.
3. Spotlight and target system.
4. Screens 1–3.
5. Screens 4–5, including the new `guide` state and the ₱0 celebration.
6. Screens 6–7 (restock, finish), cleanup, analytics.
7. Accessibility pass, Reduce Motion pass, performance check on a low-end device.

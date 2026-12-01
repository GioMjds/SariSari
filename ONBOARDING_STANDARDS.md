# Mobile App Onboarding for First-Time Users: A Ranked, Evidence-Based Guide (React Native/Expo, Philippine Market Focus)

The onboarding that helps first-time users most is the kind that gets them to do one real, valuable thing quickly: let them try the app before signing up, guide them through one interactive first task, and ask for personalization and permissions only when there is a clear reason. Front-loaded welcome carousels and feature tours are the most common patterns but have the weakest evidence. In Nielsen Norman Group's controlled test, users who read tutorials did no better than users who skipped them, and in Vevo's A/B test removing the tutorial screens increased logins.

## TL;DR

- **Biggest wins:** deferred signup or guest mode (Duolingo: moving signup back a few steps gave "about a 20% increase in DAUs"), an interactive first task that delivers the "aha moment," and short personalization that changes what the user sees next (Headspace/Irrational Labs: course starts rose from 31.25% to 62.97%).
- **Situational wins:** permission priming at the moment of need, contextual tips, designed empty states and short checklists. They work because they show up when the information is useful, not before.
- **Weakest:** upfront value-prop carousels, video intros and feature walkthroughs. NN/g found deck-of-cards tutorials did not improve task performance and made apps feel harder. Use at most 3 skippable screens, or none if your app works like apps users already know.

## Key Findings

1. **Start with no onboarding and add it only when testing shows people get stuck.** Nielsen Norman Group recommends that teams "avoid creating app onboarding whenever possible and instead spend your resources making the UI more usable."\[1\] Apple's HIG says that "ideally, people can understand your app or game simply by experiencing it, but if onboarding is necessary, design a flow that's fast, fun, and optional."\[2\]
2. **What users do in onboarding matters more than what they read.** In NN/g's quantitative study (70 users, 4 apps), the group that read tutorials had 91% task success and the group that skipped them had 94%. Mean task time was 93.49s for readers and 85.17s for skippers. Readers rated the apps harder to use (4.92 vs 5.49 on a 7-point scale).\[3\]\[4\]
3. **Asking for an account too early is the most measurable friction.** Duolingo's former VP of Growth, Gina Gotthilf, told First Round Review that "simply moving the sign-up screen back a few steps led to about a 20% increase in DAUs."\[5\] In commerce, Baymard's current cart-abandonment data finds that 18% of US shoppers who abandon checkout do so because "the site wanted me to create an account" (24% in an earlier 2022 survey round).
4. **Timing matters more than wording.** Calm found that the less than 1% of users who set a Daily Reminder had about 3x the retention of other users. When Calm showed new users a reminder prompt right after their first meditation, 40% set one. Amplitude's case study reports that those users "had an equal boost in retention to the users who had previously found the reminder feature on their own."
5. **Most new users leave anyway, so first impressions decide a lot.** Adjust's global benchmarks show retention falling to 26% on Day 1 and 13% by Day 7, then settling at about 7% by Day 30. In Adjust's 2025 data, Marketplace & Classifieds apps (closest to local-commerce apps) see 24% / 14% / 8%. Onboarding is your main tool against the Day 1 drop.

## Summary Ranking Table

Rank reflects impact on first-time users (activation, retention, time-to-value, drop-off, first impression). **Evidence** means a controlled experiment or company-reported A/B test. **Practitioner** means expert guidance, vendor data or correlation.

| Rank | Onboarding type                                                                 | Impact on first-time users                                                                                          | Core psychology principle                                    | Usefulness of displayed information                                    | Best for                                                         |
| ---- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1    | Deferred signup / guest mode / low-friction account setup                       | Very high (Evidence: Duolingo +~20% DAU; Baymard 18% abandonment from forced accounts)                              | Reciprocity, endowment/IKEA effect, Fogg "ability"           | High: shows real product content instead of a form                     | Commerce, content, learning, any app that has value before login |
| 2    | Interactive "learn by doing" first task (aha moment)                            | Very high (Evidence: Duolingo lesson-first; NN/g shows reading ≠ learning)                                          | Learning by doing, competence (SDT), time-to-value           | Very high: users learn by completing a real task                       | Apps with one core action (order, post, scan, pay, lesson)       |
| 3    | Personalization / goal-setting (short)                                          | High (Evidence: Headspace course starts 31%→63%)                                                                    | Commitment & consistency, autonomy, perceived fit            | High if each answer changes the next screen; low if not                | Content, health, learning, marketplaces with a wide catalog      |
| 4    | Permission priming at point of need                                             | High for permission-dependent features (Evidence: Calm 40% opt-in, 3x retention; Practitioner: vendor lift figures) | Reciprocity, foot-in-the-door, loss aversion (one OS chance) | High: explains a concrete benefit right when it matters                | Delivery tracking, maps/location, camera/QR, reminders           |
| 5    | Progressive / contextual onboarding (tooltips, coach marks, just-in-time hints) | Medium–high (Practitioner/NN/g research)                                                                            | Cognitive load, just-in-time learning                        | High when triggered by user action; low when shown as a chain          | Apps with non-standard gestures or features found later          |
| 6    | Empty states as onboarding                                                      | Medium–high (Practitioner/NN/g)                                                                                     | Zeigarnik effect, clear next step (Fogg prompt)              | Very high: appears exactly where the user is                           | Carts, wishlists, orders, lists, dashboards                      |
| 7    | Checklists / progress bars                                                      | Medium (Evidence for the principle; Practitioner for apps; Userpilot avg checklist completion 19.2%)                | Endowed progress, goal-gradient, Zeigarnik                   | Medium: helpful if 3–5 items tied to activation                        | Seller/merchant setup, profiles, multi-step setup                |
| 8    | Demo / sample data / sandbox                                                    | Medium (Practitioner)                                                                                               | Mental simulation, lowered risk                              | Medium–high for complex views; noise for simple apps                   | Dashboards, POS/inventory, finance trackers, seller tools        |
| 9    | Gamified onboarding (streaks, XP, rewards)                                      | Medium, mostly for retention (Evidence: Duolingo streak tests)                                                      | Goal-gradient, loss aversion, variable rewards               | Low–medium: motivates more than it teaches                             | Habit apps, learning, loyalty programs                           |
| 10   | Social proof onboarding                                                         | Low–medium (Practitioner)                                                                                           | Social proof, authority                                      | Low unless specific and local (e.g., "1,200 orders in Cebu this week") | Marketplaces, new brands needing trust, community apps           |
| 11   | Benefit-oriented value-prop carousel (welcome slides)                           | Low, sometimes negative (Evidence: Vevo removal +9.69% logins; NN/g)                                                | Halo/first-impression, framing                               | Low: mostly skipped; duplicates the store listing                      | New categories or unfamiliar concepts; max 3 slides              |
| 12   | Video / animated intro                                                          | Low (Practitioner; correlational data only)                                                                         | Dual coding, emotional priming                               | Low–medium; costly on slow data                                        | Novel hardware/interaction; better kept in app store             |
| 13   | Function-oriented feature walkthrough (deck-of-cards tour)                      | Lowest (Evidence: NN/g 70-user study)                                                                               | Violates cognitive-load and memory limits                    | Very low: forgotten before it is needed                                | Introducing truly new features to existing users                 |

**Where sources disagree:** Vendor blogs (Appcues, Userpilot, notification vendors) generally favor more onboarding, partly because they sell onboarding tools. NN/g and Apple favor less. The A/B evidence (Vevo, Duolingo, NN/g's study) supports the "less, later, in context" side for _instructional_ content. The one well-tested case for adding steps is personalization: the Headspace experiment asked _more_ questions and doubled course starts.\[6\] These positions fit together: add steps that the user experiences as making the product theirs, and cut steps that only explain the product.

## Details by Type

### 1. Deferred signup / guest mode / low-friction account setup

- **What it is:** Users browse, add to cart or complete a lesson before creating an account. You ask for the account at a natural "save your progress" or checkout moment. This includes phone-number OTP and social sign-in instead of email plus password.
- **Psychology:** _Reciprocity_ (you gave value first), the _endowment/IKEA effect_ (a cart or lesson progress they built is worth saving), and Fogg's _ability_ factor (fewer steps make the behavior easier). Duolingo frames the wall as "Create a profile to save your progress." That turns signup into protecting something the user already has (loss aversion).\[7\]
- **Evidence:** Duolingo reported about a 20% DAU lift from moving signup back a few steps. Later work on "hard and soft walls" added an 8.2% DAU lift.\[5\] Baymard's current checkout research shows 18% of abandoners leave because of forced account creation (24% in its 2022 round). It also shows the average checkout uses 11.3 form fields when about 8 would do.\[8\] Note that a 2025 Duolingo shareholder letter acknowledged that adding "small amounts of friction" to push subscriptions was "part of the reason our DAU growth has slowed."\[7\] In other words, friction costs engagement even at scale.
- **Usefulness of information:** High. Users see the real product rather than a form.
- **Philippine pattern:** Local leaders already use mobile number plus OTP as the main identity. GCash: "enter your mobile number… Enter the 6-digit code… Set a 4-digit MPIN."\[9\]\[10\] Grab offers Google, Facebook or phone number with a 4-digit SMS OTP and requires verification "before making your first booking."\[11\] Shopee PH puts Sign Up under the "Me" tab and also accepts Facebook/Google.\[12\] GCash and Maya also use _tiered_ verification: a Basic account first, with ID and selfie KYC later to unlock more features.\[13\]\[14\]\[15\] That is progressive onboarding applied to identity.
- **Best for:** Local-commerce, food, content and learning apps.
- **When NOT to use:** Regulated finance where identity is required before any action (even then, show a browsable preview), and apps whose entire value is your private data.
- **Common mistakes:** A login wall on first launch. Asking for full name, email, birthday and address before the first order. Strict password rules. Losing the guest cart when the user signs up.
- **Real example:** Duolingo (lesson first, then "save your progress"). Shopee (browse and cart before account).

### 2. Interactive "learn by doing" first task

- **What it is:** The first screen invites the user to complete the core action with guidance, such as placing a first order, taking a first lesson or scanning a first QR. The UI teaches by being used.
- **Psychology:** _Learning by doing / active recall_ (doing it encodes better than reading). _Competence_ from self-determination theory (early success builds confidence). The _aha moment / time-to-value_. The _peak-end rule_ (end the first session on a success, not a form).
- **Evidence:** Duolingo's lesson-before-signup design is the best-known example.\[16\] NN/g's tutorial study shows the passive alternative does not work. Apple's HIG advises to "teach through interactivity."\[17\] Calm's reminder prompt worked because it came _after_ the first session, at a high-motivation moment.\[18\]
- **Usefulness of information:** Very high. Everything shown is used immediately.
- **Best for:** Apps with one clear core action.
- **When NOT to use:** When the first task needs data the user doesn't have yet (use sample data instead), or for familiar utility apps where the UI is already self-explanatory.
- **Common mistakes:** Forcing a fake task that doesn't create anything real. Blocking navigation until the task is done. Not celebrating completion.
- **Real example:** Duolingo's first lesson. For a local-commerce app: "Order your first item from a nearby store." Pre-select the user's barangay or city, show 3 popular items and get them to the cart in under a minute.

### 3. Personalization / preference-gathering

- **What it is:** 1–5 quick questions (goal, interests, location, budget, language) that visibly shape what the user sees.
- **Psychology:** _Commitment and consistency / foot-in-the-door_ (small answers lead to bigger engagement). _Autonomy_ (self-determination theory). _Perceived fit_ (people engage more with what feels chosen for them). _Hick's law_ argues for few options per screen.
- **Evidence:** Irrational Labs tested five onboarding variants with Headspace. Course starts went from 31.25% (control) to 62.97% when users answered a few questions before getting a recommendation.\[19\] This happened even though the recommended course was often the same default.\[20\] A plain recommendation with no questions ("Default to Basics") reached about 55%. A concrete planning prompt also raised app opens by 7.5% and unique app-open days by 4%. **Caveat:** active meditation days did not rise significantly, so personalization moves early actions, not necessarily long-term habits.\[21\] Noom's quiz of up to 113 screens shows long quizzes can convert for high-priced subscriptions. It is also criticized as using sunk cost, and practitioners warn that quizzes made long on purpose cost trust and lead to refunds.\[7\]
- **NN/g guidance:** Content customization is fine at onboarding, but "visual-design customization, such as selecting a color scheme, doesn't belong in onboarding." Explain why you ask, offer Skip and show progress.\[1\] Material Design: use "a single Self-Select screen," not many, and "don't combine Self-Select with Top User Benefits."\[22\]
- **Usefulness of information:** High _only if_ each answer changes the next screen. Otherwise it is friction that only looks personal.
- **Best for:** Catalog-heavy marketplaces ("What do you shop for?"), learning, fitness, news.
- **When NOT to use:** Single-purpose utilities, or questions you could infer (use device locale and location).
- **Common mistakes:** Asking for data you never use. Many questions with no progress bar. Theme pickers.
- **Real example:** Headspace's goal questions. Fitplan's short survey, which NN/g praises for explaining why it asks, offering Skip and showing progress.\[1\]

### 4. Permission priming at the point of need

- **What it is:** A custom in-app screen explaining the benefit ("We'll notify you when your rider is near") shown right before the OS dialog, and only when a feature needs it.
- **Psychology:** _Reciprocity and context_ (the user just asked for something the permission enables). _Foot-in-the-door_ (a "yes" on your screen makes the OS "yes" consistent). _Loss aversion_ applies to you: an OS denial is hard to undo. On Android 13+, the system stops showing the dialog after two denials.\[23\]
- **Evidence:** Calm's post-session reminder prompt (40% set a reminder; about 3x retention among those who did).\[24\] Platform guidance is consistent. Apple: "Give people time to start enjoying your app before… making permission requests."\[25\] Android's POST_NOTIFICATIONS guidance says to request "in context, so that it's explicitly clear what the notifications are used for."\[26\] NN/g's copy formula: "[app] would like to access your [resource] so that you can [benefit/task]."\[27\] **Practitioner figures (treat with caution):** Notification vendors report 2–3x opt-in from priming, and one e-commerce writeup cites 38% cold vs 62% primed.\[28\]\[29\] These are unaudited vendor numbers.
- **Usefulness of information:** High. It answers "why should I allow this?" at the moment the user cares.
- **Best for:** Order tracking notifications (ask after the first order), location (ask when the user taps "Use my location"), camera (ask when the user taps "Scan QR").
- **When NOT to use:** Don't prime on first launch for features the user hasn't reached. Don't ask for permissions you don't need.
- **Common mistakes:** Firing all OS prompts at launch. Dark-pattern "Allow" buttons with no "Not now." No path to Settings after a denial.\[30\]
- **Expo implementation:** Check status first, and only call the system prompt from your priming screen's button. If the user chooses "Later," store that and re-ask after a meaningful event.\[31\]

```js
import * as Notifications from 'expo-notifications';
export async function askAfterPriming() {
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return true;
  if (!canAskAgain) {
    /* show "Open Settings" with Linking.openSettings() */ return false;
  }
  const res = await Notifications.requestPermissionsAsync();
  return res.status === 'granted';
}
```

- **Real example:** Calm's reminder prompt after the first session.

### 5. Progressive / contextual onboarding (tooltips, coach marks, just-in-time hints)

- **What it is:** One hint, triggered when the user reaches a feature or seems stuck, that can be dismissed and recalled.
- **Psychology:** _Cognitive load theory_ (one item at a time fits working memory). _Just-in-time learning_ (information is used immediately, so it sticks).
- **Evidence:** NN/g found that "even for fairly complex mobile apps, it's often more effective to train users by showing them tips in context."\[1\] Their tutorials-vs-contextual-help work favors "pull revelations" triggered by user signals.\[32\] NN/g also warns that "showing multiple coach marks or tips in a row… can also make your app appear overly complicated and daunting."\[33\] Apple: "Consider providing a collection of context-specific tips instead of a single onboarding flow."\[2\]
- **Usefulness of information:** High when triggered by context. Low when shown as a sequence of tips (tooltip fatigue).
- **Best for:** Hidden gestures (swipe to delete), new filters, seller tools.
- **When NOT to use:** To label standard UI (back buttons, search), or to patch a confusing design.
- **Common mistakes:** 5-step coach-mark tours on first launch. Hints that look like real UI (NN/g suggests a distinct, e.g. handwritten-style, look).\[33\] No way to see the hint again.
- **Real example:** YouTube's Android coach marks, which NN/g cites for focusing on "a single, unfamiliar interaction."\[33\]

### 6. Empty states as onboarding

- **What it is:** Treating "nothing here yet" screens (cart, orders, favorites) as onboarding. They explain what goes here and give one action to fill the screen.
- **Psychology:** The _Zeigarnik effect_ (an unfinished, empty space invites completion). The Fogg _prompt_ (a clear trigger where motivation already exists).
- **Evidence:** NN/g (Kate Kaplan) gives three roles: communicate system status, provide learning cues, and provide direct pathways to key tasks. Kaplan also warns that "totally empty states cause confusion about how and whether the system is working."\[34\]
- **Usefulness of information:** Very high. It is shown exactly where and when it is relevant.
- **Best for:** Every app. It is essentially free to build.
- **Common mistakes:** A blank screen. Showing "No orders" while data is still loading (use a skeleton instead). The same message for "first time" and "no search results."
- **Real example:** An empty cart that says "Your cart is empty. Browse stores near you" with a button, plus 3 popular items nearby.

### 7. Checklists / progress-based onboarding

- **What it is:** A short visible list ("Set up your shop: 2 of 4 done") with a progress bar.
- **Psychology:** The _endowed progress effect_. In Nunes & Drèze's 2006 car-wash field experiment, 34% of customers given a 10-stamp card with 2 stamps pre-filled redeemed it, versus 19% given a blank 8-stamp card, even though both needed 8 purchases.\[35\] Also the _goal-gradient effect_ (effort speeds up near the finish) and _Zeigarnik_. The effect disappeared when no reason was given for the head start,\[36\] so the pre-filled step must be real (for example, "Account created ✓").
- **Evidence for apps:** Userpilot's 2025 benchmark of 188 (mostly B2B SaaS) companies found average checklist completion of only 19.2%, with a median of 10.1%. FinTech was highest at 24.5% and MarTech lowest at 12.5%. Checklists are not magic. Keep them to 3–5 items that predict activation.\[37\]
- **Usefulness of information:** Medium. Useful as a map of required setup, but noise if the items are vanity tasks.
- **Best for:** Seller/merchant onboarding in a local-commerce app (add store photo, first product, GCash/Maya payout, delivery area) and profile setup.
- **When NOT to use:** Simple consumer flows where the first task _is_ the onboarding.
- **Common mistakes:** 10+ items. Items unrelated to value. No reward or confirmation at 100%.
- **Real example:** A pre-checked first step in a shop-setup list with "Account created ✓" already done.

### 8. Demo / sample data / sandbox

- **What it is:** Pre-filled sample content (a demo store, sample orders) so users can see the "full" state before adding their own data.
- **Psychology:** Lower perceived risk and _mental simulation_ (seeing the end state makes the goal concrete).
- **Evidence:** Practitioner guidance only. NN/g's empty-state article shows complex products offering to "load demo data" as a direct pathway.\[38\]
- **Usefulness of information:** Medium–high for dashboards and analytics. Unnecessary for browse-and-buy apps, where real store listings already show the product.
- **Common mistakes:** Mixing demo and real data with no label. Making sample data hard to delete.
- **Real example:** A seller app preview: "See how your shop will look," with a sample store before the merchant uploads products.

### 9. Gamified onboarding

- **What it is:** XP, streaks, badges and first-order rewards.
- **Psychology:** _Goal-gradient_, _loss aversion_ (protecting a streak) and _variable rewards_.
- **Evidence:** Duolingo's tests show these work mostly for _retention after activation_. A "Weekend Amulet" streak protector raised D7 retention by 2.1% and D14 by 4%. Gotthilf reported a red notification dot gave about a 6% DAU lift.\[5\] These are later-stage mechanics, not first-session teaching.
- **Usefulness of information:** Low–medium. Motivating, not instructive.
- **Best for:** Habit and learning apps, and loyalty (a "first stamp free" digital stamp card is a direct, local-friendly use of endowed progress).\[39\]
- **When NOT to use:** Infrequent, need-driven purchases where streaks feel manipulative.
- **Common mistakes:** Points with no meaning. Punishing breaks too harshly.
- **Real example:** Duolingo's streak and XP after the first lesson.

### 10. Social proof onboarding

- **What it is:** Ratings, "X people near you ordered this" and testimonials on welcome or first screens.
- **Psychology:** _Social proof_ and _authority_. These reduce uncertainty for an unknown brand.
- **Evidence:** No strong app-onboarding experiments were found. This is practitioner territory.
- **Usefulness of information:** Low as a generic splash claim ("Trusted by millions"). Higher when specific and local and placed at a decision point (store ratings, "verified seller," delivery count in the user's city).
- **Common mistakes:** Inflated or fake numbers, which damage trust.
- **Real example:** Seller ratings and sold counts shown on product cards in marketplace apps, rather than on a welcome slide.

### 11. Benefit-oriented value-proposition carousel (welcome slides)

- **What it is:** 2–4 swipeable slides that state benefits before the app.
- **Psychology:** _First impression / halo effect_ and framing. A polished opener can set expectations.
- **Evidence (mostly against):** NN/g says to "avoid feature-promotion onboarding at first launch. Users rarely download an app for no reason; therefore, lengthy promotional onboarding will likely be skipped". It recommends putting this content on the app store page instead.\[1\] In Vevo's Apptimize test (28 days, 160,000+ participants), users "were swiping through its four-screen tutorial very quickly." Removing it raised completed logins by 9.69% and sign-ups by 5.85%, with no harm to engagement.\[40\]\[41\] Material Design still lists "Top User Benefits" as a valid model, but limits it to "a brief autoplay carousel… highlighting up to three benefits."\[42\]
- **Usefulness of information:** Low. Users already know why they installed the app.
- **When to use:** Your concept is genuinely new to the audience, or one key trust message is needed (for example, "Cash on delivery available").
- **Rules:** At most 3 slides, Skip on every slide, a sign-in shortcut for returning users, and never after the first launch.
- **Real example:** Material's guidance on a short benefit carousel. In practice, most top commerce apps skip it.

### 12. Video / animated intro

- **What it is:** An autoplay video or animation explaining the app.
- **Psychology:** _Dual coding_ (visual plus verbal) and emotional priming.
- **Evidence:** Weak. Userpilot reported that 80% of companies with 50%+ activation used video, GIFs or animation in onboarding.\[43\] That is correlation from a vendor dataset, not causation. Apple warns: "Don't let large downloads hinder onboarding."\[2\] This is a real issue on prepaid mobile data.
- **Usefulness of information:** Low–medium. Small inline animations inside the interactive first task beat a standalone intro video.
- **Best for:** Novel physical interactions (pairing a device, scanning a document).
- **Common mistakes:** Large unskippable videos, autoplay with sound, streaming on first launch.
- **Real example:** Short Lottie animations bundled in the app, demonstrating a gesture inline.

### 13. Function-oriented feature walkthrough (deck-of-cards tutorial)

- **What it is:** Screens that explain buttons and features before use.
- **Psychology:** Works against _cognitive load_ and memory limits. Users can't hold several instructions they don't need yet.
- **Evidence:** NN/g's 70-user study: no improvement in task success or time, and _lower_ perceived ease of use (4.92 vs 5.49), "because tutorials can make apps seem overly complicated."\[3\]\[4\]
- **Usefulness of information:** Very low at first launch.
- **When to use:** Introducing a genuinely new feature to _existing_ users after an update, kept short and skippable. NN/g's example is Chase introducing a spending summary.\[1\]
- **Real example:** Chase's short, skippable "what's new" deck.

## Cross-Cutting Best Practices

**Number of screens.** Aim for zero mandatory screens before the user sees real content. If you need a pre-app flow, Material's "single Self-Select screen" and a three-benefit maximum for carousels are sensible upper limits. Every screen must either collect something that changes the experience or be cut.

**Skip buttons.** Put Skip on every non-essential screen, visible and labeled (not a faint "x"). Vevo's result suggests the _option_ to bypass reduces the feeling of being trapped.\[41\] Let users find setup again later in Settings.

**Measuring onboarding.**

- Define one **activation event** that predicts retention (e.g., "first order placed" or "first product listed" for sellers). Material's onboarding goal is to "drive users to take actions that increase engagement and retention in the first seven days."\[42\]
- Track a **funnel per step**: install → first open → each onboarding screen → signup → activation event → D1/D7/D30 return. Find the step with the biggest drop.
- **Benchmark honestly:** Userpilot's 2025 B2B SaaS data puts average activation at 37.5%\[44\] and time-to-value at about 36 hours.\[45\] Consumer apps differ, so use your own cohort trend as the baseline.
- **A/B test** changes with feature flags (e.g., PostHog, Firebase Remote Config, Amplitude, Statsig in Expo). Follow Calm's method: find a behavior correlated with retention, then run a randomized test to check whether it is causal.\[46\]
- Watch for **correlation traps**: users who complete checklists or set reminders may simply be your most motivated users.\[47\]

**Accessibility.**

- Give every onboarding control an `accessibilityLabel` and `accessibilityRole`. Make sure Skip is reachable early in screen-reader focus order.
- Respect font scaling (don't fix heights on text), and check `AccessibilityInfo.isReduceMotionEnabled()` to disable parallax or autoplay animations.
- Never auto-advance carousels. Maintain WCAG contrast and touch targets of at least 44×44 pt.
- Coach marks must be announced to screen readers and dismissible without precise gestures.

**Offline / low-bandwidth.**

- Bundle onboarding images and animations in the app. Apple: include enough content "to start interacting immediately."\[48\]
- Use skeleton screens, not blank states, while loading.
- Cache the guest cart and preferences locally (AsyncStorage or MMKV) so a dropped connection doesn't lose progress.
- Make OTP flows tolerant: show a resend timer and keep the entered number.
- The existence of "lite" app variants, such as Shopee Lite in Indonesia, described as having "a lighter application size… suitable for smaller phone memory space," shows that storage and data limits are real in the region.\[49\]

**Localization for Philippine users.**

- Default to the device locale via `expo-localization`, and offer an early, one-tap English/Filipino toggle. GCash's help center offers "English" and "Filipino."\[50\] We found no official evidence that major PH apps offer Taglish as an interface language, so a full Taglish UI is a judgment call, not an established norm.
- Users really do write in Taglish. In a study of an e-barangay app, 44 of 94 complaint texts and 47 of 57 suggestion texts were in Taglish.\[51\] Your search, chat and review features should handle mixed-language input.
- A practical split: clear English or simple Filipino for transactional and legal text (prices, OTP, payment). Friendly Taglish for encouragement microcopy and empty states\[52\] ("Wala pang laman ang cart mo. Tara, mamili na!"), tested with real users.
- Use local formats: ₱ currency, 11-digit "09xx" mobile numbers,\[53\] barangay/city address fields, and familiar payment options (GCash, Maya, COD) shown early as trust signals.

## Recommendations

### Recommended sequence for a typical new mobile app (e.g., a local-commerce app)

1. **Launch straight into content (Quickstart).** Use no carousel, or at most 1–3 skippable benefit slides if your concept is new. Detect locale and offer the language toggle.
2. **One optional personalization step.** For example, location (barangay/city, typed or "Use my location" with a priming line) plus 3–6 category chips. Each answer must change the home feed.
3. **Guest browsing → interactive first task.** Let the user search, view a store and add to cart. Use a designed empty state for the cart and a single contextual hint if something is non-obvious.
4. **Deferred signup at the moment of value.** At checkout, ask for mobile number + OTP, with Google/Facebook as alternatives. Keep the guest cart. Collect only the fields needed to deliver.
5. **Permission priming at point of need.** Ask for notifications after the first order ("Get updates when your rider is on the way"). Ask for location only when the user taps a location feature, and camera only when they tap scan.
6. **End the first session on a peak.** Show an order confirmation with a clear status and, if relevant, a "first stamp" on a loyalty card (endowed progress).
7. **Later, progressive steps.** Contextual tips for secondary features. A 3–5 item checklist for sellers or profile completion. Tiered verification only when a feature needs it (the GCash/Maya model).

### Developer checklist

- [ ] Tested the app with _no_ onboarding first. Added only what fixes observed struggles.
- [ ] A first-time user can see real content within one tap of launch.
- [ ] No account wall before value. Signup is phone OTP or social, with 8 or fewer fields, and the guest state is preserved.
- [ ] One defined activation event, tracked with a per-step funnel and D1/D7/D30 cohorts.
- [ ] Every personalization question changes the next screen. Each has Skip and a progress indicator.
- [ ] No OS permission prompt at launch. Each has a priming screen with "[benefit]" copy, a "Not now" path and a Settings fallback.
- [ ] Hints are single, contextual, dismissible and recallable. No multi-step coach-mark tours.
- [ ] Every empty state has a message, an explanation and one action. Loading uses skeletons, not "No results."
- [ ] Carousel (if any) has 3 or fewer slides, Skip on each, is shown only once, and has no auto-advance.
- [ ] Onboarding assets are bundled, and the flow works on slow or flaky data.
- [ ] Screen-reader labels, font scaling, reduce-motion and contrast are checked.
- [ ] English/Filipino available. Microcopy tested with real Filipino users. Local formats for ₱, phone numbers and addresses.
- [ ] The "seen onboarding" flag is stored so returning users never see it again (Material: "Don't show it to returning users").\[42\]
- [ ] One A/B test at a time on the biggest drop-off step.

## Caveats

- **Evidence quality varies widely.** The strongest data comes from NN/g's controlled study (small: 70 users, 4 simple apps), company-reported A/B tests (Duolingo, Vevo, Calm, Headspace) and one classic field experiment (Nunes & Drèze, 300 cards at one car wash).\[35\] Company figures are self-reported and context-specific. Duolingo's 20% DAU figure dates from about 2017.\[7\]
- **Vendor statistics are directional only.** Push opt-in "2–3x" claims and Userpilot benchmarks come from companies selling these tools, and Userpilot's data is mostly B2B SaaS, not consumer mobile.\[54\] One widely shared claim, that Duolingo's next-day retention went "from 12% to 55%" after delaying signup,\[55\] could not be traced to a primary source and is excluded.
- **No published onboarding A/B results were found for Grab, Shopee, Lazada, GCash or Maya.** The Philippine patterns described (OTP signup, social login, tiered KYC, browse-first) come from their official help pages, not from outcome data. Validate them in your own app.
- **Retention benchmarks differ by source** (Adjust, AppsFlyer, Statista, category definitions). Use them for rough orientation only.\[56\]
- **Psychology principles are mechanisms, not guarantees.** Several effects (e.g., choice overload) are smaller and more conditional in meta-analyses than in popular summaries.\[19\] Personalization in the Headspace test raised starts but not sustained meditation. Onboarding can open the door, but the product has to keep users coming back.\[57\]

## Sources

1. [Mobile-App Onboarding: An Analysis of Components and Techniques - NN/G](https://www.nngroup.com/articles/mobile-app-onboarding/)
2. [Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding)
3. [Mobile Tutorials: Wasted Effort or Efficiency Boost? - NN/G](https://www.nngroup.com/articles/mobile-tutorials/?lm=mobile-instructional-overlay&amp=&pt=article)
4. [Mobile Tutorials: Wasted Effort or Efficiency Boost? - NN/G](https://www.nngroup.com/articles/mobile-tutorials/)
5. [The Tenets of A/B Testing from Duolingo’s Master Growth Hacker](https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker/)
6. [Jeffrey Storey - Santa Monica, California, United States](https://www.linkedin.com/in/jeffstorey/)
7. [16 App Onboarding Examples (2026) and Why They Work](https://uxcam.com/blog/10-apps-with-great-user-onboarding/)
8. [Checkout Field Count: 11 Fields Is the Average, 8 Is the Target](https://edgecommercejournal.com/blog/2026-11-08-checkout-field-count-completion.html)
9. [How to Create a GCash Account for Beginners: Complete Registration Guide - Jon to the World Blog](https://jontotheworld.com/how-to-create-a-gcash-account-for-beginners-complete-registration-guide/)
10. [How to create a new GCash account](https://help.gcash.com/hc/en-us/articles/900005866623-How-to-create-a-new-GCash-account)
11. [\[Account\] Sign up for a Grab account](https://help.grab.com/passenger/en-id/360022297991-Create-a-Grab-account)
12. [\[New to Shopee\] How do I create a Shopee account?](https://help.shopee.ph/portal/4/article/81108-[New-to-Shopee]-How-do-I-create-a-Shopee-account)
13. [How To Use GCash App 2025: Application, Cash-In, and More - FilipiKnow](https://filipiknow.net/how-to-use-gcash/)
14. [How to open Maya account?](https://cares.paymaya.com/s/article/How-to-open-Maya-account)
15. [Register Maya Account](https://wintime-ph.com/guides/register-maya/)
16. [Onboarding experience teardown: Dia, Superhuman & more](https://merge.rocks/blog/we-analysed-the-onboarding-experience-of-dia-superhuman-more-heres-what-makes-users-stay)
17. [apple-os-documentation/human-interface-guidelines/patterns/onboarding.md at main · incrediblecrab/apple-os-documentation · GitHub](https://github.com/incrediblecrab/apple-os-documentation/blob/main/human-interface-guidelines/patterns/onboarding.md)
18. [Learn How Calm Increased Retention 3X With Product Intelligence](https://amplitude.com/blog/calm-increased-retention-amplitude)
19. [16 App Onboarding Examples (2026) and Why They Work](https://uxcam-com.translate.goog/blog/10-apps-with-great-user-onboarding/?_x_tr_sl=en&_x_tr_tl=vi&_x_tr_hl=vi&_x_tr_pto=tc)
20. [The Product's Emotions Have to Match the Function and the Business Model](https://theemotionbrief.substack.com/p/the-products-emotions-have-to-match)
21. [How We Doubled Headspace Course Starts (And Why Getting People to Meditate is Harder) - Irrational Labs](https://irrationallabs.com/case-studies/headspace-doubled-course-starts/)
22. [Onboarding - Material Design](https://m2.material.io/design/communication/onboarding.html)
23. [Android 13 Notification Permission (POST\_NOTIFICATIONS): How to Ask and Handle Denial - DEV Community](https://dev.to/notifysphere/android-13-notification-permission-postnotifications-how-to-ask-and-handle-denial-24mi)
24. [How Calm Tripled Retention by Asking at the Right Moment](https://mackcollier.substack.com/p/how-calm-tripled-retention-by-asking)
25. [Launching - Patterns - Human Interface Guidelines - Design - Apple Developer](https://developers.apple.com/design/human-interface-guidelines/patterns/launching)
26. [Notification runtime permission | Jetpack Compose | Android Developers](https://developer.android.com/develop/ui/compose/notifications/notification-permission)
27. [www.nngroup.com/articles/permission-requests/](https://glasp.co/discover?url=www.nngroup.com%2Farticles%2Fpermission-requests%2F)
28. [How to Improve Push Notification Opt-In Rates: 8 Proven Strategies](https://www.plotline.so/blog/how-to-improve-push-notification-opt-in-rates)
29. [Push Notification Strategies for eCommerce: Engagement Without Annoyance](https://ecosire.com/blog/push-notification-strategies)
30. [Permission requests - ProductBits](https://productbits.io/sub-categories/permission-requests)
31. [Stop Burning Your One Push-Permission Shot on App Launch — Pre-Prompt Priming for Rork Apps](https://rorklab.net/en/articles/rork-dev/rork-push-permission-priming-opt-in-pre-prompt-design)
32. [Onboarding Tutorials vs. Contextual Help - NN/G](https://www.nngroup.com/articles/onboarding-tutorials/)
33. [Instructional Overlays and Coach Marks for Mobile Apps - NN/G](https://www.nngroup.com/articles/mobile-instructional-overlay/)
34. [Designing Empty States in Complex Applications: 3 Guidelines - NN/G](https://www.nngroup.com/articles/empty-state-interface-design/)
35. [Endowed Progress Effect, Explained](https://www.thewhyweproject.com/concepts/endowed-progress-effect)
36. [Endowed Progress Effect: When Head Starts Are An Illusion - Manage By Walking Around](https://jonathanbecher.com/2020/05/24/endowed-progress-effect/)
37. [How can I improve my Userpilot onboarding process? - SuperAGI](https://web.superagi.com/how-can-i-improve-my-userpilot-onboarding-process/)
38. [Empty State Design: Types and Examples](https://ux.center/en/patterns/empty-state/)
39. [Digital Stamp Card: How It Works and Why It Beats Paper](https://stampeo.app/en/blog/digital-stamp-card)
40. [Apptimize: Onboarding tutorials and the value of A/B testing](https://www.mobileworldlive.com/apptimize-onboarding-tutorials-value-ab-testing)
41. [Why Do Users Skip Mobile App Onboarding?](https://www.snoopr.co/blog/why-do-users-skip-mobile-app-onboarding)
42. [Onboarding - Growth & communications - Material Design](https://m1.material.io/growth-communications/onboarding.html)
43. [Product Metrics Benchmark Report 2024: 6 Key Insights for PMs](https://userpilot.com/blog/product-metrics-benchmark-report/)
44. [SaaS Customer Onboarding Handoff Benchmarks 2026](https://stealthagents.com/research/saas-customer-onboarding-handoff-benchmarks-2026)
45. [User onboarding statistics 2026: activation and retention](https://tryskilly.app/learn/user-onboarding-statistics-2026/)
46. [Cohort Retention Analysis: Reduce Churn Using Customer Data](https://amplitude.com/blog/cohorts-to-improve-your-retention)
47. [How Calm Increased Retention 3X After Switching to Amplitude](https://amplitude.com/case-studies/calm)
48. [apple-hig-skills/apple-hig-patterns/references/onboarding-launching.md at main · NealST/apple-hig-skills · GitHub](https://github.com/NealST/apple-hig-skills/blob/main/apple-hig-patterns/references/onboarding-launching.md)
49. [Shopee Lite: Shop Online 2.93.24 (nodpi) APK Download by Shopee - APKMirror](https://www.apkmirror.com/apk/shopee/shopee-lite-shop-online/shopee-lite-shop-online-2-93-24-release/shopee-lite-shop-online-2-93-24-2-android-apk-download/)
50. [GCash Help Center](https://help.gcash.com/hc/en-us)
51. [Analyzing Bilingual and “Taglish” Texts in E-barangay ...](https://dl.acm.org/doi/pdf/10.1145/3377571.3379436)
52. [Why Localizing for the Philippines Means More Than Just Translating into Tagalog](https://www.1stopasia.com/blog/why-localizing-for-the-philippines-means-more-than-just-translating-into-tagalog/)
53. [How to register using my mobile number?](https://help.shopee.ph/portal/4/article/81503-How-to-register-using-my-mobile-number?previousPage=other+articles)
54. [What are the best practices for Userpilot onboarding? - SuperAGI](https://web.superagi.com/what-are-the-best-practices-for-userpilot-onboarding/)
55. [Your Onboarding Is 6 Steps Too Long: The Data Behind Sub-60-Second Activation](https://www.readsignal.io/article/onboarding-activation-sub-60-seconds)
56. [App Retention: Day 1, 7 and 30 Benchmarks](https://moonetix.com/academy/strategy/app-install-retention-benchmarks)
57. [Case Studies](https://irrationallabs.com/case-studies/)

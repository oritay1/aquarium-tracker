# Features

Each section: what the user sees → where the code is → notable logic. Keep the onboarding texts in `src/config/tutorial.js` consistent with this file.

## Sign-in & access
- Google sign-in (popup). Signed-out users see only `SignInScreen`; when framed (Google Sites) it also offers "open in new tab", because some browsers block popups/storage in iframes.
- Accounts not allowed by the Firestore rules get a "no access" screen (`loadError === 'denied'`) with a switch-account button.
- Header shows the Google profile picture (`UserMenu` → `Avatar`, `referrerPolicy="no-referrer"`, initial-letter fallback); the menu has "Guide & help" and "Sign out".
- Code: `App.jsx`, `SignInScreen.jsx`, `UserMenu.jsx`, `services/firebase.js` (auth section).

## Onboarding tutorial
- 12-step modal describing every feature; last step explains how to reopen it.
- Auto-opens once per user when `userSettings.tutorialCompletedAt` is missing (only after settings loaded successfully); any close (finish/skip/×/Esc/backdrop) saves the flag.
- Reopen: "?" button in the header (next to the language toggle) or the account menu.
- Language toggle inside the tutorial (switches the whole app; the current step is kept).
- Code: `Tutorial.jsx`, `config/tutorial.js`, `App.jsx` (`showTutorial`, `closeTutorial`).

## Profiles
- Multiple aquariums; selector in header; "Add aquarium" button creates one; create/edit in `ProfileModal` (dimensions, glass, volumes with ⓘ, substrates, equipment, deletion password).
- Delete requires the deletion password (SHA-256 compared client-side) and also deletes the profile's photos.
- Export: Excel (9 sheets: Profile, Lighting, Water Tests, Water Changes, Plants, Livestock, Maintenance Log, Maintenance Schedule, Products) and JSON (without the password hash; photos are referenced by id, not embedded).
- Code: `ProfileModal.jsx`, `DeleteProfileModal.jsx`, `utils/exportExcel.js`.

## Dashboard
- Widget grid (`grid-cols-2 lg:grid-cols-4`); sizes small/half/wide from `config/dashboard.js`.
- Widgets: volume, tank age, last water change, last test, PAR, DLI, CO₂ estimate, next task, latest water values (latest value **per parameter**, with its date when older than the newest test), upcoming tasks (with Done), recent log, plants & livestock (counts + photos), spending (total of My Products + count without price), and a 90-day chart per water parameter (`chart:<key>`).
- Edit mode: add (chips), remove (×), reorder (↑/↓), reset to default. Layout saved to `userSettings.dashboard` (optimistic update).
- Unknown widget ids are ignored; charts for parameters not used by the tank type are hidden but kept in the layout.
- Code: `Dashboard.jsx`, `config/dashboard.js`, `ParamChart.jsx`.

## Water tests & charts
- Enter any subset of parameters for the tank type; edit/delete history; table cells colored by status.
- Live CO₂ estimate from pH & KH (with active-soil caveat).
- **Enter with AI** (button in the form header): the user picks the testing method — test strips, liquid drop kit, digital meter, or report/log (lab ICP, water-utility report, notebook page, typed text) — and copies that method's fixed prompt (`config/waterAiPrompts.js`, built for the tank type: only its parameter keys, the app's units, unit conversions such as ppm CaCO₃ → °dH, NO₃-N → NO₃, PO₄-P → PO₄, ppb → mg/L, ppt → SG). A per-method "What to attach" box tells what to send with it (strips: the dipped strip next to the package color chart in one daylight photo; drops: tubes against the card + drop counts + kit name; digital: the display; report: the page/text). If nothing is readable, the AI returns `{"tests": [], "problem": "…"}` and the app shows that explanation. The reply is parsed by the hardened `utils/waterTestImport.js` (100 KB cap before parsing, JSON.parse only, own-property whitelist of the tank type's parameter keys, each value a finite number within physical bounds — strings like `"<0.25"`, `"7,2"`, `"8 dKH"` accepted, ranges rejected —, valid non-future dates, notes sanitized and capped, max 100 tests, tests identical to an existing one (same date and values) skipped). Preview shows each test with status-colored values. One test → fills the form (with a "review, then save" banner); several (e.g. a notebook's history) → "Add N tests" in one transaction; undated tests use the form date. Strip results carry an "approximate" note. Manual entry is unchanged.
- Charts tab: one chart per parameter with data, target range shaded, 7/30/90/all filters.
- Code: `WaterTestsTab.jsx`, `WaterAiImportDialog.jsx`, `ChartsTab.jsx`, `ParamChart.jsx`; ranges in `catalogs.js`, status in `calculations.js`; AI entry in `config/waterAiPrompts.js`, `utils/waterTestImport.js`, shared dialog parts in `AiImportParts.jsx`, shared hardening in `utils/importSafety.js`.

## Water changes
- Percentage → liters from actual volume; editing keeps the originally recorded liters unless the percentage changes.
- Code: `WaterChangesTab.jsx`.

## Lighting & PAR
- Multiple fixtures with on/off toggle (off = excluded from calculations), edit, "height above water" for mounted lights.
- Summary: substrate PAR + level, DLI, lm/L, total power, surface PAR — each with ⓘ.
- After adding a light, spectrum/mounting/IP/schedule are kept for the next one; fixture-specific fields reset.
- Code: `LightingTab.jsx`, `calculateLightingMetrics`.

## Plants & livestock
- Plants with placement; livestock with category and quantity; optional photo for each (camera or gallery).
- Photos compressed in the browser and stored in `photos/`; thumbnails open a lightbox.
- Code: `InhabitantsTab.jsx`, `Photo.jsx`, `utils/photos.js`, `utils/images.js`, `hooks/usePhoto.js`.

## My Products & spending
- Tab "My Products" (per aquarium): everything bought for the tank. Each product: name, category (16 stored keys), status (in use / not in use / sold / discarded), price paid (total for the line; empty = not entered, 0 = free), sale price (when sold), quantity, purchase date, store, brand, model, link (http/https, opens in a new tab), notes, optional photo, and free-form **detail fields** (label + value, up to 30) with per-category suggestion chips.
- Summary at the top: **total spending = Σ price − Σ sale price of sold products** (discarded stays counted), total purchases, recovered from sales, product count, and a "N without price" button that filters the list to products missing a price (each shows an "Add price" chip that opens the form).
- Charts: spending per category (donut + ranked list with % and ₪) and purchases per month (by purchase date).
- List grouped by status: in use → not in use → sold/discarded, newest purchase first; search (name, brand, store, notes, fields) and category filter; group subtotals.
- **Add to My Products** (package button) on lights, plants and livestock: creates a linked product (`source`) with the known name/details; becomes a ✓ once linked; idempotent across devices. ⓘ explains it.
- **Import with AI**: a fixed, copyable prompt (`config/aiPrompt.js`) makes any AI chat return product JSON from photos/receipts; the user pastes the reply into the import box. Animated 4-step explainer. The paste is parsed by the hardened `utils/productImport.js` (200 KB cap before parsing, JSON.parse only, key whitelist into fresh objects, length caps, control/bidi characters stripped, enum fallbacks, number/date/URL validation, max 200 products per import and 500 per aquarium). One product → opens the form prefilled for review; several → preview list → "Add N products". Manual entry is unchanged.
- Dashboard widget "Spending"; Excel "Products" sheet.
- Code: `ProductsTab.jsx`, `ProductForm.jsx`, `ProductCharts.jsx`, `AiImportDialog.jsx`, `AddToProductsButton.jsx`, `utils/products.js`, `utils/productImport.js`, `config/products.js`, `config/aiPrompt.js`.

## Maintenance schedule
- Tasks: title, category (same keys as the log), repeat (one-time, presets, or custom days), due date, optional time, notes.
- Status chips: overdue / today / tomorrow / in N days; red counter on the tab for overdue + today.
- **Done**: in one transaction, reschedules (next = completion date + interval) or removes a one-time task, and records the completion. Idempotent per task per completion date; the button disables while saving and becomes "Done today".
  - Regular tasks → log entry (`✓ title`, `taskId`) in `maintenanceLogs`.
  - **Water-change tasks** (`category: 'WaterChange'`) → `WaterChangeDoneDialog` asks for date (default today, editable), percentage (default = last change), notes; liters are calculated; the change is added to `waterChanges` (with `taskId`) instead of the log, so the Water Changes tab and "last water change" update.
- **Skip** (recurring only, ⏭ icon): advances from the current due date without recording the task as done.
- **Phone notifications** (Web Push): tick "Phone notification" on a task (requires a time; defaults to 09:00) → on the due date at that time (in the time zone of the device that saved the task) every device that enabled notifications gets a notification (task title, tank name, notes; tap opens the Schedule tab). Sent once per due date/time; a bell icon marks such tasks.
  - Per-device switch at the top of the Schedule tab (`PushSetup`): enable / disable / local test notification. Explains why it is unavailable when: not configured (no VAPID key), inside the Google Sites iframe (link to open in a new tab), iPhone not installed to the Home Screen, browser unsupported, permission blocked.
  - Sending is done by a scheduled GitHub Actions job every ~10 minutes (`scripts/notify`), so delivery can be a few minutes late (D12).
  - The app is installable (PWA manifest + icons), which iPhone requires for web push.
- **Add to Google Calendar**: opens a pre-filled event (all-day, or 30-min timed event in the browser's time zone) with an `RRULE` for recurrence, in the signed-in Google account (`authuser`). Calendar notifications provide phone reminders. Not synced back — edits in the app don't update the calendar event.
- Code: `ScheduleTab.jsx` (also `StatusChip`, `TaskDoneButton`), `WaterChangeDoneDialog.jsx`, `PushSetup.jsx`, `utils/schedule.js`, `utils/push.js`, `services/firebase.js` (push section), `public/push-sw.js`, `scripts/notify/send-notifications.mjs`, `.github/workflows/notify.yml`.

## Maintenance log
- Free-text entries with category and an optional photo; edit/delete (deleting removes the photo). Also receives entries from completed tasks.
- Code: `LogbookTab.jsx`, `Photo.jsx`, `utils/photos.js`.

## Info popovers (ⓘ)
- Explanations for calculated metrics and every water parameter; parameter popovers append the app's target range for the tank type.
- Popover opens toward the side with more room; closes on outside click / Escape.
- Code: `InfoTip.jsx`, `config/infoTexts.js`.

## Cross-cutting
- Hebrew (RTL) / English (LTR) toggle; light/dark theme.
- Deep link: `?tab=<tabId>` opens a tab (used by notification clicks).
- Dates are displayed as `DD/MM/YYYY` (charts: `DD/MM` ticks) via `formatDate`; stored as ISO. Native date inputs follow the browser/OS locale.
- Every icon button shows an instant tooltip on hover/keyboard focus describing what it does (`Tooltip.jsx`, `t.tip…` strings).
- Error toast on failed writes; forms keep their input on failure.
- Real-time sync across devices; concurrent edits are merged safely by transactions.

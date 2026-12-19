# Design Decisions

Short records of choices that are not obvious from the code. Add a new entry (newest last) when making an architectural choice; mark replaced entries as **Superseded**.

## D1 — Private app enforced by Firestore rules (2026-12-09)
**Decision:** Google sign-in + owner-only wildcard rule; the client never hardcodes the owner.
**Why:** Rules were previously `allow read, write: if true` — anyone with the public API key could read or wipe data. There is no backend, so rules are the only real enforcement point.
**Alternatives:** public read / owner write (rejected by the owner: data should be private); App Check (complementary, not a replacement).
**Consequence:** Sharing with other people requires changing the rules (and, for multiple independent users, a per-user data model — profiles currently have no owner field).

## D2 — Transactional list writes (2026-12-09)
**Decision:** Every change to a profile's history arrays runs `mutator(serverArray)` inside a Firestore transaction (`mutateProfileLists`).
**Why:** The original code wrote whole arrays from the local snapshot; two devices editing at once silently overwrote each other. Profile-form saves also re-sent stale arrays.
**Alternatives:** `arrayUnion`/`arrayRemove` (can't edit items in place; removal needs exact object equality); subcollections per entry (larger refactor, more reads).
**Consequence:** Writes need connectivity (transactions don't queue offline). Mutators must be pure and idempotent-friendly.

## D3 — Local calendar dates (2026-12-09)
**Decision:** Dates are local `YYYY-MM-DD`; helpers in `calculations.js`.
**Why:** `toISOString()` produced yesterday's date in Israel after midnight.

## D4 — Per-tank-type parameter ranges (2026-12-09)
**Decision:** `overrides[tankType]` on `WATER_PARAMETERS`, resolved by `getParamRange`.
**Why:** Saltwater pH/KH were judged with freshwater ranges (reef pH 8.2 showed red).

## D5 — Photos as compressed JPEGs in Firestore (2026-12-09)
**Decision:** One photo per document in `photos/`, ≤ ~700 KB data URL, referenced by `photoId`.
**Why:** Cloud Storage for Firebase requires the Blaze (paid) plan for this project; profile docs must stay under 1 MiB.
**Alternatives:** Blaze + Storage (better for full-resolution images — migrate if photo needs grow); Google Drive API (OAuth complexity).
**Consequence:** Reduced resolution; each thumbnail is one document read.

## D6 — Google Calendar via pre-filled event links (2026-12-09)
**Decision:** "Add to Google Calendar" opens `calendar.google.com/calendar/render?action=TEMPLATE…` with `RRULE` and `authuser`.
**Why:** Zero setup, no extra OAuth scopes or app verification; reminders come from the user's calendar defaults.
**Alternatives:** Calendar API sync (`calendar.events` scope → OAuth consent/verification, short-lived tokens, re-auth) — possible future upgrade; `.ics` files.
**Consequence:** One-way, one-time: later edits in the app are not reflected in the calendar. Complemented (not replaced) by in-app phone notifications (D12).

## D7 — User settings in Firestore, not localStorage (2026-12-09)
**Decision:** Dashboard layout and tutorial flag live in `userSettings/{uid}`.
**Why:** Must sync across devices, and the Google Sites iframe has partitioned storage separate from direct visits.
**Consequence:** `localStorage` is reserved for per-device UI prefs (language, theme, last profile).

## D8 — Stored enum values are English keys (2026-12-09)
**Decision:** Categories/placements/ids are stored as fixed English keys and translated at render time.
**Why:** Translating stored values would break filtering and existing data when labels change.

## D9 — ISO storage, DD/MM/YYYY display (2026-12-09)
**Decision:** Dates remain `YYYY-MM-DD` in Firestore and exports; the UI formats them with `formatDate` as `DD/MM/YYYY`.
**Why:** The owner reads dates day-first; ISO strings keep sorting, comparisons and backward compatibility trivial. Changing stored values would require a data migration.
**Consequence:** Excel/JSON exports keep ISO dates (sortable). Native `<input type="date">` display follows the browser/OS locale and cannot be forced by the app.

## D10 — Water-change tasks record a real water change (2026-12-09)
**Decision:** Completing a `WaterChange` task opens a dialog and writes a `waterChanges` entry (not a log entry), atomically with rescheduling.
**Why:** A log line can't say how much water was changed, and the Water Changes tab / "last water change" card stayed stale.
**Alternatives:** Navigate to the Water Changes tab (two steps, easy to forget rescheduling); log + water change (duplicate history).

## D11 — SheetJS from its CDN tarball, loaded lazily (2026-12-09)
- **Context:** the `xlsx` package on npm stopped at 0.18.5 and has unfixed high advisories (prototype pollution, ReDoS). SheetJS publishes fixed versions only at `cdn.sheetjs.com`.
- **Decision:** `package.json` pins `"xlsx": "https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz"`. `exportProfileToExcel` is `async` and does `await import('xlsx')`, so the library is a separate chunk downloaded only when exporting.
- **Consequences:** `npm outdated` won't report new SheetJS versions — check https://cdn.sheetjs.com/ and update the URL manually. `npm ci` needs access to that CDN. In Node (tests), call `XLSX.set_fs(fs)` before `writeFile`.

## D12 — Phone notifications via FCM Web Push + GitHub Actions scheduler (2026-12-19)
- **Status:** scheduling to be replaced by a per-minute Cloud Function on Blaze (approved; see [plans/scheduled-notifications.md](plans/scheduled-notifications.md)). In production, GitHub's `schedule` did not start any run for 45+ minutes.
- **Context:** the owner wants a phone notification at a task's date and time. Web notifications at a future time need a server push: there is no reliable browser API to schedule local notifications (Notification Triggers was abandoned), and the Spark plan has no Cloud Functions / Cloud Scheduler.
- **Decision:** devices register for Web Push with Firebase Cloud Messaging (free on Spark) and store their token in `pushTokens`. A GitHub Actions cron job (`notify.yml`, every 10 min) runs `scripts/notify/send-notifications.mjs` with a service-account secret: it finds tasks with `notify: true` whose local due moment (`dueDate time` in `notifyTz`) falls in the last 180 minutes and sends a data-only message to every token. `notificationLog` (`create()` = exactly once) prevents duplicates across overlapping/delayed runs. The service worker is a plain `push` handler (no Firebase SDK in the worker, no CDN dependency).
- **Alternatives:** Blaze plan + scheduled Cloud Function (precise, but billing account required); third-party push/cron services (extra accounts, data leaves Google); Telegram/ntfy bots (separate app); Google Calendar links only (D6 — kept as a second option).
- **Consequences:** delivery is best-effort and may be several minutes late (GitHub cron delays; runs can be skipped under load). Scheduled workflows in public repos are disabled after 60 days without commits — re-enable in the Actions tab. iPhone requires iOS 16.4+ and the app added to the Home Screen; notifications cannot be enabled inside the Google Sites iframe. The time zone is stored per task (`notifyTz`) because the server runs in UTC. One notification per due date: unfinished recurring tasks are not re-notified.

## D13 — My Products: one array per profile, AI import via copy-paste JSON (2026-12-19)
- **Decision:** products are a new history array `profiles/{id}.products` (transactional mutators, like other lists) with free-form `fields` for per-product parameters. Spending = Σ price − Σ sale price of sold products. AI-assisted entry works by copying a fixed prompt into any AI chat and pasting its JSON reply into the app, parsed by a hardened sanitizer (`utils/productImport.js`); the data is reviewed before it is saved.
- **Why:** per-aquarium data fits the existing model, sync and export; free-form fields avoid a schema per product type. Copy-paste needs no API key, backend or paid service and works with whatever AI the owner already uses.
- **Alternatives:** calling an AI API from the app with the photo (better UX, but needs a server-side key → Blaze + Cloud Function, cost and abuse protection; possible future upgrade on top of the scheduled-function work); a subcollection per product (more reads, unnecessary at hundreds of items).
- **Consequences:** max 500 products per aquarium and strict length limits keep the profile document far below 1 MiB. Photos are not part of the JSON; they are added in the form.

## D14 — Water tests with AI: one prompt per testing method, same copy-paste flow (2026-12-19)
- **Decision:** reuse the My Products copy-paste flow (D13) for water tests, with four method-specific prompts (test strips, liquid drop kits, digital meters, reports/logs) generated per tank type, plus a per-method "what to attach" guide. Parsing goes through `utils/waterTestImport.js`; the hardening shared with products moved to `utils/importSafety.js`, and the dialog UI to `AiImportParts.jsx`.
- **Why:** each method needs different input for a correct reading — strips can only be read against the package's own color chart (brands differ), drop kits need the card and drop counts, meters need the display, reports need extraction across dates. One generic prompt would invite guessing. Building the prompt from `WATER_PARAMETERS` keeps keys/units in sync and stops the AI from returning parameters the tank type does not track.
- **Alternatives:** reading strip colors in the app (camera + color matching: needs calibration per brand and lighting, unreliable); an AI API call from the app (needs a server key — see D13).
- **Consequences:** color readings from photos are estimates, so results are always reviewed before saving and strip imports are labelled approximate. Values outside physical bounds are dropped; exact re-imports are skipped.

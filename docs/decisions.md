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
**Consequence:** One-way, one-time: later edits in the app are not reflected in the calendar.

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

## D12 — AI assistant through a Cloudflare Worker (2026-12-09)
- **Context:** the app is static and its repo public, so a Claude API key cannot live in the browser. Firebase Cloud Functions would require the Blaze plan.
- **Decision:** a small Cloudflare Worker (`worker/`) on the free plan holds the key. It accepts only the owner: a valid Firebase ID token (verified against Google's public keys, issuer/audience = the Firebase project) whose verified email equals the `OWNER_EMAIL` secret, from an allowed origin. The browser builds the aquarium snapshot (`utils/aiContext.js`) and sends it with the conversation; the Worker adds a fixed system prompt and streams the answer back as NDJSON.
- **Details:** model `claude-opus-5-5` (configurable via `MODEL`), effort `medium`, server-side refusal fallback (`fallbacks: "default"`), automatic prompt caching. The Worker never reads or writes Firestore; phase 1 is read-only advice (no tools).
- **Consequences:** the Worker is deployed separately (`npx wrangler deploy`), not by the GitHub Pages workflow. Snapshot data leaves Firebase for Anthropic's API (not used for training by default). Later phases (photo diagnosis, suggested tasks with confirmation) extend the same endpoint.


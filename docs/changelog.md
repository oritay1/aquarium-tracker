# Changelog

Newest first. One entry per merged change; link decisions (`Dn`) where relevant.

## 2026-12-19
- **Water tests with AI:** "Enter with AI" in the Water Tests form — pick the testing method (strips / drop kit / digital meter / report or log), copy its tank-type-specific prompt, paste the AI reply; hardened parser (`utils/waterTestImport.js`), preview with status colors, one test fills the form, several are added together, duplicates skipped (D14). Shared AI-import hardening (`utils/importSafety.js`) and dialog parts (`AiImportParts.jsx`) now used by both products and water tests.
- **My Products:** new tab with products per aquarium (status, price, sale price, photo, custom fields with suggestions), total spending with sales deducted, "without price" filter, category/month charts, "Add to My Products" from lights/plants/livestock, "Import with AI" (fixed prompt + hardened JSON parser, animated guide), Spending dashboard widget, Excel Products sheet (D13).
- **Maintenance log photos**; header button renamed to "Add aquarium"; tutorial gains a My Products step (12 steps).
- **Plan:** `docs/plans/scheduled-notifications.md` — move notification scheduling to a per-minute Cloud Function (Blaze), because GitHub Actions cron is not timely.
- **Phone notifications:** per-task "Phone notification" option (time + device time zone) and a per-device enable/disable/test card in the Schedule tab; Web Push via FCM with a plain service worker; GitHub Actions job every 10 min sends due notifications exactly once (`pushTokens`, `notificationLog`) (D12). Public VAPID key configured. Notifier logs ids only (public Actions logs); cron moved to off-round minutes. App is now installable (PWA manifest + icons, needed for iPhone). `?tab=` deep link. Excel schedule sheet gains a PhoneNotification column.
- **Agent workflow:** `CLAUDE.md` rule 11 — give a (non-binding) time estimate at the start of every task.

## 2026-12-09
- **Dependencies:** `firebase` 13.5.0 (fixes `@grpc/grpc-js` advisory); `xlsx` moved to SheetJS 0.20.3 from the official CDN tarball (npm copy is abandoned and vulnerable) (D11). `npm audit --omit=dev` is clean.
- **Bundle:** SheetJS is lazy-loaded on Excel export (own chunk, ~490 kB); initial JS 1,655 → 1,382 kB. Export failures show a toast.
- **Tooltips:** instant hover descriptions on every icon button (edit, delete, calendar, skip, power, header actions, dashboard edit controls, close buttons, ⓘ); clearer "skip" text.
- **Tutorial language toggle** (He/En) inside the onboarding modal.
- **Water-change tasks:** "Done" opens a dialog (date, %, notes) and records a real entry in Water Changes (D10).
- **Date display:** `DD/MM/YYYY` everywhere in the UI (charts `DD/MM`); storage unchanged (D9).
- **Onboarding tutorial:** 11-step bilingual guide, shown once per user (`userSettings.tutorialCompletedAt`), reopenable via the header "?" button and the account menu.
- **Documentation:** added `docs/` (architecture, data model, features, calculations, development, operations, decisions, changelog); `CLAUDE.md` slimmed to rules + pointers.
- **Fix:** marking a task done twice (double click / two screens) created duplicate log entries; completion is now idempotent per day and the button locks while saving.
- **Photos** for plants and livestock (D5); **info popovers** for metrics and water parameters; **customizable dashboard** with per-parameter charts and latest-value-per-parameter (D7); **maintenance schedule** with Google Calendar links (D6); **Google avatar** + account menu; Excel "Maintenance Schedule" sheet; deploy workflow on Node 24.
- **Security:** Google sign-in and owner-only Firestore rules (D1).
- **Data safety & fixes:** transactional list writes (D2); profile saves send only settings; local dates (D3); per-type ranges incl. saltwater (D4); edit for all entries; light on/off and height above water; error toasts; full i18n; removed unused `App.css`.

## Earlier
- Initial app: profiles, water tests, charts, water changes, lighting/PAR, inhabitants, logbook, Excel/JSON export; GitHub Pages deployment.

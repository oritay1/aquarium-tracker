# Changelog

Newest first. One entry per merged change; link decisions (`Dn`) where relevant.

## 2026-12-09
- **AI assistant (phase 1):** new "AI Assistant" tab: chat about the active aquarium with quick prompts and streamed answers, via a Cloudflare Worker that verifies the owner and calls Claude (D12). Tutorial step added (12 steps).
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

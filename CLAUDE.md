# CLAUDE.md — Project Rules & Pointers

**Aquarium Maintenance Tracker**: a private, real-time synced React + Vite + Tailwind v4 web app on Firebase (Google Auth + Firestore, Spark plan), hosted on GitHub Pages and embedded in Google Sites.

- Repository: `oritay1/aquarium-tracker` (public) · Live: https://oritay1.github.io/aquarium-tracker/ · Firebase project: `aquarium-tracker-5afbd`
- Full documentation lives in [`docs/`](docs/README.md). Read the relevant file before changing an area:
  - [architecture.md](docs/architecture.md) — directory map, lifecycle, state, write flow, UI conventions
  - [data-model.md](docs/data-model.md) — Firestore collections/schemas (single source of truth), invariants, rules
  - [features.md](docs/features.md) — every feature and its code
  - [calculations.md](docs/calculations.md) — formulas and status/scheduling logic
  - [development.md](docs/development.md) — commands, recipes (add param/widget/tab/list/setting), verification checklist, git workflow
  - [operations.md](docs/operations.md) — deploy, Firebase console, rules, backups, troubleshooting
  - [decisions.md](docs/decisions.md) — why things are the way they are
  - [changelog.md](docs/changelog.md)

## Commands
```bash
npm run dev      # http://localhost:5173/aquarium-tracker/  — uses the LIVE Firestore after sign-in
npm run build
npm run lint
```
Pushing to `main` auto-deploys (GitHub Actions). Work on a branch; merge to `main` only when the user asks.

## Hard rules

1. **Base path:** never remove `base: '/aquarium-tracker/'` from `vite.config.js`.
2. **Writes:** profile history arrays (`waterTests`, `waterChanges`, `maintenanceLogs`, `maintenanceTasks`, `lights`, `plants`, `livestock`, `products`) change ONLY through `onMutate(field, mutator)` / `onMutateMany({...})` → `mutateProfileLists` (Firestore transaction on the server copy). Profile settings change only via `updateProfile`/`createProfile`, which write `PROFILE_FIELDS` only. Never write `undefined`.
3. **Backward compatibility:** existing documents may lack newer fields and may store numbers as strings. New fields are optional; coerce with `Number()`. Never rename stored keys (categories, placements, spectrum/mounting ids, water parameter keys, widget ids, product categories/statuses) — only add.
4. **Dates:** local `YYYY-MM-DD` via `getTodayISO` / `toLocalISODate` / `parseLocalDate`; never `toISOString().split('T')[0]`.
5. **Firebase access** only in `src/services/firebase.js` (client); the only server-side code is the notification sender `scripts/notify/` (Admin SDK, GitHub Actions). No images or large blobs in profile documents (photos go to `photos/`). Per-user synced prefs go to `userSettings/{uid}`; `localStorage` only for per-device UI prefs.
6. **Security & privacy:** access is enforced by Firestore rules in the Firebase Console (not in the repo). Never hardcode the owner's email/UID in code or docs (public repo). Never display or export `deletePasswordHash`. Pasted/imported data (AI JSON for products / water tests) goes only through the hardened parsers `utils/productImport.js` / `utils/waterTestImport.js` (shared helpers in `utils/importSafety.js`: size caps, whitelist, sanitizing) and is reviewed before saving.
7. **i18n & RTL:** every UI string in both `he` and `en` (`src/config/i18n.js`); explanations in `infoTexts.js`; onboarding in `tutorial.js`. Use logical Tailwind utilities (`ps-`, `pe-`, `start-`, `end-`, `text-start`).
8. **Dark mode** variants on every surface; **iframe/mobile**-friendly layouts (no fixed viewport assumptions). Icon-only buttons are wrapped in `<Tooltip>` (with `aria-label`), never native `title`.
9. **Code comments and technical docs in English.** User-facing replies to the owner are in Hebrew.
10. **Docs are part of every change, in the same commit:** update the matching file(s) in `docs/` (features, data model, calculations, decisions, directory map), keep `src/config/tutorial.js` in sync with user-visible features, and append to `docs/changelog.md`.
11. **Time estimate up front:** at the start of every task the owner sends, give a rough estimate of how long the run will take before starting work. It is a non-binding estimate (the actual time may be longer or shorter).

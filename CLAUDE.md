# CLAUDE.md — Project Context & Engineering Guidelines

## Overview
**Aquarium Maintenance Tracker** is a personal, real-time synced web application built with React + Vite + Tailwind CSS v4, backed by Firebase Firestore, hosted on GitHub Pages, and embedded via URL inside Google Sites.

- **Repository:** `oritay1/aquarium-tracker`
- **Live URL:** `[https://oritay1.github.io/aquarium-tracker/](https://oritay1.github.io/aquarium-tracker/)`
- **Firebase Project:** `aquarium-tracker-5afbd` (Firestore database, Spark free tier)

---

## Tech Stack
- **Frontend:** React (Vite 8), Tailwind CSS v4 (`@tailwindcss/vite`, class-based dark mode via `@custom-variant dark`)
- **Database:** Firebase Firestore (real-time sync via `onSnapshot`)
- **Charts:** `recharts`
- **Export:** `xlsx` (SheetJS) for multi-sheet Excel export + raw JSON backup
- **Icons:** `lucide-react`
- **CI/CD:** GitHub Actions (`.github/workflows/deploy.yml`) auto-deploys to GitHub Pages on every push to `main`.

---

## Directory Structure
```text
src/
├── App.jsx                        # Root layout, theme/lang toggles, profile selector, dashboard KPIs, tab router
├── index.css                      # Tailwind v4 entry + dark mode custom variant
├── config/
│   ├── catalogs.js                # Static app catalogs: substrates, light spectra, mounting types, IP ratings, water parameters
│   └── i18n.js                    # Bilingual dictionary: Hebrew (he, RTL) and English (en, LTR)
├── services/
│   └── firebase.js                # Firestore init + CRUD (subscribeToProfiles, createProfile, updateProfile, mutateProfileList, deleteProfile)
├── utils/
│   ├── calculations.js            # Volume, tank age, local dates, CO2 estimate, PAR/DLI model, param ranges/status, SHA-256 hashing
│   ├── lists.js                   # Pure array helpers for history lists (newId, upsertById, removeById, sortByDateDesc)
│   └── exportExcel.js             # 7-sheet .xlsx generator + sanitized .json export
└── components/
    ├── RowActions.jsx             # Shared edit/delete row buttons + add/update form buttons
    ├── SignInScreen.jsx           # Google sign-in screen (popup; "open in new tab" fallback inside iframes)
    ├── ProfileModal.jsx           # Create/Edit aquarium profile (dimensions, glass thickness, substrates, equipment, delete password)
    ├── DeleteProfileModal.jsx     # Warning dialog + SHA-256 password verification before deleting a profile
    ├── WaterTestsTab.jsx          # Log water parameters (date defaults to today), live CO2 estimator, test history table
    ├── ChartsTab.jsx              # Per-parameter Recharts line graphs with target range shading and timeframe filters (7d/30d/90d/All)
    ├── WaterChangesTab.jsx        # Log water changes (% + auto-calculated liters from actual volume)
    ├── LightingTab.jsx            # Manage multiple light fixtures + substrate PAR / DLI / lm-per-L dashboard
    ├── InhabitantsTab.jsx         # Manage plants (with placement) and livestock (fish, shrimp, snails, corals + quantities)
    └── LogbookTab.jsx             # Free-text maintenance journal (trimming, filter cleaning, dosing, algae)
```

---

## Data Architecture (Strict Separation)
1. **App-Level Data (Client/Static — never mixed into profile docs):**
   - User UI preferences in `localStorage`: `aq_lang` (`he` | `en`), `aq_theme` (`light` | `dark`), `aq_profile` (last selected profile ID).
   - Reference catalogs and target ranges in `src/config/catalogs.js` and `src/config/i18n.js`.
2. **Profile-Level Data (Firestore Collection: `profiles`):**
   - Each aquarium profile is an isolated document with ID `tank_<timestamp>_<rand>`.
   - Document schema:
     ```json
     {
       "name": "string",
       "type": "freshwater | saltwater",
       "techLevel": "lowTech | highTech",
       "setupDate": "YYYY-MM-DD",
       "length": "number (cm)",
       "width": "number (cm)",
       "height": "number (cm)",
       "glassThickness": "number (mm)",
       "actualVolume": "number (L)",
       "baseSubstrate": "string",
       "baseSubstrateCustom": "string",
       "baseSubstrateAmount": "string",
       "mainSubstrate": "string",
       "mainSubstrateCustom": "string",
       "mainSubstrateAmount": "string",
       "isFertilized": "boolean",
       "filterModel": "string",
       "waterSource": "string",
       "deletePasswordHash": "string (SHA-256 hex)",
       "lights": [{ "id", "name", "quantity", "watts", "lumens", "dimming", "spectrum", "kelvin", "hasUva", "mounting", "heightAboveWater", "ipRating", "startTime", "endTime", "lifespanHours", "active" }],
       "plants": [{ "id", "name", "placement", "notes" }],
       "livestock": [{ "id", "name", "category", "quantity", "notes" }],
       "waterTests": [{ "id", "date", "nh3", "no2", "no3", "ph", "gh", "kh", "cl2", "co2", "temp", "tds", "po4", "fe", "salinity", "ca", "mg", "notes" }],
       "waterChanges": [{ "id", "date", "percentage", "liters", "notes" }],
       "maintenanceLogs": [{ "id", "date", "category", "notes" }],
       "createdAt": "ISO string",
       "updatedAt": "ISO string"
     }
     ```

3. **Write Rules (prevent lost data across devices):**
   - History arrays (`waterTests`, `waterChanges`, `maintenanceLogs`, `lights`, `plants`, `livestock`) are modified ONLY via `mutateProfileList(profileId, field, mutator)`, which runs a Firestore transaction on the server copy. In components, call the `onMutate(field, mutator)` prop (resolves `true`/`false`; reset forms only on `true`).
   - `updateProfile` / `createProfile` write only the scalar settings listed in `PROFILE_FIELDS` (`firebase.js`); never pass arrays through them.
   - Stored category values (`PLANT_PLACEMENTS`, `LIVESTOCK_CATEGORIES`, `LOG_CATEGORIES`, light `spectrum`/`mounting` ids) are persisted English keys — never rename them; translate via `i18n.js` maps only.
   - New fields must be optional: existing documents may lack them (e.g. lights without `active` are treated as on).

---

## Core Calculations & Domain Rules (`src/utils/calculations.js`)
- **Net Volume:** `((L - 2t) * (W - 2t) * (H - t)) / 1000` where `t = glassThickness / 10` (cm).
- **Dates:** Calendar dates are local `YYYY-MM-DD` strings. Use `getTodayISO()` / `toLocalISODate()` / `parseLocalDate()`; never `toISOString().split('T')[0]` (UTC shifts the day in Israel after midnight).
- **Parameter Status:** `getParamStatus(param, value, tankType)` → `ok` / `warn` (outside `min`–`max`) / `danger` (beyond `warnMin`/`warnMax`). Per-tank-type ranges come from `overrides` in `WATER_PARAMETERS`, resolved by `getParamRange()`.
- **CO₂ Estimate:** `3 * KH * 10^(7 - pH)` (displays an active-soil caveat when `profile.isFertilized === true`).
- **Substrate PAR & DLI:**
  - **Strict Guard:** Must return `{ valid: false }` if tank dimensions are missing OR if any active light lacks `lumens` or `spectrum`. Never fabricate estimates with missing inputs.
  - Converts lumens to PPF via spectrum-specific `ppfPerLumen`, applies mounting efficiency and optional height penalty, divides by internal surface area (`m²`), and applies Beer-Lambert depth attenuation (`exp(-1.4 * depthM)`, where `depthM = (innerH - 8) / 100`).
  - `DLI = ppfdSubstrate * avgPhotoperiodHours * 0.0036`.

---

## Coding Conventions & Constraints
1. **Deployment Base Path:** Never remove `base: '/aquarium-tracker/'` from `vite.config.js` — required for GitHub Pages asset resolution.
2. **Bilingual & RTL Support:** Add all new UI labels to both `he` and `en` in `src/config/i18n.js`. Use logical Tailwind utilities (`text-start`, `end-0`, `ps-*`, `pe-*`) so RTL and LTR render cleanly.
3. **Dark Mode:** Style every new component for both light and dark modes using Tailwind `dark:` variants.
4. **Iframe / Mobile Friendly:** The app runs inside a Google Sites `<iframe>` on both desktop and mobile. Keep layouts responsive and avoid fixed viewport assumptions that break scrolling.
5. **Authentication & Access:** The app is private. Users sign in with Google (`signInWithGoogle` in `firebase.js`, `SignInScreen.jsx`); Firestore is subscribed to only while signed in. Real access control is enforced by Firestore security rules (managed in the Firebase Console, not in this repo) that allow read/write on `profiles` only to the owner account. A `permission-denied` load error shows the "no access" screen. Never hardcode the owner's email or UID in client code (the repo is public).
6. **Security & Privacy:** Never display or export `deletePasswordHash` (keep it stripped in `exportProfileToJSON`). Always verify deletion via `hashPassword()` in `DeleteProfileModal.jsx`.
7. **Code Comments:** Write all code comments and technical documentation in English.

---

## Common Commands
```bash
npm run dev      # Start local dev server at http://localhost:5173/aquarium-tracker/
npm run build    # Production build to ./dist
git add . && git commit -m "Describe change" && git push   # Auto-deploys to GitHub Pages
```

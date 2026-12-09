# Aquarium Maintenance Tracker

A real-time, cloud-synced web application for tracking aquarium maintenance, water chemistry, water changes, lighting/PAR metrics, plants, livestock, and maintenance logs. Built for personal use and designed to run standalone or embedded inside **Google Sites**.

**Live App:** [https://oritay1.github.io/aquarium-tracker/](https://oritay1.github.io/aquarium-tracker/)

## Key Features
- **Multi-Profile Management:** Create, edit, and password-protect deletion of separate aquarium profiles (Freshwater / Saltwater, Low Tech / High Tech).
- **Automatic Volume Calculations:** Computes gross and internal net volume from tank dimensions and glass thickness, plus an editable actual water volume.
- **Water Chemistry & Charts:** Log water parameters (NH₃, NO₂, NO₃, pH, GH, KH, Cl₂, CO₂, Temp, TDS, PO₄, Fe, plus marine Salinity/Ca/Mg), automatic CO₂ estimation from pH/KH, color-coded dashboard status cards, and per-parameter trend charts with target range shading.
- **Lighting & PAR Calculator:** Track multiple light fixtures (watts, lumens, dimming %, spectrum, Kelvin, UVA, IP rating, photoperiod) with automatic substrate PAR (µmol/m²/s), DLI, and lm/L calculations.
- **Water Changes & Logbook:** Track water change percentages (auto-converted to liters), days since last change, and general maintenance events.
- **Customizable Dashboard:** Add, remove and reorder widgets (stats, latest water values, charts, tasks, log, inhabitants); synced per user.
- **Maintenance Schedule:** Recurring or one-time tasks with due/overdue badges, "done" logging, and one-click "Add to Google Calendar" for phone reminders.
- **Photos & Explanations:** Optional photos for plants and livestock, and info popovers explaining every calculated metric and water parameter.
- **Built-in Guide:** A step-by-step tutorial on first sign-in, available any time from the "?" button.
- **Private by Default:** Google sign-in; Firestore rules restrict all data to the owner account.
- **Bilingual & Theme Support:** Instant toggle between Hebrew (RTL) and English (LTR), plus Light/Dark mode.
- **Full Data Export:** Export an entire profile to a structured 8-sheet Excel workbook (`.xlsx`) or full `.json` backup.
- **Real-Time Cross-Device Sync:** Powered by Firebase Firestore so changes made on mobile appear instantly on desktop.

## Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:5173/aquarium-tracker/`.

## Deployment
Pushing to the `main` branch triggers `.github/workflows/deploy.yml`, which builds the Vite app and publishes it automatically to GitHub Pages.

## Documentation
- [`docs/`](./docs/README.md) — architecture, data model, features, calculations, development recipes, operations, design decisions and changelog.
- [`CLAUDE.md`](./CLAUDE.md) — the short rule set for AI coding agents (loaded automatically by Claude Code).

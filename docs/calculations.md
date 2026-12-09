# Calculations

Source of truth: `src/utils/calculations.js`, `src/utils/schedule.js`, and the numbers in `src/config/catalogs.js`. This file explains the formulas; do not duplicate numeric tables here (they would drift).

## Dates
- All calendar dates are local `YYYY-MM-DD`. Use `getTodayISO()`, `toLocalISODate(date)`, `parseLocalDate(str)`, `getISODateDaysAgo(n)`.
- Day differences use `Math.round(ms / 86_400_000)` so 23 h / 25 h DST days still count as one day.
- Why: `toISOString()` is UTC, which shifts the date in Israel between midnight and 02:00–03:00.

## Volume
- `t = glassThickness / 10` (cm)
- Gross = `L × W × H / 1000`
- Net = `(L − 2t) × (W − 2t) × (H − t) / 1000`
- Actual volume (if not entered) = `round(net × 0.85)` — applied when the profile is saved.

## CO₂ estimate
`CO₂ ≈ 3 × KH × 10^(7 − pH)` (mg/L). Returns `null` unless both pH and KH are positive numbers. UI shows an over-estimation caveat when `isFertilized` (active soil lowers pH without CO₂).

## PAR / DLI (`calculateLightingMetrics`)
**Strict guard:** returns `{ valid: false }` if any tank dimension is missing, there are no active lights, or any active light lacks `lumens` or `spectrum`. Never estimate with missing inputs.

For each active light (`active !== false`):
1. `effLumens = quantity × lumens × dimming%`
2. `PPF = effLumens × ppfPerLumen(spectrum)`
3. `effPPF = PPF × mountingEfficiency × heightPenalty`, where `heightPenalty = max(0.7, 1 − 0.012 × heightAboveWater)` for `mounted` lights, else 1.

Then:
- `surfaceArea = innerL × innerW / 10 000` (m²)
- `PPFD_surface = ΣeffPPF / surfaceArea`
- `depth = max(0.1, (innerH − 8) / 100)` (m; 8 cm assumed for substrate + top gap)
- `PPFD_substrate = round(PPFD_surface × e^(−1.4 × depth))`
- `avgHours` = photoperiod hours weighted by each light's effPPF (overnight schedules wrap around midnight)
- `DLI = PPFD_substrate × avgHours × 0.0036`
- `lm/L = Σ effLumens / actualVolume`
- Level: `< 30` low, `30–59` medium, `60–99` medium-high, `≥ 100` high.

## Water parameter status
- Each `WATER_PARAMETERS` entry has `min`, `max`, optional `warnMin`/`warnMax`, and optional `overrides[tankType]` replacing any of them.
- `getParamRange(param, tankType)` resolves the effective range.
- `getParamStatus(param, value, tankType)`:
  - `danger` if `value > warnMax` or `value < warnMin`
  - `warn` if outside `[min, max]`
  - `ok` otherwise; `null` for missing/non-numeric values.
- Used by: dashboard cards, test history cell colors, chart shading, ⓘ range line.

## Maintenance scheduling (`utils/schedule.js`)
- `daysUntil(due)` → negative when overdue. Status: overdue / today / soon (≤ 3 days) / later.
- Done (`advanceTask(task, today, true)`): `next = today + interval`; one-time tasks return `null` (removed).
- Skip (`markDone = false`): `next = dueDate + interval`, repeated until it is after today.
- `buildTaskCompletion(task, markDone)` returns transaction mutators for `maintenanceTasks` (+ `maintenanceLogs` when done). Idempotent per task per day: if the server copy already has `lastDone == today`, or a log with the same `taskId` and date exists, nothing changes.
- Google Calendar recurrence: interval divisible by 7 → `RRULE:FREQ=WEEKLY;INTERVAL=n/7`, else `RRULE:FREQ=DAILY;INTERVAL=n`.

## Photos
- Longest side ≤ 1024 px; JPEG quality tried at 0.8 → 0.7 → 0.6; if the data URL is still > 700 000 chars, the size shrinks by 25% and retries (up to 6 times). Transparent images are flattened onto white.

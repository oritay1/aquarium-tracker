# Data Model

All persistent data is in Cloud Firestore (project `aquarium-tracker-5afbd`). Field values written by the app before a given version may be missing or typed differently — **readers must be defensive** (see [Invariants](#invariants)).

## Collections

### `profiles/{profileId}`

One document per aquarium. ID format: `tank_<timestamp>_<rand>`.

| Field | Type | Notes |
|-------|------|-------|
| `name` | string | required |
| `type` | `'freshwater' \| 'saltwater'` | drives which water parameters & ranges apply |
| `techLevel` | `'lowTech' \| 'highTech'` | |
| `setupDate` | `'YYYY-MM-DD'` | local calendar date |
| `length`, `width`, `height` | string or number (cm) | historically stored as strings from inputs; always read with `Number()` |
| `glassThickness` | string or number (mm) | |
| `actualVolume` | number (L) | defaults to 85% of net volume on save if empty |
| `baseSubstrate`, `mainSubstrate` | string | values from `catalogs.js`; `'Custom / Other'` uses `*Custom` |
| `baseSubstrateCustom`, `mainSubstrateCustom`, `baseSubstrateAmount`, `mainSubstrateAmount` | string | |
| `isFertilized` | boolean | affects CO₂ caveat |
| `filterModel`, `waterSource` | string | |
| `deletePasswordHash` | string | SHA-256 hex; never displayed or exported |
| `createdAt`, `updatedAt` | ISO string | |
| `id` | string | may exist on older docs (redundant copy of the doc id); never written by current code |

History arrays (written **only** via transactional mutators, see [architecture.md](architecture.md#write-flow)):

| Array | Item shape | Order |
|-------|-----------|-------|
| `waterTests` | `{ id, date, notes, <paramKey>: number … }` — only measured params are present | newest first |
| `waterChanges` | `{ id, date, percentage, liters, notes, taskId? }` — `taskId` set when recorded by completing a water-change task | newest first |
| `maintenanceLogs` | `{ id, date, category, notes, taskId? }` — `taskId` set when created by completing a (non-water-change) task | newest first |
| `maintenanceTasks` | `{ id, title, category, intervalDays (0 = one-time), dueDate, time ('' or 'HH:MM'), notes, lastDone?, createdAt }` | any (UI sorts by due) |
| `lights` | `{ id, name, quantity, watts, lumens, dimming, spectrum, kelvin, hasUva, mounting, heightAboveWater, ipRating, startTime, endTime, lifespanHours, active }` — numeric inputs may be strings | insertion |
| `plants` | `{ id, name, placement, notes, photoId? }` | insertion |
| `livestock` | `{ id, name, category, quantity, notes, photoId? }` | insertion |

Item IDs: `<prefix>_<timestamp>_<rand>` via `newId()` (older items: `<prefix>_<timestamp>`). Prefixes: `wt`, `wc`, `lg`, `tk`, `lt`, `pl`, `lv`.

### `photos/{photoId}`

`{ profileId, dataUrl, width, height, createdAt }` — `dataUrl` is a compressed JPEG (`data:image/jpeg;base64,…`, ≤ ~700 KB of text, longest side ≤ 1024 px). Referenced from `plants[].photoId` / `livestock[].photoId`. ID: `ph_<timestamp>_<rand>`.

Lifecycle: created before the referencing entry is saved; deleted when the entry is deleted or its photo replaced/removed; all photos with `profileId == X` are deleted (best-effort) when profile X is deleted.

### `userSettings/{uid}`

Per-user preferences that must sync across devices (including the Google Sites iframe, whose `localStorage` is partitioned):

| Field | Type | Notes |
|-------|------|-------|
| `dashboard` | string[] | ordered widget ids (`config/dashboard.js`), chart widgets as `chart:<paramKey>`; missing → `DEFAULT_DASHBOARD` |
| `tutorialCompletedAt` | ISO string | missing → onboarding is shown automatically |
| `updatedAt` | ISO string | |

## Stored enum keys (never rename)

These English strings are persisted; display labels are in `i18n.js`. Adding new keys is fine; renaming/removing breaks existing data.

- `PLANT_PLACEMENTS`: Foreground, Midground, Background, Epiphyte, Floating
- `LIVESTOCK_CATEGORIES`: Fish, Shrimp, Snail, Coral
- `LOG_CATEGORIES` (logs and tasks): General, Trimming, Filter, Dosing, Algae, WaterChange, WaterTest
- Light `spectrum` ids, `mounting` ids (`LIGHT_SPECTRUM_TYPES`, `MOUNTING_TYPES`), `IP_RATINGS`
- Water parameter keys (`WATER_PARAMETERS[].key`) — they are field names inside `waterTests`
- Dashboard widget ids

## Invariants

1. Calendar dates are stored as local `YYYY-MM-DD` strings (never derived from `toISOString()`) and displayed as `DD/MM/YYYY` via `formatDate`.
2. New fields are optional; code must handle their absence (e.g. a light without `active` is on; an entry without `photoId` has no photo).
3. Numeric-looking inputs may be stored as strings; always coerce with `Number()` when calculating.
4. Never write `undefined` into Firestore (it is rejected) — delete the key instead (see `withPhotoId`).
5. Profile documents must stay well under Firestore's 1 MiB limit: no images or other large blobs inside them.
6. `deletePasswordHash` is never shown, exported (`exportProfileToJSON` strips it) or sent from the profile form unless a new password was typed.

## Security rules

Rules live in the Firebase Console (Firestore → Rules), **not in this repo** (the repo is public and the rules contain the owner's email). Current shape:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null
        && request.auth.token.email == '<OWNER_EMAIL>'
        && request.auth.token.email_verified == true;
    }
  }
}
```

The wildcard covers every collection, so new collections need no rule change. The app itself never hardcodes the owner identity; it reacts to `permission-denied` by showing the "no access" screen.

## localStorage

| Key | Values |
|-----|--------|
| `aq_lang` | `he` \| `en` |
| `aq_theme` | `light` \| `dark` |
| `aq_profile` | last selected profile id |

Only UI preferences that may differ per device belong here; anything that should sync goes to `userSettings`.

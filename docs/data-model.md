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
| `maintenanceLogs` | `{ id, date, category, notes, taskId?, photoId? }` — `taskId` set when created by completing a (non-water-change) task | newest first |
| `maintenanceTasks` | `{ id, title, category, intervalDays (0 = one-time), dueDate, time ('' or 'HH:MM'), notes, lastDone?, createdAt, notify?, notifyTz? }` — `notify: true` (only with a time) sends a phone notification at `dueDate time` in IANA zone `notifyTz`; absent = no notification | any (UI sorts by due) |
| `lights` | `{ id, name, quantity, watts, lumens, dimming, spectrum, kelvin, hasUva, mounting, heightAboveWater, ipRating, startTime, endTime, lifespanHours, active }` — numeric inputs may be strings | insertion |
| `plants` | `{ id, name, placement, notes, photoId? }` | insertion |
| `livestock` | `{ id, name, category, quantity, notes, photoId? }` | insertion |
| `products` | `{ id, name, category, status, price?, salePrice?, quantity?, purchaseDate?, store?, brand?, model?, link?, notes?, fields?: [{ id, label, value }], photoId?, source?: { type: 'light' \| 'plant' \| 'livestock', id }, createdAt, updatedAt? }` — optional keys are omitted when empty (never `''`/`undefined`); `price` = total paid (0 = free, absent = not entered); `salePrice` only when `status: 'sold'`; `source` links an item added via "Add to My Products". Max 500 per profile | newest first (UI sorts by status, date) |

Item IDs: `<prefix>_<timestamp>_<rand>` via `newId()` (older items: `<prefix>_<timestamp>`). Prefixes: `wt`, `wc`, `lg`, `tk`, `lt`, `pl`, `lv`, `pr` (products), `pf` (product fields).

### `photos/{photoId}`

`{ profileId, dataUrl, width, height, createdAt }` — `dataUrl` is a compressed JPEG (`data:image/jpeg;base64,…`, ≤ ~700 KB of text, longest side ≤ 1024 px). Referenced from `plants[].photoId` / `livestock[].photoId` / `maintenanceLogs[].photoId` / `products[].photoId`. ID: `ph_<timestamp>_<rand>`.

Lifecycle: created before the referencing entry is saved; deleted when the entry is deleted or its photo replaced/removed; all photos with `profileId == X` are deleted (best-effort) when profile X is deleted.

### `pushTokens/{tokenId}`

One document per device that enabled phone notifications: `{ token, uid, userAgent, createdAt, updatedAt }`. `token` is the FCM registration token; the id is the first 40 hex chars of its SHA-256. Written by the client (`enablePushNotifications`, refreshed once per session), deleted on disable or by the sender when FCM reports the token as expired. This device's id is kept in `localStorage` `aq_push_token`.

### `notificationLog/{profileId__taskId__YYYY-MM-DDTHH:MM}`

`{ profileId, taskId, due, sentAt }` — written **only by the server-side sender** (`scripts/notify`) to guarantee one notification per task due moment; entries older than 30 days are pruned. Not shown in the app.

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
- `PRODUCT_CATEGORIES` keys: Tank, Lighting, Filtration, CO2, Substrate, Hardscape, Fertilizer, Food, Plants, Livestock, Heating, WaterCare, Testing, Maintenance, Electrical, Other
- `PRODUCT_STATUSES`: inUse, notInUse, sold, discarded

## Invariants

1. Calendar dates are stored as local `YYYY-MM-DD` strings (never derived from `toISOString()`) and displayed as `DD/MM/YYYY` via `formatDate`.
2. New fields are optional; code must handle their absence (e.g. a light without `active` is on; an entry without `photoId` has no photo).
3. Numeric-looking inputs may be stored as strings; always coerce with `Number()` when calculating.
4. Never write `undefined` into Firestore (it is rejected) — delete the key instead (see `withPhotoId`).
5. Profile documents must stay well under Firestore's 1 MiB limit: no images or other large blobs inside them.
6. Imported/pasted data is untrusted: products are accepted only through `parseProductImport`, water tests only through `parseWaterTestImport` (see features.md), and saved only after the user reviews them. AI-imported water tests have exactly the normal `waterTests` shape (no extra keys).
7. `deletePasswordHash` is never shown, exported (`exportProfileToJSON` strips it) or sent from the profile form unless a new password was typed.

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

The wildcard covers every collection, so new collections need no rule change. The notification sender uses the Admin SDK (service account), which bypasses rules. The app itself never hardcodes the owner identity; it reacts to `permission-denied` by showing the "no access" screen.

## localStorage

| Key | Values |
|-----|--------|
| `aq_lang` | `he` \| `en` |
| `aq_theme` | `light` \| `dark` |
| `aq_profile` | last selected profile id |
| `aq_push_token` | id of this device's `pushTokens` doc (present = notifications enabled here) |

Only UI preferences that may differ per device belong here; anything that should sync goes to `userSettings`.

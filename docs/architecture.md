# Architecture

## Stack

| Layer | Technology |
|-------|-----------|
| UI | React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`, class-based dark mode via `@custom-variant dark` in `src/index.css`) |
| Auth | Firebase Authentication — Google provider, popup flow |
| Data | Cloud Firestore (Spark/free plan), real-time via `onSnapshot` |
| Charts | `recharts` |
| Export | `xlsx` (SheetJS 0.20.x from `cdn.sheetjs.com`, lazy-loaded via `import('xlsx')`) for Excel, native Blob for JSON |
| Icons | `lucide-react` |
| Hosting | GitHub Pages (static), embedded in Google Sites via `<iframe>` |
| AI assistant | Cloudflare Worker (`worker/`) → Claude API (`@anthropic-ai/sdk`, default model `claude-opus-5-5`); auth by Firebase ID token |
| CI/CD | `.github/workflows/deploy.yml` — build + deploy on push to `main` |

There is no Firebase backend and no Cloud Functions: all app logic runs in the browser; data access control is enforced only by Firestore security rules (see [data-model.md](data-model.md#security-rules)). The single server-side piece is the AI Worker in `worker/` (deployed separately to Cloudflare, see [operations.md](operations.md#ai-assistant-worker)); it holds the Claude API key and never touches Firestore (D12).

## Directory map

```text
src/
├── main.jsx                 # React entry (StrictMode)
├── index.css                # Tailwind entry + dark variant
├── App.jsx                  # Root: auth gate, header, tabs, subscriptions, write helpers, modals, toast
├── config/                  # Static data only (no React)
│   ├── catalogs.js          # Substrates, light spectra/mounting, IP ratings, WATER_PARAMETERS (+ per-type overrides), stored category keys, task interval presets
│   ├── dashboard.js         # Dashboard widget catalog, sizes, default layout
│   ├── i18n.js              # UI strings: TRANSLATIONS.he / TRANSLATIONS.en
│   ├── ai.js                # AI_ENDPOINT (Worker URL, '' = not configured) and quick-prompt ids
│   ├── infoTexts.js         # ⓘ popover texts (metrics + param_<key>)
│   └── tutorial.js          # Onboarding steps (he/en)
├── services/
│   ├── firebase.js          # The ONLY module that talks to Firebase (auth, profiles, photos, userSettings, getIdToken)
│   └── ai.js                # askAssistant(): POST to the Worker, parse the NDJSON answer stream
├── hooks/
│   └── usePhoto.js          # Load a photo doc by id (cached)
├── utils/                   # Pure logic, no React (except DOM canvas in images.js)
│   ├── aiContext.js         # buildAquariumContext(profile): compact text snapshot sent to the assistant
│   ├── calculations.js      # Volumes, dates (local!), CO₂, PAR/DLI, param range/status, hashing
│   ├── lists.js             # newId, upsertById, removeById, sortByDateDesc
│   ├── schedule.js          # Task status, advance/complete, Google Calendar URL, labels
│   ├── images.js            # compressImage (canvas → JPEG data URL)
│   ├── photos.js            # commitPhotoDraft / withPhotoId (upload-then-save flow)
│   └── exportExcel.js       # 8-sheet .xlsx + sanitized .json export
└── components/
    ├── SignInScreen.jsx     # Google sign-in (popup) + "open in new tab" when framed
    ├── UserMenu.jsx         # Avatar (Google photo) + menu: guide, sign out
    ├── Tutorial.jsx         # Onboarding modal (steps from config/tutorial.js)
    ├── Dashboard.jsx        # Configurable widget grid + edit mode
    ├── ParamChart.jsx       # One parameter line chart (used by ChartsTab and Dashboard)
    ├── InfoTip.jsx          # ⓘ button + popover
    ├── Tooltip.jsx          # Instant hover/focus tooltip for icon buttons (portal, viewport-clamped)
    ├── Photo.jsx            # PhotoPicker (forms), PhotoThumb (+ lightbox)
    ├── RowActions.jsx       # Edit/delete buttons, FormButtons, EditingBadge
    ├── ProfileModal.jsx     # Create/edit profile settings
    ├── DeleteProfileModal.jsx
    ├── WaterTestsTab.jsx
    ├── ChartsTab.jsx
    ├── WaterChangesTab.jsx
    ├── LightingTab.jsx
    ├── InhabitantsTab.jsx
    ├── ScheduleTab.jsx      # Also exports StatusChip, TaskDoneButton (used by Dashboard)
    ├── WaterChangeDoneDialog.jsx # Completion form for water-change tasks
    ├── LogbookTab.jsx
    └── AssistantTab.jsx     # AI chat (conversation state owned by App, per profile)
worker/                      # Cloudflare Worker (own package.json): verifies the owner's Firebase ID token, streams Claude's answer
└── src/index.js
```

Layering rule: `components → hooks/utils/services → config`. `config/` and `utils/` never import components; only `services/firebase.js` imports Firebase SDKs.

## Runtime lifecycle

```mermaid
flowchart TD
  A[App mounts] --> B{onAuthStateChanged}
  B -- undefined --> C["Checking sign-in…"]
  B -- null --> D[SignInScreen]
  B -- user --> E[subscribeToProfiles + subscribeToUserSettings]
  E -- permission-denied --> F["No access screen + switch account"]
  E -- other error --> G[Load error + reload]
  E -- data --> H[Header + tabs + active tab]
  H --> I{userSettings.tutorialCompletedAt?}
  I -- missing --> J[Tutorial modal]
```

- Signing out clears profiles and settings from memory (`subscribeToAuth` callback in `App.jsx`).
- Active profile id, language and theme persist in `localStorage` (see [data-model.md](data-model.md#localstorage)).
- Tabs receive the active profile via props and are keyed by profile id (`key={activeId}`) so form state resets when switching profiles.

## State ownership

| State | Owner | Persistence |
|-------|-------|-------------|
| `user` | `App` (from `onAuthStateChanged`) | Firebase Auth (IndexedDB) |
| `profiles` | `App` (from `onSnapshot`) | Firestore `profiles` |
| `userSettings` (dashboard layout, tutorial flag) | `App` | Firestore `userSettings/{uid}` |
| lang / theme / last profile | `App` | `localStorage` |
| AI conversations (`aiChats`, per profile id) | `App` | memory only (lost on reload) |
| Form drafts, edit mode, popovers | Each component | none |
| Photo cache | `services/firebase.js` (module `Map`) | memory (session) |

There is no global store; `App` passes data and callbacks down. Components never call Firestore directly except through the callbacks below or `services/firebase.js` helpers for photos.

## Write flow

All profile-array writes go through **one path**:

```text
component → onMutate(field, mutator) / onMutateMany({ field: mutator })   (props from App)
          → App.mutateLists → services.mutateProfileLists(profileId, mutators)
          → Firestore transaction: read current doc → mutator(serverArray) → update
          → resolves true / false (false = toast shown, caller keeps form input)
```

Mutators are pure functions of the **server** copy of the array (helpers in `utils/lists.js`, `utils/schedule.js`). This is what prevents lost updates across devices — see [decisions.md](decisions.md#transactional-list-writes).

Profile settings (scalar fields) go through `updateProfile`, which writes only `PROFILE_FIELDS`. Photos and user settings have their own helpers in `services/firebase.js`.

## UI conventions

- **i18n:** every visible string comes from `t` (`TRANSLATIONS[lang]`); long explanations from `infoTexts.js`; onboarding from `tutorial.js`. Stored values (categories, placements, spectrum ids) are English keys translated at render time.
- **RTL:** use logical utilities (`ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`); flip directional icons with `rtl:-scale-x-100`; numbers/units that must stay LTR get `dir="ltr"`.
- **Dark mode:** every surface has a `dark:` variant.
- **Iframe:** the app runs inside Google Sites; avoid `100vh` layouts, keep popovers/modals `fixed` within the iframe, open external links with `target="_blank"`.
- **Icon-only buttons** are wrapped in `<Tooltip label={t.tip…}>` and keep an `aria-label`; never use the native `title` attribute (slow, inconsistent, invisible on touch). The tooltip renders in a `document.body` portal so scroll containers and the header's backdrop blur can't clip or offset it.
- **Modals** mount only while open (`{open && <Modal/>}`) so their state initializes fresh — no reset effects.

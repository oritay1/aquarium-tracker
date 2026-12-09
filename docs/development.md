# Development Guide

## Setup & commands

```bash
npm install
npm run dev      # http://localhost:5173/aquarium-tracker/  (talks to the REAL production Firestore)
npm run build    # production build to ./dist
npm run lint     # oxlint (react + oxc plugins)
```

> ⚠️ There is no separate dev database. Local runs read and write live data after sign-in. Test destructive flows on a throwaway profile and delete it afterwards.

`localhost` is an authorized Firebase Auth domain by default, so Google sign-in works locally.

## Conventions (must follow)

1. **Base path:** never remove `base: '/aquarium-tracker/'` from `vite.config.js`.
2. **i18n:** every UI string in both `he` and `en` (`src/config/i18n.js`); explanations in `infoTexts.js`; onboarding in `tutorial.js`. Keep key sets identical.
3. **RTL:** logical Tailwind utilities (`ps-`, `pe-`, `start-`, `end-`, `text-start`); `rtl:-scale-x-100` for directional icons.
4. **Dark mode:** every surface has `dark:` variants.
5. **Iframe/mobile:** responsive layouts, no fixed viewport assumptions, external links in new tabs.
6. **Writes:** history arrays only via `onMutate` / `onMutateMany` mutators (transactions); profile settings only via `updateProfile` (`PROFILE_FIELDS`); never write `undefined`.
7. **Stored keys** (categories, ids, parameter keys) are never renamed — only added.
8. **Dates:** local `YYYY-MM-DD` helpers only.
9. **Privacy:** never display/export `deletePasswordHash`; never hardcode the owner's email/UID (public repo).
10. **Comments & docs** in English. Update `docs/` in the same commit (see [README.md](README.md#keeping-docs-current)).
11. **Icon buttons:** wrap every icon-only control in `<Tooltip label={t.tipX}>` with an `aria-label` on the control; add the `tip…` string in both languages. No native `title`.
12. **Layering:** only `services/firebase.js` imports Firebase; `config/` and `utils/` never import components; non-component helpers live in `utils/` (oxlint `only-export-components`).

## Recipes

### Add a water parameter
1. Append to `WATER_PARAMETERS` in `catalogs.js` (`key`, labels, unit, `min/max/warnMin/warnMax`, `color`, `types`, optional `overrides`). The `key` becomes a field in `waterTests` — choose it carefully.
2. Add `param_<key>` to both languages in `infoTexts.js`.
3. Add a column in `exportExcel.js` (Water Tests sheet).
4. Everything else (form, table, charts, dashboard, chart widget) picks it up automatically.

### Add a dashboard widget
1. Add `{ id, size }` to `DASHBOARD_WIDGETS` in `config/dashboard.js` (optionally to `DEFAULT_DASHBOARD`).
2. Add `t.widgets.<id>` in both languages.
3. Add a `case '<id>':` in `renderWidget` in `Dashboard.jsx`; wrap with `Card`/`StatCard` and an `InfoTip` where useful.

### Add a history list (new array on the profile)
1. Document it in `data-model.md` (and add it to the list in `CLAUDE.md` rule 2).
2. Initialize it in `createProfile` (`services/firebase.js`); existing docs won't have it — `mutateProfileLists` treats a missing array as `[]`, readers must use `profile.x || []`.
3. Write only via `onMutate('<field>', mutator)` using `utils/lists.js` helpers.
4. Add an Excel sheet if it is user data.

### Add a profile setting (scalar field)
1. Add to `PROFILE_FIELDS` in `services/firebase.js` (otherwise it is silently dropped on save).
2. Add to `EMPTY_PROFILE` and the form in `ProfileModal.jsx`; to the Excel "Profile" sheet; to `data-model.md`.

### Add a tab
1. Component in `src/components/` receiving `{ profile, onMutate, t, lang }`.
2. Register in the `tabs` array and the router in `App.jsx` (use `key={activeId}`).
3. Label in `i18n.js`; a tutorial step in `tutorial.js`; section in `features.md`.

### Add an info popover
Add an entry (both languages) to `infoTexts.js`, then `<InfoTip topic="<key>" lang={lang} t={t} />`.

### Add a user-level (synced) preference
Store it in `userSettings/{uid}` via `saveUserSettings(uid, {...})` (merge write); read from `userSettings` in `App.jsx`. Do not put it in profile documents or `localStorage`.

## Verification checklist (before merging)

- `npm run lint` — no warnings.
- `npm run build` — succeeds.
- Manual run (`npm run dev`) on a test profile, in **both languages** and **both themes**, including mobile width:
  - the changed feature end-to-end (add / edit / delete);
  - a failure path if relevant (e.g. offline → toast, form keeps input);
  - existing data still renders (old documents may lack new fields).
- If logic changed in `utils/`: exercise it in a quick script across time zones (e.g. `TZ=Asia/Jerusalem` and `TZ=America/New_York`). There is no automated test suite yet.
- Docs updated (`docs/`, `CLAUDE.md` if rules/schema changed, `changelog.md`).

### Change the AI assistant
- What the model knows about the tank: `utils/aiContext.js` (keep it deterministic and compact; add a section per new data type).
- How it behaves (tone, format, rules) and limits (message count/size, model, effort): `worker/src/index.js` → `npx wrangler deploy`. Keep the system prompt stable (it is the cached prefix); per-request data goes after it.
- UI strings `ai*` / quick prompts `aiQuick_<id>` (ids in `config/ai.js`) in both languages.
- Test the Worker locally: `cd worker && npx wrangler dev --var OWNER_EMAIL:<you>` and point `AI_ENDPOINT` at `http://localhost:8787` temporarily (do not commit that).

### Update dependencies
- `npm outdated`, then `npm install <pkg>@<version>`; run `npm audit --omit=dev` (should report 0 vulnerabilities).
- `xlsx` is **not** from the npm registry: bump the version in the `cdn.sheetjs.com` tarball URL (see decisions D11).
- Rebuild and compare chunk sizes; keep heavy, rarely used libraries behind dynamic `import()`.

## Git workflow

1. Branch from `main` (`feature/…` or `fix/…`). Never commit directly to `main`.
2. Small, descriptive commits; docs in the same commit as the code they describe.
3. Verify (checklist above), then fast-forward merge into `main` and push → GitHub Actions deploys.
4. Delete the merged branch.
5. Firestore rule changes (console) that new code depends on must be published **before** deploying that code, and must stay compatible with the currently deployed version.

# Operations

## Environments

| | |
|---|---|
| Live app | https://oritay1.github.io/aquarium-tracker/ (also embedded in Google Sites) |
| Repository | `oritay1/aquarium-tracker` (public) |
| Firebase project | `aquarium-tracker-5afbd` — Spark (free) plan |
| Data | Cloud Firestore (default database) — the only database; local dev uses it too |

## Deployment

- Push to `main` → `.github/workflows/deploy.yml`: checkout → Node 24 → `npm ci` → `npm run build` → upload `dist/` → deploy to GitHub Pages.
- Commits that only change `*.md` files do not trigger a deploy (`paths-ignore`). Run the workflow manually (`workflow_dispatch`) if needed.
- Watch: `gh run list --workflow deploy.yml` / `gh run watch <id>`.
- Rollback: `git revert <commit>` on `main` and push (redeploys the previous code). Data is not rolled back.

## Firebase console configuration

| Setting | Where | Value |
|---------|-------|-------|
| Auth provider | Authentication → Sign-in method | Google: enabled |
| Authorized domains | Authentication → Settings | `localhost`, `oritay1.github.io` (plus Firebase defaults) |
| Firestore rules | Firestore → Rules | owner-only wildcard rule (see [data-model.md](data-model.md#security-rules)) |

The Firebase web config in `services/firebase.js` (including `apiKey`) is public by design; security comes from the rules.

### Changing rules safely
1. Publish rules that work for **both** the deployed app and the new code.
2. Deploy the new code.
3. Tighten rules afterwards if needed.
4. Keep the previous rules text to paste back as a rollback.

Quick check that anonymous access is blocked (expects HTTP 403):
```bash
curl -s -o /dev/null -w "%{http_code}\n" \
  "https://firestore.googleapis.com/v1/projects/aquarium-tracker-5afbd/databases/(default)/documents/profiles?key=<apiKey>"
```

## Backups

- In-app: header download button → "Full backup (.json)" per profile (excludes the password hash; photos referenced by id only) or Excel.
- Take a JSON backup before rule changes, data migrations, or risky releases.
- There is no automated backup on the Spark plan (scheduled exports require Blaze).

## Quotas (Spark plan, per day unless noted)

Firestore: 50 000 reads, 20 000 writes, 20 000 deletes, 1 GiB stored. Typical use is far below this. Each photo thumbnail costs one read per page session (cached in memory); each list change is one transaction (1 read + 1 write).

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| "Google sign-in is not enabled… or domain not authorized" | Provider disabled or domain missing | Enable Google provider; add the domain under Authorized domains |
| Sign-in popup blocked / nothing happens inside Google Sites | Browser blocks popups or third-party storage in iframes | Use "open in new tab" on the sign-in screen |
| Google "Verifying it's you… passkey" hangs | Passkey prompt hidden/unsupported (e.g. embedded browser) | "Try another way", or use a regular Chrome/Safari window |
| "This account does not have access" | Signed in with an account not allowed by the rules | Switch account, or update the rules' email |
| "Save failed" toast | Offline, rules denied the write, or a transaction conflict that exhausted retries | Check connection; check rules; retry |
| Photos fail to upload but other saves work | Rules don't cover `photos/` | Use the wildcard rule |
| Dashboard layout doesn't persist / tutorial shows every time | Rules don't cover `userSettings/` | Use the wildcard rule |
| Old UI after deploy | Browser cache | Hard reload (Cmd/Ctrl+Shift+R) |

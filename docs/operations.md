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

- `.github/workflows/notify.yml` runs every 10 minutes (and manually, with an optional dry run) to send task notifications. It exits quietly until the `FIREBASE_SERVICE_ACCOUNT` secret exists. GitHub disables scheduled workflows in public repos after 60 days without repository activity: re-enable it under Actions → Task notifications.

## Firebase console configuration

| Setting | Where | Value |
|---------|-------|-------|
| Auth provider | Authentication → Sign-in method | Google: enabled |
| Authorized domains | Authentication → Settings | `localhost`, `oritay1.github.io` (plus Firebase defaults) |
| Firestore rules | Firestore → Rules | owner-only wildcard rule (see [data-model.md](data-model.md#security-rules)) |

The Firebase web config in `services/firebase.js` (including `apiKey`) is public by design; security comes from the rules.

### Phone notifications setup (one-time)
1. Firebase Console → Project settings → **Cloud Messaging**: make sure *Firebase Cloud Messaging API (V1)* is enabled. Under **Web configuration → Web Push certificates** click *Generate key pair* and copy the public key into `PUSH_VAPID_KEY` in `src/services/firebase.js` (public by design), then deploy.
2. Firebase Console → Project settings → **Service accounts** → *Generate new private key* (JSON). In GitHub: repository Settings → Secrets and variables → Actions → *New repository secret* named `FIREBASE_SERVICE_ACCOUNT` with the whole JSON as the value. Delete the downloaded file afterwards. Never commit it.
3. GitHub → Actions → *Task notifications* → *Run workflow* (dry run) to check the setup in the log.
4. On each phone: open the app directly (not inside Google Sites; on iPhone first *Add to Home Screen* and open from the icon) → Schedule tab → *Enable on this device*.

The service account has full admin access to the project: keep it only in the GitHub secret; rotate it (delete the key in Google Cloud → IAM → Service accounts) if it may have leaked.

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
| No phone notification arrives | Device not enabled, workflow disabled/failing, secret missing, task without `notify`/time, or OS-level notification settings | Check the Schedule tab card on the phone; check Actions → Task notifications logs; check phone notification settings for the browser/app |
| "Notifications not set up" in the app | `PUSH_VAPID_KEY` empty | Setup step 1 above |
| iPhone: no "Enable" button | Opened in Safari rather than from the Home Screen icon, or iOS < 16.4 | Add to Home Screen and open from there |

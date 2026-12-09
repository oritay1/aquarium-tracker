# Operations

## Environments

| | |
|---|---|
| Live app | https://oritay1.github.io/aquarium-tracker/ (also embedded in Google Sites) |
| Repository | `oritay1/aquarium-tracker` (public) |
| Firebase project | `aquarium-tracker-5afbd` — Spark (free) plan |
| Data | Cloud Firestore (default database) — the only database; local dev uses it too |
| AI Worker | Cloudflare Worker `aquarium-ai` (free plan), code in `worker/`, URL in `src/config/ai.js` |

## Deployment

- Push to `main` → `.github/workflows/deploy.yml`: checkout → Node 24 → `npm ci` → `npm run build` → upload `dist/` → deploy to GitHub Pages.
- Commits that only change `*.md` files do not trigger a deploy (`paths-ignore`). Run the workflow manually (`workflow_dispatch`) if needed.
- Watch: `gh run list --workflow deploy.yml` / `gh run watch <id>`.
- Rollback: `git revert <commit>` on `main` and push (redeploys the previous code). Data is not rolled back.

## AI assistant Worker

Deployed by hand (not by GitHub Actions). One-time setup, from `worker/`:

1. `npm install`, then `npx wrangler login` (Cloudflare account, free plan).
2. `npx wrangler secret put ANTHROPIC_API_KEY` — a Claude API key from the Claude Console (set a monthly spend limit there).
3. `npx wrangler secret put OWNER_EMAIL` — the owner's Google account email (only this verified account may call the Worker; never commit it).
4. `npx wrangler deploy` → prints `https://aquarium-ai.<subdomain>.workers.dev`. Put that URL in `src/config/ai.js` (`AI_ENDPOINT`) and deploy the app.

- Non-secret settings are in `worker/wrangler.toml`: `FIREBASE_PROJECT_ID`, `ALLOWED_ORIGINS` (live site + `http://localhost:5173`), `MODEL`.
- Change the model: edit `MODEL` and `npx wrangler deploy` (no app deploy needed).
- Logs: `npx wrangler tail`. Rotate the key: `wrangler secret put ANTHROPIC_API_KEY` again, then revoke the old one in the Console.
- Cost: billed per token by Anthropic. A question sends ~1–3k tokens of snapshot + history; with Opus 5.5 ($4 / $20 per million input/output tokens) that is a few cents per answer. Workers free plan: 100k requests/day, 10 ms CPU per request (waiting for Claude does not count).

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
| Assistant: "not connected yet" notice | `AI_ENDPOINT` empty | Deploy the Worker and set the URL in `src/config/ai.js` |
| Assistant: "can't reach the server" | Wrong URL, Worker down, or origin not in `ALLOWED_ORIGINS` (CORS) | Check the URL; `npx wrangler tail`; add the origin |
| Assistant: "not allowed" | `OWNER_EMAIL` secret missing/different, or `FIREBASE_PROJECT_ID` wrong | Re-set the secret |
| Assistant: "something went wrong" on every question | Invalid/expired API key or no credit | `npx wrangler tail`; check the Claude Console |
| Dashboard layout doesn't persist / tutorial shows every time | Rules don't cover `userSettings/` | Use the wildcard rule |
| Old UI after deploy | Browser cache | Hard reload (Cmd/Ctrl+Shift+R) |

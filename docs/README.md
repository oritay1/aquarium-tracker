# Aquarium Maintenance Tracker — Documentation

Technical documentation for maintainers (human or AI). Start here, then open the file for the area you are changing.

| File | What it covers | Read it when… |
|------|----------------|---------------|
| [architecture.md](architecture.md) | Stack, runtime lifecycle, state ownership, component map, write flow | You need the big picture or touch `App.jsx` / `services/` |
| [data-model.md](data-model.md) | Firestore collections & schemas, invariants, security rules, localStorage | You add/rename a field, a list, or a collection |
| [features.md](features.md) | Every user-facing feature and where its code lives | You change or extend a feature |
| [calculations.md](calculations.md) | Volume, CO₂, PAR/DLI, parameter status, scheduling math | You touch `utils/calculations.js` or `utils/schedule.js` |
| [development.md](development.md) | Setup, conventions, step-by-step recipes, verification checklist, git workflow | Before writing code |
| [operations.md](operations.md) | Deployment, Firebase console setup, rules, backups, quotas, troubleshooting | You deploy, change rules, or debug production |
| [decisions.md](decisions.md) | Why things are built the way they are (with alternatives considered) | Before changing an architectural choice |
| [plans/](plans/) | Approved, not-yet-implemented plans (each is self-contained and executable by an agent) | You are asked to execute a plan |
| [changelog.md](changelog.md) | Dated history of notable changes | After every change (append an entry) |

The short, always-loaded rule set for AI agents is [`../CLAUDE.md`](../CLAUDE.md).

## Keeping docs current

Documentation is part of every change, in the same commit as the code:

- New/changed feature → `features.md` (+ `tutorial.js` texts if the onboarding describes it).
- New/changed field, list or collection → `data-model.md` (the single source of truth for schemas).
- New/changed hard rule → `../CLAUDE.md`.
- New/changed formula or range logic → `calculations.md`.
- New architectural choice → a new entry in `decisions.md`.
- New file or folder → the directory map in `architecture.md`.
- Every merged change → one line in `changelog.md`.

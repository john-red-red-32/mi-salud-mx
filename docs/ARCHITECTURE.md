# Architecture
Native browser ES modules, strict TypeScript 5.8.3, CSS, Node 22 HTTP and test runners. Chosen because local npm/GitHub DNS unavailable; no runtime dependencies. Static build dist/, hash routing, no hot reload. GitHub Actions runs npm install and npm run check. Lint is a lightweight unsafe DOM/untyped escape scan, not ESLint.

| Owner | Directory |
|---|---|
| Core | src/app.ts, src/contracts.ts, src/demo.ts, src/ui.ts, src/features/shared.ts, src/features/index.ts, styles.css, tooling |
| Medication scanning/prescriptions | src/features/medications/ |
| Safety | src/features/safety/ |
| Records and labs | src/features/records/ |
| Samsung/context | src/features/wearable/ |
| ElevenLabs | src/features/voice/ |
| Research | src/features/research/ |
| Appointments/reminders | src/features/appointments/ |
| Commercial | src/features/referrals/ |
| Final integration | cross-module coordination, smoke tests, demo script |

Each feature exports a FeatureView; registry routes stable. Add unique tests in tests/. Safety/referrals service-only; coordinate consumption with relevant screens. Use ui.el with text nodes. FeatureContext supplies cloned data snapshot, navigation, scan callback and queued update(draft => ...) persistence; use update rather than direct localStorage. Core scan modal/dashboard are integration points. Coordinate additional CSS/assets with build script (currently copies root CSS only). No real auth, encryption, sync, uploads or secret storage. LocalStorage is demo-only; memory fallback on failure; reset in profile.

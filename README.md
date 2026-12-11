# Mi Salud — Guadalajara Deskathon 2026

**Mantén el control de tu salud.** Mexico-first personal health organiser. All patient records in this prototype are fictional.

## Try the actual integrated application

- Canonical Deskathon application: https://mi-salud-mx.pages.dev/ (production branch: integration/deskathon-demo)
- Runnable source: https://github.com/john-red-red-32/mi-salud-mx/tree/integration/deskathon-demo
- Integration draft: https://github.com/john-red-red-32/mi-salud-mx/pull/10

The integration branch is the competition version; main has not been merged. Start from the public URL, choose **Preparar mi consulta** on Inicio (or ask the same task in Habla con Mi Salud), and receive a structured, source-linked consultation summary. Expand **Actividad de las herramientas** to see measured real local calls. Save, copy, download TXT or print via the browser. Secondary demo: scan the fictional ibuprofen package, confirm active ingredient and strength, review the documented interaction with recorded warfarin, and open the original reference.

## Run locally

Node 22; `git clone -b integration/deskathon-demo https://github.com/john-red-red-32/mi-salud-mx.git`, `cd mi-salud-mx`, `npm install`, `npm run dev`. Open http://127.0.0.1:4173. Restart after editing. `npm run check` runs lint, strict typecheck, production build and unit/integration tests. `npm run build` produces dist/. Browser suites require Playwright (see GitHub Actions). Reset fictional local records from Mi perfil.

## Architecture and evidence

- [Architecture and shared contracts](docs/ARCHITECTURE.md), [feature contracts](docs/FEATURE_CONTRACTS.md), [design system](docs/DESIGN_SYSTEM.md).
- [Competition readiness, benchmark protocol, costs, and submission](docs/DESKATHON_SUBMISSION.md).
- [Clinical engine](features/medication-safety/core.mjs): rules with original DailyMed/FDA links, verified date, applicability and limitations. The engine is deterministic and independent of commercial services. No alerts is not proof of safety; no diagnosis or prescribing.
- [Consultation task](src/features/consultation/workflow.ts): six real local tool calls, scoped record retrieval, trace, explicit unavailable states and nine output sections. The task router is rule-based, not a live autonomous LLM. AI-assisted development is separate from application runtime execution.
- [Actual CI evidence](https://github.com/john-red-red-32/mi-salud-mx/actions/workflows/deskathon-browser.yml); exact current release test links in the draft PR. Benchmark test writes raw timing JSON and downloadable sample summaries to workflow artifacts.

## Real versus simulated

Real: browser-local records, confirmed lab grouping and status, medication confirmation, source-linked clinical rule evaluation, local task execution and document generation, local reminder logic, saved summary, language preference, research links to cached real references. Simulated: patient information, package recognition/OCR, Samsung Health ingestion, live ElevenLabs session (not configured in the public preview), pharmacy/lab/clinic availability, commercial transactions, research monitoring. No real patient data or credentials, no paid external requests. Deska community panel is bundled in this repository; native host testing remains outstanding. See submission document.

Read AGENTS.md and docs before implementing. No direct merge to main.

## Deska community panel
Load [panels/mi-salud](panels/mi-salud/README.md) in Deska desktop 2.9.0+ to try the standalone fictional health panel and its eight MCP actions. See the panel README for installation, demonstration, and tests. Native runtime verification is required; no live sync or Marketplace approval is claimed.

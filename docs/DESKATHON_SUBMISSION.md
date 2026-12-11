# Deskathon 2026 — release and submission packet

Official source: https://deskathon.deska.dev/en-vivo — public GitHub/GitLab repo, video visible without an account and no longer than two minutes, description, optional preview, optional Deska package with installation instructions. Deadline Saturday 12 Dec 2026, 12:00 Guadalajara (UTC−6). The public official agenda does not enumerate four screen states; our interpretation is success/loading/empty/error. Thursday 18:00 working URL, Friday 13:00 states, Friday 18:00 feature freeze, Saturday 09:00 final media, 11:00 target submission are team milestones; public deadline is noon.

## Priority and evidence

| Criterion | Evidence | Remaining work |
| --- | --- | --- |
| End-to-end result (30) | Dashboard and assistant request invoke the real local consultation workflow, nine sections, saved/exported document, six tool trace entries. Secondary scanner confirms ingredient/strength and evaluates verified rule. | Verify exact hosted release and film uninterrupted result. |
| Agents do the work (25) | Runtime tool functions retrieve structured records and calculate observations; tool statuses, IDs and measured timings are logged. AI-assisted development uses coordinated feature branches. | Runtime is deterministic, not live autonomous AI; live agent model and external tool calls not proven. Do not claim full agent criterion. |
| Consumer usability (20) | Shared pastel system, three languages, compact mobile, progressive disclosure; actual browser regressions. | Four-state audit across all essential routes still needed; native-language completeness and human usability review. |
| Originality (15) | Integrated personal health records, medication evidence, wearable context and consultation output for Mexico. | Judges assess novelty; no self-awarded points. |
| Video and description (10) | Spanish script and draft description below. | Film, edit, upload and verify anonymous video access. |
| Deska panel (+7), actions (+3) | Dedicated feature branch feat/deska-integration; no independent package or host execution verified at time of this packet. | Integrate only after real manifest/package, install and agent-call verification; optional, do not block public preview. |

## Demo flow
1. Fresh browser or Mi perfil → Restablecer demostración. The shell shows fictional data.
2. Inicio → Preparar mi consulta. A real task reads upcoming appointment, confirmed labs, active meds, wearable records, safety rule library, recorded follow-ups. Output includes latest results, trend, reference classifications, medication strength distinct from dose, simulated wearable data, limitations, recorded follow-ups and questions.
3. Expand Actividad de las herramientas: show actual tool names, records, statuses and timings. Copy/download or save and reopen via Mi expediente. Print is browser-dependent.
4. Secondary: Escanear medicamento → Usar muestra de demostración → Analizar medicamento → confirm active ingredient and strength → Revisar seguridad → original DailyMed evidence for ibuprofen/warfarin. The package recognition is simulated, safety evaluation is real local logic.

## Runtime and development are different
Runtime local workflow is a bounded rule-based orchestrator; it performs real read-only calls to local record/clinical/wearable functions; it is not autonomous LLM reasoning, no network call and no tokens. Existing voice adapter uses deterministic intent routing and a local text demo; live ElevenLabs is not configured on the public preview. Tool errors are recorded as status and elapsed time with no raw error/patient secret displayed. Clinical data never comes from commercial referrals. User explicitly saves a summary; all other record retrieval is read-only.
Development: core contracts and cloned Store snapshots connect nine feature workstreams (scanner, safety, records, wearable, voice, research, appointments, commercial and master integration); individual GitHub branches/draft PRs, tests and stable IDs. Separate Deska branch and feature chats remain intact; merge only after review. Master integration branch remains separate from main.

## Seven hidden costs
| Cost | Current handling | Measurement/limitation |
| --- | --- | --- |
| Latency | Read local records once per task, no remote model round trip. | CI browser benchmark raw timings; per-tool performance.now trace. No production latency claim. |
| API/tokens | Zero external requests in public workflow, CSP connect-src none. | No paid runtime API/token spend in tested path; hosting and human/development costs not measured. |
| Reliability | Explicit loading, successful, empty and unavailable consultation states; no false clinical completion; deterministic fallback. | Unit tests and local/hosted browser suites, no SLA or clinical validation. |
| Context | Patient ID, confirmed measurements, active confirmed medication, recent source records, next appointment. | Latest per analyte plus haemoglobin trend; source IDs preserved; no full unbounded LLM context. |
| Debugging | Tool name, outcome, record count, IDs, elapsed time; CI artifacts. | Local-only trace, no production observability or secret logging. |
| Security | Fictional patient guard, no real uploads/remote requests in hosted preview; no API credentials required. | No production auth, encryption, privacy compliance audit or clinical certification. |
| Maintenance | Strict TS, shared contracts, tests, native browser UI, versioned local storage. | Language catalogue and clinical reference updates require review; no staffing estimate. |

## Benchmark
Run `node tests/consultation-browser.mjs` with the local dev server and installed Playwright; optional DESKATHON_URL selects hosted preview. It records five Chromium wall-clock trials per path per viewport (390px, 1280px) and asserts shared core facts from the identical fictional patient: haemoglobin 13.2 and 11.2 g/dL, warfarin 5 mg strength, next consultation. One-click task also checks nine sections, six tools, 7h42 sleep and 5/7 snoring. Timing starts on loaded home; completion is visible document. Existing appointment preparation interface is a **scripted UI comparison**, not a human/manual study and differs in output scope; no claim of equivalent output or human time saving. Raw JSON and screenshots are in CI artifacts. Actual run 48679570782 (commit 8765f5e; https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48679570782): local 390px one-click median 54.2 ms (52.8–73.3), existing preparation proxy 64.7 ms (46.6–110.2); local 1280px 52.7 ms (50.8–56.5) vs 61.9 ms (46.3–68.2). Hosted 390px one-click 53.5 ms (52.9–66.8) vs 64.6 ms (63.3–67.8); hosted 1280px 52.4 ms (51.2–63.0) vs 63.1 ms (46.7–65.8). Five trials per path/viewport/environment. These are loaded-page automated UI latency measurements, not human time savings. Primary numerical claim: 6 real local tools, 9 sections, and a 53.5 ms median in five automated mobile hosted runs.

For the full human benchmark: same fresh fictional snapshot and device, randomise A/B order, ask the same person to gather appointment, latest labs/reference ranges and trend, medication strength/schedule, seven-night wearable summary, follow-ups, safety coverage and limitations, and produce all nine sections in a shareable document. Time from task instruction to complete output, score against exact source values and missing-data handling, repeat at least five paired trials, report median/range, sample size and failures. Do not substitute automated click times for human performance. This human benchmark has not been run.

## Four states
Primary consultation: success with finished document, loading spinner during actual work, empty with no confirmed records, error with failed tools and no saving as complete. Tests exercise empty/error via controlled fictional inputs. Other essential screens have existing native loading/empty/error paths to varying degrees; a full per-route four-state verification is not yet complete.

## Two-minute video (es-MX, 120 seconds maximum)
**0:00–0:10** — Nuestra información de salud vive en recetas, estudios y aplicaciones que no se comunican. Mi Salud reúne todo en un solo lugar, para pacientes en México.
**0:10–1:10** — Mariana tiene una próxima consulta. Le pide a Mi Salud que prepare su resumen. [Abrir URL, seleccionar Preparar mi consulta, mostrar el resultado sin cortes.] Aquí están sus análisis confirmados, los valores fuera del intervalo de su laboratorio, su medicamento y las observaciones de sueño. La concentración no es una dosis; los datos de actividad son simulados. También reúne las preguntas que puede llevar con su profesional. Mariana puede guardar, copiar o descargar el documento. No tiene que armarlo manualmente.
**1:10–1:35** — [Expandir actividad real.] El flujo consulta seis herramientas locales y registra qué datos recuperó. Las reglas verificadas de seguridad conservan sus referencias originales. El flujo actual es por reglas, no un modelo autónomo en vivo. Desarrollamos el producto con agentes de IA coordinados por ramas y contratos compartidos. [Si se verifica Deska, sustituir una frase por la instalación y una acción real.]
**1:35–1:50** — En cinco pruebas automatizadas con la vista móvil publicada, el resumen de nueve secciones estuvo listo en una mediana de 53.5 milisegundos, frente a 64.6 de la interfaz anterior. Es una medición técnica, no de ahorro de tiempo humano.
**1:50–2:00** — Mi Salud. Mantén el control de tu salud. Prueba la aplicación en el enlace y consulta el código público. [Mostrar URL y rama; finalizar antes de dos minutos.]

## Descripción para entregar
Mi Salud es un organizador personal de salud diseñado para México. Reúne medicamentos, análisis, expedientes, citas y datos de actividad para que una persona pueda entender su información y preparar una consulta. El flujo principal recupera registros estructurados, consulta reglas clínicas con referencias originales y genera un resumen descargable con observaciones y preguntas. El prototipo realiza estas tareas localmente mediante reglas; no presenta una IA autónoma en vivo. Se desarrolló con agentes de IA especializados, coordinados por ramas de GitHub, interfaces compartidas y pruebas de integración. Los registros, el reconocimiento de empaques, los datos de Samsung Health, la voz en vivo y las operaciones comerciales son ficticios o simulados; las referencias, la lógica, la recuperación y la generación del documento funcionan. A futuro, las integraciones voluntarias con farmacias y laboratorios y una membresía podrían financiar el servicio sin influir en las alertas clínicas. Mi Salud no sustituye la atención médica. La integración Deska se documentará solo si se verifica la instalación y ejecución de acciones.

## Final submission checklist
Public repo confirmed; direct integration branch link; preview link; actual CI links and benchmark artifact; film anonymous-access video; finalize description; optional verified panel installation; no secrets or real health information; no main merge; submit from Mi equipo by Saturday noon.

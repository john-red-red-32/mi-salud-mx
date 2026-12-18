# Mi Salud — Guadalajara Deskathon 2026

**Mantén el control de tu salud.** Organizador personal de salud diseñado para México. Prototipo con información de pacientes completamente ficticia; complementa, no sustituye, la atención médica.

## Entrega / Submission

- **[Video final en español](https://youtu.be/CWhOidfuQ40)** — demostración y presentación del producto.
- **[Probar Mi Salud](https://mi-salud-mx.pages.dev/)** — aplicación pública de demostración; no se requiere una cuenta para navegar por el prototipo.
- **[Código de la competencia](https://github.com/john-red-red-32/mi-salud-mx/tree/integration/deskathon-demo)** — rama `integration/deskathon-demo` (no usar `main`, que se conserva sin integrar).
- **[Documento de entrega, pruebas y límites](docs/DESKATHON_SUBMISSION.md)**
- **[Panel de Deska: instalación y acciones](panels/mi-salud/README.md)**

## Visión del producto: información conectada, no solo almacenada

Una farmacia conoce los medicamentos que surte; un laboratorio conoce sus resultados; un reloj registra el descanso; el paciente conserva sus recetas y antecedentes. Mi Salud conecta esas perspectivas mediante un expediente personal compartido. La diferencia no está en tener más pantallas, sino en utilizar información que normalmente se revisa por separado para detectar preocupaciones documentadas, preparar consultas y facilitar la continuidad de atención.

El público inicial son pacientes en México y sus redes de atención. En un producto comercial, cada paciente tendría una cuenta y podría incorporar sus registros personalmente o con ayuda de una farmacia autorizada. El prototipo permite explorar esa experiencia mediante la cuenta ficticia de Mariana, sin registro real.

### Guía ampliada para evaluación técnica

**[Capacidades completas, escenarios, arquitectura y modelo comercial](docs/PRODUCT_CAPABILITIES.md)** — mapa de las funciones desarrolladas, conexiones entre módulos, código fuente, pruebas reproducibles, distinción entre resultados funcionales y simulaciones, y cobertura de los 100 puntos principales + 10 de Deska. Esta guía complementa el video y los campos breves de entrega; no sustituye la prueba del producto.

| Área | Función y conexión | Código |
|---|---|---|
| Inicio y perfil | Identidad ficticia, resumen, datos personales, contactos, preferencias y navegación contextual. | [Plataforma](src/app.ts), [perfil](src/features/profile/) |
| Medicamentos | Cámara, carga, OCR local, confirmación, historial y estado de tratamiento. | [Scanner](features/medication-scanner/), [integración](src/features/medications/) |
| Seguridad | Reglas referenciadas, antecedentes, revisión prospectiva, alertas persistentes y preguntas clínicas. | [Motor](features/medication-safety/), [adaptador](src/features/safety/) |
| Expediente | Documentos, especialidades sugeridas, confirmación, procedencia y diario. | [Expediente](src/features/records/), [diario](src/features/diary.ts) |
| Análisis | Agrupación, rangos, gráficas, tendencias, explicaciones y resumen personalizado. | [Experiencia de análisis](src/features/records/lab-experience.ts), [educación](src/features/records/lab-education.ts) |
| Actividad y sueño | Observaciones simuladas, métricas, cobertura de oxígeno, contexto y registro de síntomas. | [Wearables](src/features/wearable/) |
| Asistente | Conversación, recuperación y síntesis, revisión de medicamentos nuevos, voz y herramientas trazables. | [Asistente](src/features/voice/), [API de voz](functions/api/voice/) |
| Consulta | Tarea de seis herramientas, nueve secciones, guardado y exportación. | [Flujo de consulta](src/features/consultation/workflow.ts) |
| Investigación | Temas seguidos, publicaciones, etapas de evidencia, fuentes y ruta de actualización Europe PMC. | [Radar](src/features/research/), [API](functions/api/research.js) |
| Citas y reposiciones | Calendario, avisos locales, existencias, pronóstico y preparación de citas. | [Agenda](src/features/appointments/) |
| Farmacias y servicios | Preferencias, consultas autorizadas, directorio simulado y prototipo de panel comercial. | [Socios](src/features/referrals/) |
| Deska | Panel independiente con ocho acciones MCP de lectura y escritura. | [Panel](panels/mi-salud/) |

### Modelo comercial

La farmacia puede beneficiarse de una relación continuada con el paciente y de reposiciones oportunas; Mi Salud plantea una pequeña comisión sobre transacciones autorizadas, cobros recurrentes voluntarios, solicitud de estudios y servicios premium opcionales. La aplicación ya contiene flujos de consulta de disponibilidad, consentimientos, estimaciones de reposición y un prototipo de métricas comerciales simuladas. La pasarela de pagos, autorizaciones de débito, catálogo real, inventario operativo del socio y cuenta real de paciente son siguientes pasos, no integraciones terminadas.

La seguridad es un componente independiente: la elección de una farmacia, una comisión o una suscripción nunca debe modificar una alerta clínica. La hipótesis comercial busca alinear continuidad de atención y valor para los socios; todavía no hay evidencia de ingresos ni de mejora clínica medida.

## Qué hace / What it does

Mi Salud reúne medicamentos, análisis con tendencias, expediente, citas, observaciones de actividad y sueño, investigación y contactos de atención. La asistente conecta información registrada para preparar una consulta real en el prototipo: un documento guardable y exportable con resultados, observaciones, medicamentos, preguntas y límites. Se muestran las llamadas a herramientas efectivamente ejecutadas.

- **Medicamentos:** captura de cámara y carga de imágenes, OCR local con Tesseract, confirmación humana de principio activo y concentración, revisión de seguridad con referencias verificables. Ejemplos separados de ibuprofeno y diazepam.
- **Seguridad contextual:** revisa interacciones y antecedentes documentados; el escenario de sueño combina observaciones simuladas de oxígeno y ronquidos con hematocrito elevado para distinguir una preocupación contextual de una contraindicación confirmada. No diagnostica apnea ni autoriza tratamientos.
- **Análisis y expediente:** valores, intervalos de referencia registrados, explicaciones educativas, historial, gráficas y documentos vinculados.
- **Asistente:** conversación escrita y por voz; orquestación de herramientas locales y ruta semántica opcional según disponibilidad del proveedor. La voz ElevenLabs tiene límites de uso; existe recuperación de reproducción. La lógica clínica no depende de texto libre generado por un modelo.
- **Citas y servicios:** agenda, existencias y avisos locales, contactos ficticios, preparación de consulta, posibilidades de reposición y alianzas con farmacias y laboratorios.
- **Deska:** paquete comunitario independiente con ocho acciones MCP para recuperar datos ficticios, revisar un ejemplo de seguridad y generar/guardar/leer un resumen. No sincroniza con la aplicación web.

## Recorrido para el jurado

1. Abrir la aplicación pública. En **Mi perfil**, restablecer la demostración si se desea comenzar de cero.
2. En **Mis medicamentos**, escanear una foto real de un empaque sin datos personales o seleccionar una muestra ficticia. Confirmar la información antes de revisar. El ejemplo de ibuprofeno permite revisar la interacción con warfarina y los antecedentes de úlcera.
3. Seleccionar el ejemplo de diazepam para activar el escenario alternativo de sueño. Revisar los datos y referencias; volver al escenario original antes de demostrar la evolución descendente de hemoglobina.
4. Explorar **Mis análisis** y **Mi actividad y sueño**. En **Habla con Mi Salud**, preguntar por el cansancio y los registros de sueño, o pedir un resumen para la próxima consulta. Revisar las herramientas y abrir/exportar el resumen.
5. Instalar el panel Deska por separado siguiendo las instrucciones de abajo.

## Deska — instalar y probar

Requiere Deska desktop 2.9.0+ (SDK 8). Descargar la rama de competencia, abrir Marketplace → Yours → My panels → Create a panel → Load a folder y elegir **solo `panels/mi-salud`**, no la raíz del repositorio. Permitir el MCP del panel y habilitar Agents use panel MCPs en Settings → Agents → Agent tools.

En Try an action, probar `prepare_consultation_summary` con `{"appointment":"next"}` y después `read_consultation_summary` con `{}`. Un agente supervisado puede descubrir el panel mediante `panels_connected` y llamar `panel_action` con el identificador y los parámetros declarados. La guía incluye las ocho acciones y la evidencia disponible. Pruebas locales: 13 unitarias y las ocho acciones en un puente de navegador simulado; no equivalen a verificación nativa. No se afirma aprobación de Marketplace.

## Run locally

Node 22:
```sh
git clone -b integration/deskathon-demo https://github.com/john-red-red-32/mi-salud-mx.git
cd mi-salud-mx
npm install
npm run dev
```
Open http://127.0.0.1:4173. `npm run check` runs lint, strict typecheck, build and unit/integration tests. `npm run build` produces `dist/`. Playwright suites run in GitHub Actions. Reset fictional browser-local records in Mi perfil.

## Evidence and boundaries

Audited application release `bcbb033d9f5ac757edf9cb64cb5f15763bf4bed8`: 236/236 core tests passed. Hosted 390px/1280px medication safety and genuine photo OCR checks passed; rendering stability passed at 390/1280/1440px. Hosted ElevenLabs speech smoke returned HTTP 200 with audio bytes. The five-question assistant rehearsal passed locally at desktop/mobile, but a hosted reload-persistence assertion failed; several other broader UI suites also failed. See the [evidence register](docs/DESKATHON_SUBMISSION.md) for exact runs and limitations.

Real functionality: browser-local record retrieval and persistence, OCR, clinical rules, calculations, tool traces, document generation, and bounded voice integration. Fictional/simulated: patient data, demonstration packages, Samsung Health ingestion, healthcare partner listings and transactions. Samsung account linking and data synchronisation are not implemented. No production clinical validation, real patient record service, payment processing, or guaranteed external API availability. No commercial influence on safety alerts. Absence of an alert does not prove safety.

[Architecture](docs/ARCHITECTURE.md) · [Shared contracts](docs/FEATURE_CONTRACTS.md) · [Design system](docs/DESIGN_SYSTEM.md) · [Integration PR #10](https://github.com/john-red-red-32/mi-salud-mx/pull/10)

Read AGENTS.md before changing the application. Competition code remains in the integration branch; main is not merged.

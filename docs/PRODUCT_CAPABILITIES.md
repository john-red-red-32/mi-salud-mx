# Mi Salud — guía ampliada de capacidades y evaluación

**Mantén el control de tu salud.** Guadalajara Deskathon 2026. Prototipo construido por un fundador individual que coordinó agentes especializados de ChatGPT. Esta guía describe el producto funcional, la evidencia disponible y la visión comercial, sin atribuir al prototipo capacidades de producción que aún no tiene.

**Acceso:** [Aplicación](https://mi-salud-mx.pages.dev/) · [Video final en español](https://youtu.be/CWhOidfuQ40) · [Rama ejecutable](https://github.com/john-red-red-32/mi-salud-mx/tree/integration/deskathon-demo) · [Registro de pruebas](DESKATHON_SUBMISSION.md) · [Panel Deska](../panels/mi-salud/README.md).

El código funcional auditado corresponde a `bcbb033d9f5ac757edf9cb64cb5f15763bf4bed8`. Las actualizaciones posteriores de documentación no alteran su funcionalidad. Los documentos de handover de cada módulo son históricos: cuando describen un estado anterior de integración, prevalece el código de la rama de competencia y el registro de pruebas de la versión auditada.

## 1. Problema, público y propuesta de valor

La información de salud de una persona suele encontrarse en sistemas que no comparten contexto: recetas de distintos profesionales, registros de farmacias, informes de laboratorio, citas, notas personales y aplicaciones de actividad. Un profesional puede no conocer un tratamiento registrado en otra fuente; un informe de laboratorio por sí solo no explica una noche de mal descanso; un reloj no conoce los antecedentes clínicos. El paciente tiene que reunir y explicar esa información cada vez.

Mi Salud propone un organizador personal para el mercado mexicano. Su objetivo es ayudar a los pacientes a comprender mejor sus propios registros, facilitar conversaciones con profesionales y detectar preocupaciones documentadas que justifican una revisión. La aplicación no pretende diagnosticar ni sustituir el criterio clínico. El objetivo de mejores resultados para el paciente es una hipótesis de valor, no un resultado probado en pacientes reales.

En la visión comercial, el paciente controla una cuenta que puede completar por sí mismo o con ayuda de una farmacia expresamente autorizada. El socio se beneficia de una relación de largo plazo y de reposiciones; el paciente recibe continuidad y mejor información; Mi Salud puede monetizar transacciones voluntarias. El prototipo utiliza a Mariana, una paciente ficticia, y no implementa autenticación de pacientes ni delegación real de acceso.

## 2. Mapa completo de capacidades

La siguiente tabla separa lo que ejecuta el software de sus entradas y servicios simulados. Los nombres enlazan al código de la rama actual, no a prototipos independientes antiguos.

| Módulo | Funcionalidad implementada | Límites y conexiones |
|---|---|---|
| [Plataforma y perfil](../src/features/profile/) | Navegación, resumen inicial, retrato de Mariana, perfil editable, contactos de emergencia y atención, preferencias de idioma y farmacia; datos personales y consentimientos locales. | Almacenamiento de demostración en el navegador; no identidad verificada, cuentas reales, SAT ni comunicación externa. El asistente no necesita dirección ni datos fiscales. |
| [Captura de medicamentos](../features/medication-scanner/) | Cámara, galería/carga de fotos, múltiples imágenes, OCR español/inglés Tesseract local, sugerencias, corrección manual y confirmación de principio activo y concentración. Prospectos/receta opcionales. | Reconocimiento puede fallar; la concentración no equivale a dosis. No se inventan indicaciones. Las fotos quedan en memoria durante la captura; no se envían a un servicio remoto de OCR. |
| [Organizador de medicamentos](../src/features/medications/) | Registro, edición, historial, estados de tratamiento actual, terminado, dejado o pausado, recetas pendientes y revisiones de seguridad. | Tratamientos activos y candidatos hipotéticos separados. No incorpora como tratamiento tomado una mera pregunta al asistente. |
| [Motor de seguridad](../features/medication-safety/core.mjs) | Normalización, interacciones, contraindicaciones, precauciones, duplicación y cobertura insuficiente; referencias originales, aplicabilidad y límites. Hallazgos traducibles, preguntas y entrega contextual al asistente. | Biblioteca deliberadamente limitada, no revisión exhaustiva de todos los fármacos. Ausencia de alerta no prueba seguridad; no recomendaciones de dosis. |
| [Expediente y documentos](../src/features/records/) | Carga local de documentos, revisión del original, sugerencias de especialidad, edición y confirmación de campos, documentos vinculados a resultados, archivo y eliminación. | Extracción de informes de muestra simulada; para documentos desconocidos se utiliza captura manual, no OCR universal de informes médicos. |
| [Análisis clínicos](../src/features/records/lab-view.ts) | Agrupa resultados por medición y unidad, historial, fechas, tendencias, gráficas, clasificación con intervalos registrados, explicaciones educativas y [revisión personalizada](../src/features/records/lab-review.ts). | No inventa intervalos faltantes ni interpreta un cambio numérico como mejora automática. Consulta el documento de origen. |
| [Actividad y sueño](../src/features/wearable/) | Panel visual con períodos, pasos, sueño, frecuencia cardiaca de reposo, ronquidos, observaciones de oxígeno y contexto. Calcula métricas con cobertura y faltantes; diario y conexión simulada. | Samsung Health es una fuente simulada, no sincronización real. Los datos de reloj son contextuales, no evidencia diagnóstica. |
| [Diario](../src/features/diary.ts) y [contactos](../src/features/care-team.ts) | Observaciones fechadas y contactos de atención para consultas contextualizadas. | No diagnostica a partir de un relato ni envía mensajes a profesionales. |
| [Asistente](../src/features/voice/) | Interfaz de conversación escrita y por voz, grabación, recuperación de registros, respuesta contextual, tendencias, revisión de medicamentos propuestos, preguntas para profesionales y generación de resumen. | Ejecución local determinista y ruta semántica opcional; voz ElevenLabs acotada. No todos los turnos usan un modelo remoto. La revisión prospectiva conversacional está limitada a medicamentos soportados. |
| [Preparación de consulta](../src/features/consultation/) | Tarea de punta a punta que reúne datos mediante seis llamadas locales y produce nueve secciones, con trazas, guardado y exportación. | Documento de demostración, no historia clínica certificada. El flujo conversacional separado tiene una comprobación pendiente de persistencia tras recarga en la versión alojada. |
| [Investigación](../src/features/research/) | Temas de interés, publicaciones y ensayos registrados, filtros por etapa, referencias originales, guardados, lectura, cronología y preferencias de avisos. Ruta de actualización de metadatos [Europe PMC](../functions/api/research.js) con caché y alternativa local. | No inferir enfermedad por un tema seguido, ni eficacia por un ensayo registrado. Biblioteca revisada y actualización opcional; no monitorización clínica continua ni entrega push real. No se verificó una consulta externa nueva para este documento. |
| [Agenda y recordatorios](../src/features/appointments/) | Calendario, gestión de citas, exportación ICS, existencias, umbrales, previsión de reposición, avisos locales y preparación de consulta. | Pronósticos solo con información suficiente; consumo de ejemplo no constituye pauta clínica. Sin envío de notificaciones reales ni reservas externas. |
| [Farmacias, laboratorios y clínicas](../src/features/referrals/) | Directorio de ejemplo, farmacia preferida, solicitudes de disponibilidad, consentimiento granular, seguimiento de solicitudes, reposiciones y membresía demostrativa. | Socios ficticios; solicitudes y operaciones simuladas. No reserva confirmada, cobro o entrega reales. |
| [Panel comercial de ejemplo](https://mi-salud-mx.pages.dev/#/partnerDemo) | Ruta independiente con consultas, conversiones, transacciones simuladas, valor bruto e ingresos calculados. Permite demostrar cambios de estado y lógica económica. | El código registra métricas ficticias; no es un portal autenticado de socios ni inventario conectado. Ruta presente en [registro de vistas](../src/features/index.ts) y [código comercial](../src/features/referrals/index.ts). |
| [Deska](../panels/mi-salud/) | Panel comunitario independiente con interfaz y ocho acciones declaradas, evaluación de ejemplo, resumen guardado y lectura posterior. | Paquete SDK 8; usa una instantánea ficticia independiente, no los cambios del navegador web. Prueba de puente simulado, no certificación de ejecución nativa. |

El sistema visual utiliza colores suaves, tipografía consistente y diseño adaptable; español de México como idioma inicial, con inglés y francés. Las pruebas cubren casos representativos, no una auditoría exhaustiva de accesibilidad o traducción. Véase [sistema de diseño](DESIGN_SYSTEM.md).

## 3. Inteligencia transversal: por qué conectar estos módulos importa

### A. Una nueva receta no se revisa en aislamiento

**Recorrido reproducible:** restablecer los datos ficticios en Mi perfil si fuera necesario → Mis medicamentos → muestra de ibuprofeno → confirmar ingrediente y concentración → revisar seguridad → abrir evidencia y pregunta para un profesional.

Mariana tiene warfarina registrada y antecedentes documentados de episodios de úlcera péptica. En el ejemplo oral de ibuprofeno 400 mg, el motor consulta el tratamiento confirmado y el antecedente, no solamente el nombre de la caja. Puede mostrar hallazgos diferentes: interacción documentada por riesgo de sangrado y contraindicación aplicable según la regla y el antecedente confirmado. El ingrediente y concentración deben confirmarse; la formulación y aplicabilidad importan. La receta puede permanecer pendiente de aclaración sin pasar a tratamiento activo. El aviso puede consultarse después y enlazarse a una conversación.

**Conexión:** fotografía → OCR → medicamento confirmado → historial → motor clínico → hallazgo referenciado → pregunta → consulta. Los datos comerciales no alimentan esta evaluación.

**Evidencia:** [OCR alojado](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992163), [seguridad alojada](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992134). Código: [OCR](../features/medication-scanner/ocr.mjs), [motor](../features/medication-safety/core.mjs), [historial](../src/features/safety/history.ts), [presentación](../features/medication-scanner/safety-presentation.mjs).

### B. Medicamento + observaciones de sueño + laboratorio

**Recorrido:** seleccionar el ejemplo alternativo de diazepam en Mis medicamentos y revisar la evidencia contextual. Este ejemplo modifica de manera reversible los datos ficticios para mostrar un escenario diferente.

El escenario contiene diazepam 5 mg propuesto, ronquidos frecuentes, observaciones nocturnas simuladas con 720 de 2400 minutos válidos por debajo de 90% de SpO2 y hematocrito de 55%. La hemoglobina de esa muestra ficticia es 18.3 g/dL. El cociente describe solo el tiempo observado válido, no todo el tiempo de sueño ni una probabilidad de enfermedad. El motor conecta esos datos con la información de prescripción sobre apnea del sueño.

La preocupación es contextual: Mariana no tiene un diagnóstico confirmado de apnea en este escenario. Ni los datos de oxígeno ni el hematocrito permiten establecer por sí solos ese diagnóstico. Se presenta una razón para aclarar la receta con el profesional, no una contraindicación confirmada por la mera presencia de observaciones. El hematocrito también puede merecer revisión independiente; no se atribuye una causa.

**Conexión:** receta propuesta → ficha clínica referenciada → cobertura de datos del reloj + biometría hemática → alerta contextual → conversación/pregunta. La misma evidencia puede aparecer en la revisión de medicamentos y en el asistente.

**Evidencia:** [prueba alojada de escenario alternativo, tres idiomas y restauración](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992134); código [escenario](../src/features/safety/sleep-scenario.ts), [métricas](../src/features/wearable/metrics.ts), [solicitudes clínicas](../src/features/voice/clinical-requests.ts). La ruta de revisión funciona sin atribuir un diagnóstico nuevo al paciente.

### C. Cansancio a pesar de dormir suficiente: de pregunta a documento

Restaurar el escenario original antes de este flujo. La historia original muestra hemoglobina 13.2 → 12.5 → 11.8 → 11.2 g/dL, ferritina 19 → 13 ng/mL y datos simulados de sueño de 7 h 42 min de promedio con ronquidos en cinco de siete noches. No mezclar la muestra alternativa de hematocrito alto con la historia descendente como si fueran una sola analítica.

En Habla con Mi Salud preguntar:

> Últimamente me siento muy cansada, aunque duermo bastante. ¿Puedes revisar mis análisis de sangre y mis registros de sueño para ver si hay algo relevante?

El flujo combina los resultados de laboratorio relevantes y observaciones del reloj, selecciona tarjetas de evidencia y explica límites. Se puede pedir la evolución de hemoglobina y ferritina, consultar una receta propuesta compatible con la biblioteca o solicitar un resumen. La interfaz ofrece evidencia y preguntas, no una causa definitiva de cansancio.

Para demostrar el resultado de punta a punta con mínima dependencia externa, Inicio → Preparar mi consulta ejecuta el flujo determinista. Recupera citas, análisis, medicamentos, observaciones de sueño, seguridad y seguimiento; genera nueve secciones: cita, análisis, observaciones, medicamentos, actividad/sueño, seguridad, seguimiento, preguntas y límites. Expande la actividad de herramientas para ver estado, conteo, IDs y tiempos reales. Abre y exporta el documento.

**Conexión:** síntoma → registros de laboratorio + reloj + contexto → respuesta → acción de preparación → documento y trazas. No equivale a una consulta médica ni a una validación de causalidad.

**Evidencia:** [prueba conversacional](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992169) pasó en navegador local móvil y escritorio. En el sitio alojado contestó cinco preguntas y abrió el resumen, pero falló el conteo del botón Ver resumen después de recargar. No se presenta esa prueba como completamente exitosa. Código [orquestación](../src/features/voice/execution.ts), [preparación](../src/features/consultation/workflow.ts).

### D. Continuidad de tratamiento y farmacia

Mis citas permite gestionar existencias y umbrales de reposición. Farmacias y servicios utiliza el estado de tratamiento y el cálculo de inventario para mostrar las posibles reposiciones y permitir consultas autorizadas al socio simulado. La alerta clínica permanece visible y no se transforma en recomendación comercial. Una transacción simulada puede actualizar las métricas del panel comercial, sin enviar una orden ni cobrar dinero.

**Conexión:** medicamento → existencias y cálculo → aviso → solicitud voluntaria al socio → respuesta simulada → métrica comercial. La previsión usa consumo registrado o claramente sintético, no una dosis deducida por IA. Código: [agenda](../src/features/appointments/service.ts), [reposiciones](../src/features/referrals/refill-policy.ts), [lógica comercial](../src/features/referrals/commercial.ts).

### E. Investigación y atención informada

Un usuario sigue voluntariamente un tema (por ejemplo, enfermedad celíaca), revisa publicaciones y etapas de evidencia, consulta el enlace original y prepara una conversación con un profesional. Seguir un tema no implica un diagnóstico. La biblioteca incluye resultados favorables y desfavorables, y diferencia registros de ensayo de resultados publicados. El adaptador Europe PMC solicita metadatos por tema; si falla, conserva referencias en caché y muestra la limitación. Las preferencias de aviso se conservan localmente, sin notificaciones programadas en un servidor.

**Conexión:** interés del paciente → referencias filtradas → contexto y preguntas → conversación. Código [radar](../src/features/research/), [actualización](../src/features/research/live.ts), [integración](../src/features/research/integration.ts).

## 4. Arquitectura de ejecución y agentes

```mermaid
flowchart LR
    P["Paciente / farmacia autorizada en el futuro"] --> UI["Interfaz de demostración"]
    UI --> OCR["OCR local + confirmación"]
    OCR --> S["Store ficticio compartido"]
    UI --> S
    S --> LAB["Expediente y análisis"]
    S --> MED["Tratamientos e historial"]
    S --> W["Observaciones simuladas del reloj"]
    MED --> C["Motor clínico referenciado"]
    LAB --> C
    W --> C
    S --> A["Orquestador de herramientas"]
    LAB --> A
    W --> A
    C --> A
    A --> Q["Resumen y preguntas"]
    A --> V["Voz acotada / texto"]
    S --> R["Agenda y reposición"]
    R --> F["Socios simulados"]
    F --> B["Métricas comerciales simuladas"]
    D["Panel Deska independiente"] --> T["8 acciones MCP"]
    T --> E["Instantánea ficticia local y resumen"]
```

Las flechas representan dependencias y flujos conceptuales, no una red de servicios externos. No existe una flecha de métricas comerciales hacia el motor clínico. El panel Deska contiene una instantánea propia, no sincronización del Store web.

- Núcleo: [contratos](../src/contracts.ts), [repositorio y datos](../src/demo.ts), [contexto de vistas](../src/features/shared.ts), [registro](../src/features/index.ts). Las vistas comparten snapshots del paciente ficticio y operaciones de persistencia local.
- Cliente TypeScript, módulos ES y CSS; compilación Node 22; OCR Tesseract local empaquetado. Cloudflare Pages aloja la interfaz y las funciones de voz e investigación. No se requiere cargar credenciales en el navegador.
- Orquestación en [execution.ts](../src/features/voice/execution.ts), [runtime.ts](../src/features/voice/runtime.ts), [patient-tools.ts](../src/features/voice/patient-tools.ts) y [clinical-requests.ts](../src/features/voice/clinical-requests.ts). Las herramientas leen registros, calculan o evalúan mediante funciones reales. Las trazas registran resultado, duración y número de registros; la selección local se distingue de una selección asistida por modelo.
- La [ruta semántica](../src/features/voice/semantic-client.ts) valida planes estructurados y nombres/IDs permitidos. [Funciones de voz](../functions/api/voice/) implementan rutas de transcripción, planificación y síntesis con controles de uso y fallback. El servicio ElevenLabs de síntesis respondió HTTP 200 con audio en la prueba alojada; no se afirma que el proveedor semántico esté disponible en todos los turnos ni que todo el razonamiento sea un LLM. La IA no puede inventar resultados de herramientas ni sustituir la biblioteca clínica.
- [Workflow de consulta](../src/features/consultation/workflow.ts) tiene un contrato de resultado estructurado y estados de éxito, vacío o error. El usuario solicita/guarda el documento; una operación fallida no debe presentarse como completa.
- [AGENTS.md](../AGENTS.md), [arquitectura histórica](ARCHITECTURE.md) y [contratos de desarrollo](FEATURE_CONTRACTS.md) explican cómo se coordinó la integración. Sus notas de implementación inicial pueden ser anteriores al producto final.

### Cómo se utilizaron agentes durante el Deskathon

Un solo fundador dirigió el producto, revisó las pruebas y coordinó conversaciones especializadas de ChatGPT. La división fue por responsabilidad y contratos, no por aplicaciones inconexas. Cada agente recibió un encargo específico y produjo código, pruebas o materiales; el integrador resolvió dependencias, regresiones y despliegue. La dirección creativa produjo el video final y la documentación de entrega. Los resultados comprobables están en GitHub; el uso de agentes de desarrollo no se confunde con la ejecución de agentes en el producto.

| Trabajo especializado | Evidencia pública |
|---|---|
| Núcleo, navegación, datos y diseño | [PR de integración #10](https://github.com/john-red-red-32/mi-salud-mx/pull/10), [contratos](../src/contracts.ts) |
| Scanner y confirmación | [PR #51](https://github.com/john-red-red-32/mi-salud-mx/pull/51), [OCR](MEDICATION_OCR.md) |
| Seguridad clínica y contexto | [PR #41](https://github.com/john-red-red-32/mi-salud-mx/pull/41), [PR #44](https://github.com/john-red-red-32/mi-salud-mx/pull/44) |
| Expediente y análisis | [PR #42](https://github.com/john-red-red-32/mi-salud-mx/pull/42), [PR #48](https://github.com/john-red-red-32/mi-salud-mx/pull/48) |
| Wearables | [Módulo](../src/features/wearable/), [handover](WEARABLE_DASHBOARD.md) |
| Asistente y voz | [PR #53](https://github.com/john-red-red-32/mi-salud-mx/pull/53), [PR #56](https://github.com/john-red-red-32/mi-salud-mx/pull/56) |
| Investigación | [Módulo](../src/features/research/), [pruebas](../tests/research.test.mjs) |
| Citas y recordatorios | [PR #50](https://github.com/john-red-red-32/mi-salud-mx/pull/50), [servicio](../src/features/appointments/service.ts) |
| Socios comerciales | [Módulo](../src/features/referrals/), [pruebas](../tests/commercial.test.mjs) |
| Integración, estabilidad y publicación | [PR #52](https://github.com/john-red-red-32/mi-salud-mx/pull/52), [prueba alojada](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992112) |
| Deska | [Paquete y manifiesto](../panels/mi-salud/panel.json), [pruebas](../panels/mi-salud/core.test.mjs) |
| Creative Studio y entrega | [Video](https://youtu.be/CWhOidfuQ40), [PR #57](https://github.com/john-red-red-32/mi-salud-mx/pull/57) |

## 5. Modelo comercial y hoja de ruta

### Qué gana cada participante

**Paciente:** información organizada, avisos de reposición, preguntas preparadas y acceso opcional a servicios. Una preocupación clínica no se oculta para favorecer una venta. El paciente decide qué comparte, con quién y para qué.

**Farmacia:** posibilidad de fidelización, continuidad de reposiciones y reducción de fricción al consultar disponibilidad. En una futura integración, la farmacia autorizada podría ayudar a incorporar registros y gestionar pedidos, inventario, renovación y facturación desde su portal.

**Laboratorio y clínica:** catálogo de servicios con precios, solicitudes y citas voluntarias; posibilidad de pagar estudios en el futuro. Una relación comercial no determina si una prueba está clínicamente indicada.

**Mi Salud:** pequeña comisión sobre transacciones de tarjeta, reposiciones o cobros recurrentes autorizados; acuerdos comerciales transparentes y servicios premium opcionales. La seguridad básica permanece separada de la monetización. No existe todavía un porcentaje contractual ni ingresos demostrados.

Un ejemplo económico sin atribuir ventas reales: pacientes con una reposición voluntaria mensual × valor medio × comisión acordada = ingreso bruto potencial de la plataforma, antes de gastos, devoluciones, impuestos y costos de adquisición. El panel de ejemplo implementa cálculos y transiciones simuladas, no cobros ni métricas de tracción. Véase [prototipo comercial](../src/features/referrals/) y [planteamiento México](../src/features/referrals/MARKET_MEXICO.md).

### De prototipo a producto

| Implementado en el prototipo | Siguiente paso comercial |
|---|---|
| Perfil de Mariana y almacenamiento local | Cuentas reales, autenticación, consentimiento delegado, permisos y protección de datos |
| Directorio ficticio y preferencia | Catálogo real y acuerdos con farmacias, laboratorios y profesionales |
| Previsión y solicitud simulada | Integración de recetas, disponibilidad, pedidos, inventario, renovaciones y entrega |
| Cálculo de métricas y panel de ejemplo | Portal autenticado de socios, pedidos, ingresos, conciliación, inventario operativo |
| Servicio y membresía simulados | Pasarela de pagos, tokenización, cobros recurrentes autorizados, cancelaciones y reembolsos |
| Observaciones Samsung simuladas | Conexión y sincronización real con permisos específicos |
| Motor de referencias limitado | Ampliación, revisión clínica profesional, actualización de fuentes y validación |
| Herramientas y voz del prototipo | Operación con límites, resiliencia, auditoría, control de costos y soporte |

## 6. Deska: panel comunitario y acciones

No es un enlace a la web ni una afirmación de que el código se hizo dentro de Deska. El [paquete](../panels/mi-salud/) incluye un manifiesto SDK 8, interfaz y funciones de lectura/escritura que se pueden exponer al agente con el permiso `agent`. El panel guarda su propio resumen y no sincroniza la aplicación web.

**Instalación:** descargar la rama de competencia → Deska desktop 2.9.0+ → Marketplace → Yours → My panels → Create a panel → Load a folder → elegir exclusivamente `panels/mi-salud`. Permitir MCP y activar Settings → Agents → Agent tools → Agents use panel MCPs. Consultar [instrucciones completas](../panels/mi-salud/README.md).

| Acción | Tipo | Entrada de ejemplo | Resultado |
|---|---|---|---|
| `get_patient_summary` | Lectura | `{}` | Vista compacta de Mariana |
| `get_current_medications` | Lectura | `{}` | Medicamentos confirmados y concentración |
| `get_laboratory_trend` | Lectura | `{"analyte":"hemoglobin"}` | Fechas, valores y cambio |
| `get_sleep_summary` | Lectura | `{}` | Promedio, noches y ronquidos simulados |
| `get_upcoming_appointments` | Lectura | `{}` | Citas ficticias próximas |
| `check_medication_interactions` | Lectura | `{"scenario":"ibuprofen_warfarin"}` | Hallazgos con referencias y límites |
| `prepare_consultation_summary` | Escritura | `{"appointment":"next"}` | Calcula y guarda un resumen local |
| `read_consultation_summary` | Lectura | `{}` | Lee el resumen guardado o indica ausencia |

Ejemplo para el agente: «Prepara un resumen para la próxima consulta de Mariana con sus medicamentos, análisis y sueño. Guárdalo en el panel Mi Salud y léelo después». El agente puede descubrir el panel con `panels_connected` y usar `panel_action` para ejecutar sus acciones declaradas. El usuario aprueba según lo solicite Deska. El código de escritura calcula el documento a partir de registros y no simula una respuesta redactada por un agente.

**Evidencia comprobada:** [13 pruebas unitarias y ocho acciones a través de puente simulado](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48679301019), incluidos guardar/leer/borrar. La validación con herramientas de ejemplo antiguas rechazó SDK 8 al esperar SDK 1. No se verificó independientemente la ejecución nativa supervisada ni aprobación de Marketplace. El juez puede instalar y comprobar las acciones reales utilizando los pasos anteriores.

## 7. Evaluación y pruebas reproducibles

| Criterio publicado | Capacidad demostrable | Evidencia y límite |
|---|---|---|
| 30 — Resultado de punta a punta | Foto → confirmación → revisión; pregunta → herramientas → documento exportable | [OCR](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992163), [seguridad](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992134), [consulta](../src/features/consultation/workflow.ts) |
| 25 — Agentes hacen el trabajo | Herramientas realmente invocadas, trazas, recuperación y generación de documentos; agentes de desarrollo especializados | [Orquestación](../src/features/voice/execution.ts), [rehearsal local y fallo de persistencia alojada](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992169). No afirmar autonomía total. |
| 20 — Consumidor | Diseño adaptable, idioma local, explicaciones educativas, controles y navegación | [Estabilidad](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992112), [educación](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992130) |
| 15 — Originalidad | Seguridad contextual y continuidad de atención a través de fuentes normalmente separadas | Escenarios A–E; no prueba de eficacia clínica |
| 10 — Video y descripción | Video final y documentación en español | [Video](https://youtu.be/CWhOidfuQ40), [entrega](DESKATHON_SUBMISSION.md) |
| +7 — Panel comunitario | Paquete, manifiesto, interfaz e instalación | [Deska](../panels/mi-salud/) |
| +3 — Acciones de agentes | Ocho acciones, lectura/escritura y persistencia local | [Pruebas del panel](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48679301019); ejecución nativa por verificar |

No se asignan puntos propios. El registro de evidencia conserva fallos además de éxitos. En la versión auditada: 236/236 pruebas principales, OCR real y seguridad alojada a 390 y 1280 px, estabilidad visual a 390/1280/1440 px, respuesta real de síntesis HTTP 200 con 18,851 bytes, y 13/13 pruebas de Deska con puente simulado. Las suites más amplias de perfil, integración, wearable y preview tuvieron fallos de selectores; la prueba alojada del resumen conversacional falló al recargar. No se ocultan estos límites. Consulte [resultados detallados y enlaces a ejecuciones](DESKATHON_SUBMISSION.md#evidencia-de-la-versión-auditada).

Para ejecutar localmente:

```sh
git clone -b integration/deskathon-demo https://github.com/john-red-red-32/mi-salud-mx.git
cd mi-salud-mx
npm install
npm run check
npm run dev
# En otra terminal:
node --test panels/mi-salud/core.test.mjs
```

Las pruebas de navegador usan Playwright según los [workflows](../.github/workflows/). Abrir http://127.0.0.1:4173 para probar. No introducir información médica real. Los servicios externos pueden no estar disponibles en ejecución local.

---

**Mi Salud. Mantén el control de tu salud.**

La ambición del producto no es sustituir al profesional, sino transformar registros separados en información útil, trazable y accionable para el paciente.

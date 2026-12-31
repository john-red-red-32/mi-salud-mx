# Mi Salud — entrega final Deskathon 2026

## Enlaces para el jurado

- Video final: https://youtu.be/CWhOidfuQ40
- Aplicación: https://mi-salud-mx.pages.dev/
- Repositorio público: https://github.com/john-red-red-32/mi-salud-mx
- Rama de competencia (código ejecutable): https://github.com/john-red-red-32/mi-salud-mx/tree/integration/deskathon-demo
- Integración: https://github.com/john-red-red-32/mi-salud-mx/pull/10
- Panel Deska: [instalación y acciones](../panels/mi-salud/README.md)

**Entrega oficial:** https://deskathon.deska.dev/en-vivo → https://deskathon.deska.dev/mi-equipo. Cierre: sábado 12 de diciembre de 2026, 12:00 p.m., Guadalajara (UTC−6). Requisitos públicos verificados: repositorio público GitHub/GitLab, video de hasta 120 segundos visible sin cuenta, descripción del problema/uso/agentes; enlace de prueba opcional; panel opcional con explicación e instalación. Para los puntos Deska se muestra en el video y se explica en el README. No se requiere presentación en vivo. No se inspeccionó el formulario autenticado; confirmar sus campos y guardar antes del cierre. El video fue entregado por el fundador; su duración exacta y reproducción anónima no pudieron verificarse de forma independiente desde este entorno.

## Descripción en español

Mi Salud es un organizador personal de salud diseñado para México. Reúne medicamentos, análisis, expediente, citas y observaciones de actividad y sueño, para transformar información dispersa en acciones útiles. Una persona puede fotografiar un empaque, confirmar su principio activo y concentración, consultar alertas con referencias clínicas verificables y preparar preguntas para su médico o farmacéutico.

El asistente consulta registros y utiliza herramientas reales para relacionar resultados de laboratorio, tratamientos, antecedentes y observaciones del reloj. El resultado no es solamente una conversación: genera y guarda un resumen para la próxima consulta que se puede abrir y exportar. El flujo contextual distingue una interacción documentada, una contraindicación aplicable y una preocupación que requiere aclaración. Los datos del reloj no establecen un diagnóstico.

Desarrollamos el prototipo con agentes de IA especializados, ramas de GitHub, contratos compartidos y pruebas de integración. En ejecución, las herramientas y reglas clínicas son reales y trazables; el sistema combina orquestación determinista con una ruta semántica opcional y voz ElevenLabs sujeta a disponibilidad y límites. La interfaz está diseñada para el público mexicano, con español como idioma principal y opciones de inglés y francés.

El modelo comercial contempla reposiciones recurrentes y fidelización de pacientes para farmacias, alianzas con laboratorios y clínicas, y servicios premium opcionales. Es una visión comercial, no ingresos ni convenios confirmados. Las relaciones comerciales nunca influyen en las alertas clínicas.

El panel comunitario de Deska incluye ocho acciones MCP para consultar registros ficticios, revisar un ejemplo de seguridad y preparar, guardar y recuperar un resumen. El paquete, instrucciones y pruebas están en el repositorio; la prueba nativa completa queda por documentar. Los datos de Mariana, la ingesta de Samsung Health y los servicios comerciales son simulados. El OCR, la lógica clínica, las herramientas y la generación de documentos funcionan. Mi Salud complementa, no sustituye, la atención médica.

**Mi Salud. Mantén el control de tu salud.**

## Criterios y evidencia (no son puntos autoasignados)

| Criterio | Evidencia | Alcance |
|---|---|---|
| Resultado de punta a punta (30) | Preparación de consulta con recuperación, cálculo, documento y guardado/exportación; captura y OCR de fotografía con confirmación y revisión de seguridad. | Pruebas reales; registros ficticios. En el flujo conversacional alojado se observó una falla de persistencia tras recarga; el flujo local pasó. |
| Agentes hacen el trabajo (25) | Llamadas instrumentadas a herramientas, registros, resultados y tiempos; revisión prospectiva y síntesis; desarrollo coordinado mediante agentes y ramas. | Orquestación determinista verificable, ruta semántica opcional; no afirmar autonomía total ni que todas las respuestas pasan por un LLM. |
| Consumidor (20) | Interfaz adaptable, español de México, inglés y francés, tarjetas, gráficas, ventanas con cierre visible, lenguaje educativo. | Pruebas móviles/escritorio; no estudio humano formal ni auditoría exhaustiva de traducciones. |
| Originalidad (15) | Seguridad contextual cruzando medicamentos, antecedentes, laboratorio y observaciones simuladas de sueño. Consulta preparada y ecosistema de atención local. | No diagnóstico ni decisiones de prescripción. |
| Video y descripción (10) | Video final en español y descripción de este documento. | Verificar duración y acceso sin cuenta. |
| Panel Deska (+7) | Paquete independiente SDK 8, instrucciones y pruebas del puente simulado. | Instalación nativa completa no verificada por HQ. |
| Acciones Deska (+3) | Ocho acciones declaradas, incluyendo guardar/leer resumen; pruebas de las ocho acciones en navegador simulado. | No sustituye evidencia de ejecución supervisada nativa. |

## Evidencia de la versión auditada

Aplicación auditada: commit `bcbb033d9f5ac757edf9cb64cb5f15763bf4bed8`. Cloudflare Pages confirmó despliegue exitoso de esa versión en `https://919a03e8.mi-salud-mx.pages.dev` y dominio canónico. La documentación puede avanzar el SHA sin cambiar el código funcional. Los resultados abajo corresponden al commit auditado, no a un supuesto nuevo ensayo.

| Prueba | Resultado comprobado |
|---|---|
| [Core checks](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992113) | 236 tests, 236 passed, 0 failed; lint/typecheck/build. |
| [Safety hosted](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992134) | PASÓ en 390 y 1280 px en el dominio canónico: ibuprofeno, interacción/contraindicación, guardado pendiente, recarga, escenario alternativo, cambio de idioma y restauración. |
| [OCR real](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992163) | PASÓ local y alojado, 390/1280 px, OCR de foto real, confirmación, fallback de captura; webcam de prueba simulada. No prueba de todos los teléfonos físicos. |
| [Estabilidad visual](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992112) | PASÓ alojado 390/1280/1440 px, actualizaciones de actividad, conversación, estilos y recursos ralentizados; controles de cierre y scroll. |
| [Educación de laboratorio](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992130) y [cierres](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992090) | Suites exitosas. |
| [Asistente: cinco preguntas](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992169) | PASÓ local en 390/1440 px. En el dominio canónico respondió las cinco preguntas y abrió/exportó el resumen; FALLÓ comprobación del botón Ver resumen tras recargar (línea 33). No afirmar suite completamente verde. |
| [Voz y presupuesto](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992103) | Pruebas de voz simulada en móvil/escritorio PASARON; prueba real del endpoint ElevenLabs alojado HTTP 200, 18,851 bytes audio/mpeg. No garantiza micrófono/voz en cada dispositivo ni créditos futuros. |
| [Recuperación de audio](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992084) | PASÓ suite de recuperación de audio y enlaces de despliegue. |
| [Perfil](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992184), [wearable](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992082), [integración](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992106), [preview](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48948992101) | Fallos de selectores de botones/ambigüedad; los chequeos locales principales de wearable pasaron. No se determinó si todos son pruebas desactualizadas o defectos reales. |
| [Deska panel](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48679301019) | 13/13 unitarias, ocho acciones y guardar/leer/borrar mediante puente simulado. El [validador antiguo](https://github.com/john-red-red-32/mi-salud-mx/actions/runs/48679477391) rechazó SDK 8 porque espera SDK 1. |

## Recorrido reproducible

1. Abrir Inicio → Preparar mi consulta para el flujo determinista de documento completo. Consultar actividad real de herramientas, abrir y exportar. No introducir datos personales.
2. En Mis medicamentos, seleccionar muestra ficticia de ibuprofeno o cargar foto, confirmar principio activo/concentración, revisar seguridad. Revisar las fuentes originales y la diferencia entre interacción y contraindicación. Una receta pendiente no es tratamiento activo.
3. Seleccionar diazepam para el escenario alternativo: hematocrito ficticio 55%, datos simulados de oxígeno (720 de 2400 minutos válidos por debajo de 90%), ronquidos registrados. La ficha de diazepam y la evidencia contextual justifican aclaración clínica, no diagnóstico de apnea. Restaurar escenario original antes de demostrar la historia descendente de hemoglobina.
4. Mis análisis → consultar historia y explicaciones; Mi actividad y sueño → consultar observaciones simuladas. Habla con Mi Salud → pedir una revisión contextual o resumen. Mostrar herramientas y documento, no solo el chat. No asumir que el resumen conversacional persiste después de una recarga hasta corregir/verificar la prueba alojada.
5. Panel Deska: descargar rama, cargar solo la carpeta `panels/mi-salud`, permitir MCP, ejecutar una lectura y la acción de guardar resumen, leerlo de nuevo. La [guía del panel](../panels/mi-salud/README.md) indica parámetros y diferencias entre carpeta cargada e instalación. La documentación oficial https://deska.dev/docs/panel-mcp confirma SDK 8, Deska 2.9.0 y permisos. No se afirma aprobación de Marketplace ni sincronización web-panel.

## Arquitectura, costos y límites

TypeScript/ES modules, Tesseract WASM local, Cloudflare Pages y servicios compartidos, almacenamiento local de demostración. Las reglas clínicas guardan referencias, aplicabilidad y límites, independientemente del flujo comercial. La asistente usa planificación local y puede usar planificación semántica opcional; la voz usa endpoints acotados de ElevenLabs. No se afirma costo cero global: proveedor, hosting y desarrollo tienen límites/costos potenciales. Las pruebas registran latencia y estado de herramientas; no hay SLA, estudio de ahorro de tiempo humano, certificación clínica, auditoría integral de privacidad, cuentas reales de pacientes ni sincronización Samsung. Las observaciones del reloj son simuladas. Las alianzas y transacciones comerciales son prospectivas. La ausencia de alertas no demuestra seguridad.

Se conserva como referencia histórica la [medición del prototipo anterior](https://github.com/john-red-red-32/mi-salud-mx/blob/bcbb033d9f5ac757edf9cb64cb5f15763bf4bed8/docs/DESKATHON_SUBMISSION.md#benchmark): seis herramientas y nueve secciones; cinco pruebas de interfaz móvil alojada, mediana 53.5 ms. Esa medición no corresponde a un nuevo benchmark de esta versión ni mide ahorro de tiempo humano. Las pruebas completas de cuatro estados por cada ruta siguen sin auditarse.

## Checklist final

- Repositorio público confirmado; enviar el enlace a la rama de competencia, o la raíz con la rama explícita si el formulario exige raíz.
- Aplicación canónica desplegada; pruebas alojadas sin cuenta de las rutas indicadas.
- Verificar video sin sesión, duración ≤120 segundos.
- Confirmar evidencia nativa Deska (instalación, acción de lectura y escritura) si existe; no reclamar más que lo demostrado.
- Completar los campos del portal autenticado, guardar y confirmar la entrega antes del cierre.
- No modificar main ni añadir nuevas funcionalidades. Todos los datos son ficticios.

# PLAN: Asistente y destacados del mes

**SPEC de referencia:** `docs/features/013-assistant/SPEC.md`
**Versión de la spec revisada:** aprobada el 2026-12-31
**Estado:** Aprobado <!-- Borrador | En revisión | Aprobado -->

<!-- PARA LA PERSONA
Copia esta plantilla como PLAN.md junto a la SPEC.md aprobada.
Este documento define la solución técnica. Una vez revisado, el agente puede
derivar TASKS.md con tareas, dependencias y comprobaciones.
-->

<!-- PARA EL AGENTE
- Lee la SPEC.md aprobada, las instrucciones del proyecto y WEB_GUIDELINES.md.
  Si falta un documento necesario o la spec no está aprobada, indícalo antes de avanzar.
- Inspecciona el repositorio. Referencia rutas verificadas y distingue las nuevas propuestas.
- Propón una solución proporcional al alcance y coherente con el proyecto.
  Reutiliza lo existente y justifica nuevas dependencias o cambios de arquitectura.
- Distingue hechos, decisiones confirmadas y propuestas. Consulta las decisiones
  no resueltas; haz pocas preguntas por vez y actualiza el plan con las respuestas.
- Referencia los requisitos y criterios por su ID, sin copiar toda la spec.
- Si una decisión cambia el comportamiento o alcance, vuelve a la spec y solicita
  confirmación. No resuelvas una duda de producto mediante una suposición técnica.
- Conserva estos comentarios. No implementes durante la planificación.
- Solicita aprobación antes de marcar el plan como Aprobado. La autorización
  para implementar debe ser explícita; no se deduce del estado de los documentos.
-->

## Contexto técnico verificado

<!-- Qué existe hoy y cómo participa en la funcionalidad. -->

| Componente o archivo existente | Ruta verificada | Responsabilidad y uso previsto |
| --- | --- | --- |
| Totales, comparación y variación | `src/features/dashboard/rules.ts` | Se reutilizan: mismas cifras que «Inicio» |
| Estado de presupuestos | `src/features/budgets/rules.ts` (`budgetView`) | Se reutiliza: mismas cifras que «Presupuestos» |
| Lectura con recarga | `src/features/account/useResource.ts` | Movimientos, presupuestos y categorías |
| Movimiento abierto | ruta `/movimientos/:itemId?` | El mayor gasto enlaza ahí |
| Página «IA» y cuota | `src/features/ai/AiPage.tsx` | Gana los destacados y el acceso al chat |
| Datos de la persona | `src/app/SignedInLayout.tsx` | Se reinicia al cambiar de cuenta; ahí vive la conversación |
| Menú | `src/app/Sidebar.tsx` (`NavLink … end`) | Con `end`, «IA» no quedaría marcada en el chat |

**Convenciones y patrón de referencia:** reglas puras con pruebas como en 007 y 010, textos en
`src/shared/i18n/es.ts`, CSS Modules y pruebas con `test-api.ts`.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

**Destacados.** Una función pura recibe los movimientos del mes y del anterior, los presupuestos,
las categorías, la moneda y el día, y devuelve como mucho 5 hallazgos en el orden fijo, con las mismas
reglas que la app (`HighlightsCalculator`, sin la proyección de la 019). La página solo los escribe.
Con montos en otra moneda no se suman: no hay totales ni variaciones.

**Asistente.** Una página en `/ia/asistente`. La conversación vive en un contexto por encima de las
rutas, así que sigue al ir a otra sección (P-02) y la respuesta llega aunque no se esté mirando; se
pierde al recargar y al salir de la cuenta. Guarda una sola conversación, la de la familia activa: al
cambiar de familia empieza vacía. Con cada pregunta se envían las parejas pregunta-respuesta más
recientes que quepan en 10 mensajes y 4.000 caracteres.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

No hay módulos: cambian carpetas de `src`.

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `features/ai/highlights.ts` | crear | Cálculo de los hallazgos | RF-02, RF-03 |
| `features/ai/Highlights.tsx` | crear | Lectura y presentación de los hallazgos | RF-01, RF-03, RF-04 |
| `features/assistant/Conversation.tsx` | crear | Conversación en memoria, envío y errores | RF-06, RF-08, RF-10 |
| `features/assistant/AssistantPage.tsx`, `history.ts` | crear | Chat, ejemplos, cifras, cuota y aviso; contexto a enviar | RF-05 a RF-12 |
| `AiPage.tsx`, `ai.module.css` | modificar | Destacados y acceso, al lado en pantalla ancha (P-04) | RF-01, RF-05 |
| `App.tsx`, `SignedInLayout.tsx`, `Sidebar.tsx` | modificar | Ruta, contexto de la conversación y «IA» marcada | RF-05 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** `GET …/items` de los dos meses, `GET …/budgets?period=`,
  `GET …/categories?includeDeprecated=true`, `GET …/ai-usage` y
  `POST …/assistant/questions` (`question`, `today` como `AAAA-MM-DD` local, `history` de
  `{role: USER|ASSISTANT, content}`), que responde `answer`, `facts` (`label`, `amount`, `limit`,
  `percentage`, …) y `usage`. Sin cambios de backend.
- **Identificadores, relaciones y restricciones:** la conversación es de una persona y una familia.
- **Origen de los datos mostrados y transformaciones:** destacados, calculados en el navegador; cifras
  del chat, tal como llegan.
- **Persistencia, consultas y actualizaciones:** nada se guarda en el navegador.
- **Convivencia entre datos locales y remotos:** no aplica.
- **Compatibilidad y migraciones de datos existentes:** no aplica.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** el chat tiene su dirección y un enlace a «IA».
- **Conservación y restauración del estado:** la conversación y lo escrito, mientras la página esté
  cargada; «Nueva conversación» los borra (P-03).
- **Ejecución, concurrencia y cancelación de operaciones:** una pregunta a la vez. Una respuesta de
  una conversación ya descartada (nueva, otra familia u otra cuenta) se ignora.
- **Errores, reintentos y prevención de duplicados:** al fallar, la pregunta vuelve al campo y no
  entra en el contexto; «Reintentar» si es de red o del servicio. Sin cuota (`429`) se vuelve a leer
  la cuota. Preguntar no cambia datos, así que repetir no duplica nada.
- **Otras consideraciones web aplicables y su solución:** conversación como lista con quién habla
  escrito, respuesta nueva en una región anunciada, Enter envía y Mayús+Enter salta línea, y la vista
  sigue al último mensaje.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- Sin librerías nuevas, cambios de backend ni de cabeceras.
- El asistente en producción usa el proveedor ya configurado en el backend para la app.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01 a CA-04 | Pruebas unitarias de las reglas, con los casos de la app, y de componentes | jsdom | `npm test` |
| CA-05 a CA-10 | Componentes con API simulada | jsdom | `npm test` |
| CA-01, CA-03, CA-06, CA-07, CA-10 | Recorrido contra backend local con el asistente `fake` | Memoria | Cuentas de prueba |

**Comprobaciones de regresión:** «IA», «Inicio», «Presupuestos» y el menú.

**Comandos verificados para compilar y ejecutar tests:** `npm run lint`, `npm run build`, `npm test`,
`npx playwright test --project=chrome --project=webkit`.

**Pruebas en navegador:** Chrome y WebKit, 1280 y 360 px, claro y oscuro, con accesibilidad.

**Limitaciones del entorno:** la calidad de las respuestas reales solo se ve en el sitio publicado; el
lector de pantalla no se prueba aquí.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

Dos entregas (P-01), cada una con su PR y verificada en el sitio antes de la siguiente.

1. Destacados: reglas, presentación en «IA» y navegador.
2. Asistente: conversación, página, ruta y navegador.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** que las cifras difieran de la app (se reutilizan las reglas y se
  portan sus casos de prueba); «IA» más larga y con más peticiones (los destacados cargan aparte y no
  bloquean el registro); con otra zona horaria, el backend puede situar un movimiento cercano a
  medianoche en otro día, como en la app.
- **Decisiones pendientes:** ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

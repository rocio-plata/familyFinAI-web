# PLAN: Bandeja de propuestas

**SPEC de referencia:** `docs/features/014-proposals/SPEC.md`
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
| Destacados | `src/features/ai/highlights.ts`, `MonthHighlights.tsx` | Ganan la proyección |
| Página «IA» | `src/features/ai/AiPage.tsx` | La bandeja va en la columna lateral, bajo los destacados |
| Formulario de movimiento | `src/features/movements/MovementFormDialog.tsx` | Admite empezar con datos propuestos |
| Formulario de transferencia | `src/features/movements/TransferFormDialog.tsx` | Admite empezar como copia de otra |
| Presupuestos | `src/features/budgets/rules.ts` | Mes editable y reglas |
| Lectura con recarga | `src/features/account/useResource.ts` | Movimientos, presupuestos y categorías |
| Datos a borrar al salir | `src/app/App.tsx` (`forgetLastMethods`) | Borra también los descartes |

**Convenciones y patrón de referencia:** reglas puras portadas de la app con sus casos de prueba
(`ProposalsCalculator`, `ConceptKey`), textos en `es.ts`, CSS Modules y `test-api.ts`.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

**Cálculo.** Una función pura recibe el día, los movimientos del mes y de los 3 anteriores, los
presupuestos del mes y del siguiente, las categorías, la moneda y los descartes, y devuelve las
propuestas ordenadas, cada una con una clave estable. La proyección se añade a `highlights.ts`.

**Datos.** La bandeja pide lo que necesita con `useResource` y vuelve a calcular tras cada cambio. Si
falta un mes no se calcula lo que depende de él. Los destacados siguen cargando por su cuenta.

**Descartes.** En `localStorage`, por persona y familia: huella SHA-256 de la clave (`crypto.subtle`)
y día. Caducan a los 183 días y se borran al cerrar sesión.

**Aplicar.** Gasto y transferencia abren los formularios existentes con los datos puestos y la fecha
de hoy; lo archivado queda vacío, también el medio de pago. La transferencia se lee entera y se guarda
como una nueva. Presupuestos y ordenar categorías son diálogos propios que envían una petición tras
otra, con el resultado por fila y «Reintentar» solo lo que falta.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

No hay módulos: cambian carpetas de `src`.

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `features/proposals/rules.ts` | crear | Cálculo, orden y claves | RF-02, RF-06, RF-08, RF-09, RF-11 |
| `features/proposals/dismissed.ts` | crear | Guardar, caducar y borrar descartes | RF-04 |
| `features/proposals/Proposals.tsx`, CSS | crear | Carga, tarjetas y apertura de revisiones | RF-01 a RF-05 |
| `features/proposals/BudgetPlanDialog.tsx` | crear | Límites, casillas y creación | RF-10 |
| `features/proposals/RecategorizeDialog.tsx` | crear | Lista y cambio de categoría | RF-12 |
| `MovementFormDialog`, `TransferFormDialog` | modificar | Datos propuestos de partida | RF-07, RF-08 |
| `features/ai/highlights.ts`, `MonthHighlights.tsx` | modificar | Proyección | RF-13 |
| `features/ai/AiPage.tsx`, `app/App.tsx`, `es.ts` | modificar | Integración, borrado y textos | RF-01, RF-04 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** propuesta (clave y uno de cuatro tipos). Se usan
  `GET …/items` por mes, `GET`/`POST …/budgets`, `PATCH …/items/:id/category`,
  `GET …/transfers/:id` y las altas existentes. Sin cambios de backend.
- **Identificadores, relaciones y restricciones:** la clave de una propuesta incluye el mes o el
  concepto, para que un descarte no oculte la siguiente.
- **Origen de los datos mostrados y transformaciones:** calculados en el navegador.
- **Persistencia, consultas y actualizaciones:** solo los descartes, sin montos ni conceptos.
- **Convivencia entre datos locales y remotos:** se recalcula con lo que devuelve el backend; un
  presupuesto duplicado o un movimiento borrado se informa en su fila.
- **Compatibilidad y migraciones de datos existentes:** no aplica.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** las revisiones son diálogos sobre «IA», sin
  dirección propia.
- **Conservación y restauración del estado:** solo los descartes sobreviven a una recarga.
- **Ejecución, concurrencia y cancelación de operaciones:** una operación a la vez; al cambiar de
  familia la bandeja empieza de nuevo.
- **Errores, reintentos y prevención de duplicados:** lo creado sale de la lista de pendientes, así que
  «Reintentar» no lo repite. La transferencia conserva su identificador entre reintentos, como hoy.
- **Otras consideraciones web aplicables y su solución:** cada tarjeta es un elemento de lista con su
  frase y acciones con nombre propio; resultados anunciados; 360 px sin desplazamiento lateral.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- Sin librerías nuevas, cambios de backend ni de cabeceras.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-02, CA-04, CA-06, CA-08 | Unitarias de las reglas, con los casos de la app | Fecha fija | `npm test` |
| CA-01 a CA-07 | Componentes con API simulada | jsdom | `npm test` |
| CA-02 a CA-07 | Recorrido contra el backend local | Memoria, cuentas de prueba | Resultado anotado |

**Comprobaciones de regresión:** «IA», alta y edición de movimientos y transferencias, «Presupuestos».

**Comandos verificados para compilar y ejecutar tests:** `npm run lint`, `npm run build`, `npm test`,
`npx playwright test --project=chrome --project=webkit`.

**Pruebas en navegador:** Chrome y WebKit, 1280 y 360 px, claro y oscuro, con accesibilidad.

**Limitaciones del entorno:** las propuestas necesitan tres meses de historia; en el sitio publicado
solo se verán las que sus datos permitan. El lector de pantalla no se prueba aquí.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

Tres entregas (P-01), cada una con su PR y verificada en el sitio antes de la siguiente.

1. Gastos y transferencias que faltan: reglas, descartes, bandeja y formularios.
2. Presupuestos del mes.
3. Ordenar categorías y proyección.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** que proponga distinto que la app (se portan reglas y casos); «IA»
  hace hasta 4 lecturas de movimientos, y destacados y bandeja piden por separado el mes en curso y
  el anterior (se acepta por simplicidad); tocar los formularios puede romper el alta (sus pruebas
  actuales deben seguir en verde).
- **Decisiones pendientes:** ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

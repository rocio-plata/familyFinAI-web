# PLAN: Presupuestos

**SPEC de referencia:** `docs/features/010-budgets/SPEC.md`
**Versión de la spec revisada:** aprobada el 2026-12-30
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
| Página provisional | `src/features/budgets/BudgetsPage.tsx` | Se reemplaza; la ruta y el menú ya existen |
| Meses y movimientos | `src/features/movements/rules.ts`, `money.ts` | Mes, rango, totales y campo de monto |
| Mes en la dirección y flechas | `src/features/dashboard/Dashboard.tsx` | Mismo patrón, permitiendo meses futuros |
| Categorías | `src/features/categories/rules.ts` | Orden, color e icono |
| Datos del backend | `src/features/account/useResource.ts` | Pide y repite al volver o reconectar |
| Diálogos | `src/shared/ui/FormDialog.tsx` | Crear, cambiar, quitar y descarte |

**Convenciones y patrón de referencia:** «Inicio» (007) y los diálogos de categorías; API simulada en
los tests y textos en `es.ts`.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

- **Sin cambios en el backend:** `GET /families/:id/budgets?period=AAAA-MM`, `POST`, `PATCH`,
  `DELETE` y `POST …/budgets/copy-previous`.
- **Lo gastado:** se suma en la web desde `GET …/items` del mes, con las mismas reglas que
  «Movimientos»; no se usa el acumulado del backend.
- **Reglas puras, portadas de `BudgetCalculator` y `BudgetMonths`:** filas en el orden de las
  categorías, estado (cerca si gastado × 100 ≥ límite × 80; excedido si gastado > límite), bloque sin
  presupuesto, resumen y meses permitidos.
- **Dirección:** `/presupuestos?mes=AAAA-MM`; falta, mal escrito o a más de 12 meses: el actual.
- **Cambios:** tras guardar, quitar o copiar se vuelven a pedir los presupuestos del mes.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

No aplica la tabla de módulos: el proyecto no está modularizado.

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `features/budgets/rules.ts` | Crear | Filas, estados, resumen y meses | RF-01, RF-06 a RF-08, RF-10 a RF-12 |
| `features/budgets/BudgetsPage.tsx` | Reemplazar | Mes, resumen, lista y «Sin presupuesto» | RF-01, RF-07, RF-08, RF-12 |
| `features/budgets/` (diálogos) | Crear | Alta, cambio y quitar; copia | RF-02 a RF-05, RF-09 |
| `shared/i18n/es.ts` | Modificar | Textos | Todos |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** `{id, categoryId, period, limitAmount{amount,currency}}`;
  la copia devuelve `{period, budgets, omittedArchivedCount}`.
- **Identificadores, relaciones y restricciones:** uno por categoría y mes; lo impone el backend.
- **Origen de los datos mostrados y transformaciones:** presupuestos, movimientos del mes, categorías
  (con archivadas) y la moneda de la familia.
- **Persistencia, consultas y actualizaciones:** nada en el navegador.
- **Convivencia entre datos locales y remotos:** no aplica.
- **Compatibilidad y migraciones de datos existentes:** ninguna.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** el mes en la dirección; lo demás, en la página.
  Cambiar de mes o de familia empieza sin los datos anteriores.
- **Conservación y restauración del estado:** recargar conserva el mes. Con cambios sin guardar en el
  diálogo, el navegador avisa antes de salir o recargar (solo en este formulario).
- **Ejecución, concurrencia y cancelación de operaciones:** un cambio a la vez; `useResource`
  descarta respuestas antiguas.
- **Errores, reintentos y prevención de duplicados:** `DUPLICATE_BUDGET`, `BUDGET_NOT_FOUND`,
  `BUDGET_PERIOD_NOT_EMPTY` y `NO_BUDGETS_TO_COPY`: se dice y se vuelve a pedir.
  `SHARED.CURRENCY_MISMATCH` al copiar: mensaje de otra moneda. Categoría archivada o borrada: se
  dice y se actualizan las categorías. El mes se vuelve a comprobar al guardar, quitar y copiar.
  Montos de otra moneda no se suman: se muestra el error.
- **Otras consideraciones web aplicables y su solución:** barra de progreso con texto equivalente,
  estado escrito, foco al cerrar diálogos y 360 px.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- Ninguna nueva.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01 | Reglas y componentes | API simulada o backend local | Resultado en TASKS.md |
| CA-02 | Componentes y backend local | API simulada o backend local | Resultado en TASKS.md |
| CA-03 | Componentes | API simulada o backend local | Resultado en TASKS.md |
| CA-04 | Componentes y backend local | API simulada o backend local | Resultado en TASKS.md |
| CA-05 | Componentes | API simulada o backend local | Resultado en TASKS.md |
| CA-06 | Reglas | API simulada o backend local | Resultado en TASKS.md |
| CA-07 | Reglas y componentes | API simulada o backend local | Resultado en TASKS.md |
| CA-08 | Reglas y componentes | API simulada o backend local | Resultado en TASKS.md |
| CA-09 | Backend local con dos cuentas | API simulada o backend local | Resultado en TASKS.md |
| CA-10 | Componentes y backend local | API simulada o backend local | Resultado en TASKS.md |
| CA-11 | Reglas y componentes | API simulada o backend local | Resultado en TASKS.md |
| CA-12 | Reglas y componentes | API simulada o backend local | Resultado en TASKS.md |

**Comprobaciones de regresión:** «Movimientos», «Inicio» y el aviso de moneda de «Mi familia».

**Comandos verificados para compilar y ejecutar tests:** `npm run lint`, `npm run build`, `npm test`,
`npx playwright test --project=chrome --project=webkit`.

**Pruebas en navegador:** 360 y 1280 px, claro y oscuro, accesibilidad; contra un backend local en
memoria.

**Limitaciones del entorno:** lector de pantalla, sitio publicado y app quedan para la usuaria.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. Reglas y página de consulta: mes, resumen, filas, estados y «Sin presupuesto».
2. Crear, cambiar y quitar.
3. Copiar el mes anterior.
4. Pruebas de navegador, documentación y un PR.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** los límites de meses solo los aplica la web (como la app): se
  prueban en las reglas y antes de cada cambio.
- **Decisiones pendientes:** Ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

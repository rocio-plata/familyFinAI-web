# PLAN: Movimientos

**SPEC de referencia:** `SPEC.md`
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
| Datos del backend | `src/features/account/useResource.ts` | Pide, repite al volver y aplica cambios propios |
| Familias | `src/features/account/FamiliesContext.tsx` | Falta leer `defaultCurrency`, que el backend ya envía |
| Formularios | `src/shared/ui/FormDialog.tsx`, `TextField.tsx` | Alta, edición y confirmaciones |
| Lista y detalle | `src/features/categories/CategoriesPage.tsx` | Patrón de detalle junto a la lista |
| Iconos y colores | `src/features/categories/{CategoryIcon.tsx,colors.ts,rules.ts}` | Cada movimiento usa los de su categoría |
| Página vacía | `src/features/movements/MovementsPage.tsx` | Se reemplaza |
| Errores | `src/shared/errors.ts` | Códigos y texto sin conexión |
| Consulta de un movimiento | Backend: `GetFinancialItemQuery` | Existe; le falta la ruta HTTP |

**Convenciones y patrón de referencia:** `categories` y `payment-methods`: reglas puras con sus
pruebas, componentes probados con API simulada, textos en `es.ts`.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

- **Backend:** añadir `GET /families/:familyId/items/:itemId`, con la misma forma que la lista y 404
  `FINANCIAL_ITEM_NOT_FOUND`. Sin migración.
- **Direcciones:** `/movimientos/:itemId?` con `?mes=AAAA-MM&tipo=gastos|ingresos`.
- **Datos:** movimientos del mes (`from` y `to` según la hora del navegador), categorías, medios de
  pago con archivados y miembros. El resumen, los subtotales y el filtro se calculan en la web, como
  en la app.
- **Cambios:** se aplican en pantalla y se vuelve a pedir el mes. Al editar, primero los datos y
  después la categoría (dos rutas); si falla la segunda, se informa y queda pendiente.
- **Transferencias:** mismo diálogo de alta, con sus rutas propias (`/transfers`); el `id` lo genera
  el formulario y no cambia al reintentar.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

No aplica la tabla de módulos: el proyecto no está modularizado.

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| Backend: `financial-tracking.routes.ts` y contrato | Modificar | Consulta por id | RF-10 |
| `features/movements/{money,dates}.ts` | Crear | Montos en unidad menor, sumas y restas, meses y días | RF-01, RF-07, RF-09 |
| `features/movements/` (página, detalle, formularios) | Crear | Lista, detalle, alta, edición y eliminación | RF-01 a RF-12 |
| `features/movements/` (transferencia) | Crear | Alta, edición y eliminación de las dos partes | RF-13 a RF-16 |
| `features/account/FamiliesContext.tsx` | Modificar | Moneda de la familia | RF-05 |
| `features/home/HomePage.tsx` | Modificar | Botón «Nuevo movimiento» | RF-05 |
| `app/sections.tsx` | Modificar | Ruta con movimiento opcional | RF-10 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** `FinancialItem`, transferencias y miembros según
  `docs/backend/api-contract.md`.
- **Identificadores, relaciones y restricciones:** categoría, etiqueta, medio y persona por id; los
  archivados se muestran por su nombre.
- **Origen de los datos mostrados y transformaciones:** montos enteros en la unidad menor, sin
  decimales en coma flotante. Fecha de hoy con la hora actual; otro día a las 12:00 locales.
- **Persistencia, consultas y actualizaciones:** en el navegador solo el id del último medio de pago,
  por usuario y familia; se borra al terminar la sesión.
- **Convivencia entre datos locales y remotos:** no aplica.
- **Compatibilidad y migraciones de datos existentes:** ninguna.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** mes, filtro y movimiento abierto en la dirección;
  formularios en el estado de la página (RF-01, RF-04).
- **Conservación y restauración del estado:** recargar conserva la dirección; el formulario se cierra.
- **Ejecución, concurrencia y cancelación de operaciones:** un cambio a la vez; al cambiar de mes o
  de familia se descartan las respuestas anteriores.
- **Errores, reintentos y prevención de duplicados:** errores de campo junto al campo; si ya no
  existe, aviso y lista al día. Si un alta falla por la red, puede haberse guardado: antes de
  reintentar se vuelve a pedir el mes.
- **Otras consideraciones web aplicables y su solución:** como en 004 y 005: foco, teclado, 360 px.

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
| CA-01 a CA-04 | Reglas y componentes | API simulada y local | Resultado |
| CA-05 a CA-09 | Reglas, componentes y backend local | API simulada y local | Resultado |
| CA-10 a CA-12 | Componentes y backend local | API simulada y local | Resultado |
| CA-13 a CA-16 | Componentes y backend local con dos familias | API simulada y local | Resultado |
| CA-17 | Componentes; comparación con la app | API simulada y local | Resultado |

**Comprobaciones de regresión:** pruebas de 001 a 005 y las del backend.

**Comandos verificados para compilar y ejecutar tests:** web: `npm run lint`, `build`, `test`,
`test:e2e`. Backend: esos tres y `test:integration`.

**Pruebas en navegador:** 360 px y ancho de escritorio, claro y oscuro; Chrome y WebKit en local,
además de Firefox y Edge en la CI.

**Limitaciones del entorno:** la comparación con la app y los lectores de pantalla quedan para ti.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. Backend: consulta por id, en la rama `feat/get-financial-item`, con su PR.
2. Web, rama `feat/movements`: lista por mes, resumen y filtro.
3. Alta.
4. Detalle, edición y eliminación. PR: los movimientos ya se pueden usar.
5. Transferencias, en la rama `feat/transfers`, con un segundo PR.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** el detalle depende de publicar antes el backend. Las cifras deben
  cuadrar con la app: se prueban con los mismos casos límite de montos y meses.
- **Decisiones pendientes:** ninguna. Plan y ramas aprobados el 2026-12-30.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

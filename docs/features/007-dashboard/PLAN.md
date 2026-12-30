# PLAN: Dashboard

**SPEC de referencia:** `docs/features/007-dashboard/SPEC.md`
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
| Inicio | `src/features/home/HomePage.tsx` | Página de relleno con «Nuevo movimiento»; se reemplaza |
| Meses y totales | `src/features/movements/rules.ts` | `monthFromParam`, `shiftMonth`, `monthRange`, `totals` |
| Montos | `src/features/movements/money.ts` | Formato de la moneda |
| Alta | `src/features/movements/NewMovement.tsx`, `MovementFormDialog.tsx` | Falta abrirla con tipo y categoría |
| Categorías | `src/features/categories/{CategoryIcon.tsx,rules.ts}` | Icono, color y orden |
| Datos del backend | `src/features/account/useResource.ts` | Pide y repite al volver o reconectar |

**Convenciones y patrón de referencia:** `movements`: reglas puras con sus pruebas, componentes con
API simulada, textos en `es.ts`. Reglas de cálculo de la app: `DashboardCalculator`.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

- **Sin cambios en el backend.** Se piden los movimientos del mes y del anterior, las categorías y
  los medios de pago (con archivados); todo se calcula en la web, como en la app.
- **Cálculo:** reglas puras en `features/dashboard`, portadas de la app: totales, reparto por
  categoría y por medio, porcentaje y comparación. Sumas de enteros; los porcentajes se redondean a
  un decimal solo al mostrarlos.
- **Gráfico:** un anillo en SVG propio, sin librería, con descripción en texto.
- **Dirección:** `/?mes=AAAA-MM&tipo=gastos|ingresos`.
- **Alta desde una categoría:** el formulario de 006 admite tipo y categoría de partida.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

No aplica la tabla de módulos: el proyecto no está modularizado.

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `features/dashboard/rules.ts` | Crear | Reparto, porcentaje y comparación | RF-04 a RF-07, RF-09 |
| `features/dashboard/DonutChart.tsx` | Crear | Anillo por categoría | RF-04 |
| `features/home/HomePage.tsx` y sus estilos | Modificar | Mes, totales, tipo, gráfico y secciones | RF-01 a RF-11 |
| `features/movements/{NewMovement,MovementFormDialog}.tsx` | Modificar | Partir de una categoría | RF-08 |
| `shared/i18n/es.ts` | Modificar | Textos | Todos |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** los de 004 a 006.
- **Identificadores, relaciones y restricciones:** un movimiento de una categoría o medio que no está
  en la lista cuenta en el total, sin tarjeta.
- **Origen de los datos mostrados y transformaciones:** montos enteros en la unidad menor. Con
  movimientos de más de una moneda no se suma y se avisa; si es el mes anterior, no se compara.
- **Persistencia, consultas y actualizaciones:** no se guarda nada en el navegador.
- **Convivencia entre datos locales y remotos:** no aplica.
- **Compatibilidad y migraciones de datos existentes:** ninguna.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** mes y tipo en la dirección (RF-01, RF-03).
- **Conservación y restauración del estado:** recargar los conserva; cambiar de familia los quita.
- **Ejecución, concurrencia y cancelación de operaciones:** al cambiar de mes o de familia se
  descartan las respuestas anteriores; tras un alta se vuelve a pedir el mes.
- **Errores, reintentos y prevención de duplicados:** «Reintentar» si falta el mes; si solo falta el
  anterior, sin comparación. El alta mantiene sus reglas.
- **Otras consideraciones web aplicables y su solución:** tipo activo como botón pulsado, tarjetas
  como botones con nombre y monto, rejilla que se adapta desde 360 px.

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
| CA-01 | Componentes | API simulada; familia de prueba | Resultado en TASKS.md |
| CA-02 | Reglas; comparar con la app | API simulada; familia de prueba | Resultado en TASKS.md |
| CA-03 | Componentes | API simulada; familia de prueba | Resultado en TASKS.md |
| CA-04 | Reglas y componentes | API simulada; familia de prueba | Resultado en TASKS.md |
| CA-05 | Reglas | API simulada; familia de prueba | Resultado en TASKS.md |
| CA-06 | Reglas con fecha fija | API simulada; familia de prueba | Resultado en TASKS.md |
| CA-07 | Reglas y componentes | API simulada; familia de prueba | Resultado en TASKS.md |
| CA-08 | Componentes | API simulada; familia de prueba | Resultado en TASKS.md |
| CA-09 | Reglas | API simulada; familia de prueba | Resultado en TASKS.md |
| CA-10 | Componentes | API simulada; familia de prueba | Resultado en TASKS.md |
| CA-11 | Componentes; sitio publicado y app | API simulada; familia de prueba | Resultado en TASKS.md |

**Comprobaciones de regresión:** alta desde «Movimientos» y el resto de pruebas.

**Comandos verificados para compilar y ejecutar tests:** `npm run lint`, `npm run build`, `npm test`,
`npx playwright test --project=chrome --project=webkit`.

**Pruebas en navegador:** 360 y 1280 px, claro y oscuro, accesibilidad; contra un backend local en
memoria.

**Limitaciones del entorno:** lector de pantalla, comparación con la app y sitio publicado quedan
para la usuaria.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. Reglas de cálculo con sus pruebas.
2. «Inicio»: mes, totales, tipo, gráfico y comparación.
3. Tarjetas por categoría y medio de pago, con el alta desde una categoría.
4. Pruebas de navegador, documentación y PR.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** que las cifras difieran de la app: mismas reglas y casos de
  prueba, y comparación en el sitio publicado.
- **Decisiones pendientes:** Ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

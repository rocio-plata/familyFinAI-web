# PLAN: Reportes

**SPEC de referencia:** `docs/features/011-reports/SPEC.md`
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
| Página provisional | `src/features/reports/ReportsPage.tsx` | Se reemplaza; ruta y menú ya existen |
| Meses y movimientos | `src/features/movements/rules.ts` | Mes, rango, agrupación por día |
| Variación y favorable | `src/features/dashboard/rules.ts` | Misma regla que «Inicio»; se comparte |
| Detalle de un movimiento | `src/features/movements/MovementDetail.tsx` | Se reutiliza, con editar y eliminar |
| Datos del backend | `src/features/account/useResource.ts` | Pide y repite al volver o reconectar |
| Categorías y medios | `features/{categories,payment-methods}` | Nombres, colores y archivados |

**Convenciones y patrón de referencia:** «Inicio» y «Movimientos»; API simulada en los tests y textos en
`es.ts`.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

- **Sin cambios en el backend:** solo `GET …/items`, categorías y medios de pago.
- **Tres pedidos de movimientos:** el mes elegido, el comparado y un único rango con los 6 o 12 meses
  del gráfico (`from`/`to`; el backend no limita el rango). Así el desglose no espera al gráfico.
- **Reglas puras, portadas de `ReportCalculator` y `reportFilterOptions`:** filtros, grupos,
  porcentajes, comparación hasta el día de hoy, serie mensual y opciones de filtro.
- **Dirección:** `/reportes?mes&tipo&agrupar&categoria&etiqueta&medio&comparar&meses`, con
  `categoria`, `etiqueta` y `medio` repetibles. Cambiarlos reemplaza la entrada del historial.
- **Lista y detalle:** `ver` (total o grupo) e `item` añaden entradas, así «atrás» los cierra. El
  detalle es el de «Movimientos».
- **Gráfico:** barras en SVG o CSS propios, cada una con su mes y valor escritos.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

No aplica la tabla de módulos: el proyecto no está modularizado.

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `features/reports/rules.ts` | Crear | Cálculos y opciones de filtro | RF-01 a RF-07 |
| `features/reports/ReportsPage.tsx` | Reemplazar | Selección, total y tabla de grupos | RF-01 a RF-03, RF-06 |
| `features/reports/` (filtros, lista, gráfico) | Crear | Filtros, movimientos de un monto y barras | RF-04, RF-05, RF-07 |
| `features/dashboard/rules.ts` | Modificar | Exportar la variación para compartirla | RF-06 |
| `shared/i18n/es.ts` | Modificar | Textos | Todos |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** los de movimientos, categorías y medios ya usados.
- **Identificadores, relaciones y restricciones:** un id que no está en su catálogo cae en «No
  disponible», para que los grupos sumen el total.
- **Origen de los datos mostrados y transformaciones:** todo sale de los movimientos pedidos.
- **Persistencia, consultas y actualizaciones:** nada en el navegador.
- **Convivencia entre datos locales y remotos:** no aplica.
- **Compatibilidad y migraciones de datos existentes:** ninguna.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** todo en la dirección. Otro mes o familia empieza
  sin los datos anteriores.
- **Conservación y restauración del estado:** recargar y compartir conservan la selección.
- **Ejecución, concurrencia y cancelación de operaciones:** solo lectura, salvo editar y eliminar
  desde el detalle, tras lo cual se vuelve a pedir todo. `useResource` descarta respuestas antiguas.
- **Errores, reintentos y prevención de duplicados:** cada pedido falla y se reintenta por separado.
  Montos de otra moneda no se suman ni se comparan.
- **Otras consideraciones web aplicables y su solución:** tabla real con encabezados (tarjetas en
  pantallas estrechas), filtros como casillas con nombre, foco al volver de la lista y 360 px.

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
| CA-02 | Componentes | API simulada o backend local | Resultado en TASKS.md |
| CA-03 | Reglas y componentes | API simulada o backend local | Resultado en TASKS.md |
| CA-04 | Reglas y componentes | API simulada o backend local | Resultado en TASKS.md |
| CA-05 | Componentes | API simulada o backend local | Resultado en TASKS.md |
| CA-06 | Reglas y componentes | API simulada o backend local | Resultado en TASKS.md |
| CA-07 | Reglas y componentes | API simulada o backend local | Resultado en TASKS.md |

**Comprobaciones de regresión:** «Inicio» (variación compartida) y el detalle en «Movimientos».

**Comandos verificados para compilar y ejecutar tests:** `npm run lint`, `npm run build`, `npm test`,
`npx playwright test --project=chrome --project=webkit`.

**Pruebas en navegador:** 360 y 1280 px, claro y oscuro, accesibilidad; contra un backend local en
memoria.

**Limitaciones del entorno:** lector de pantalla, sitio publicado y app quedan para la usuaria.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. Reglas y consulta: mes, tipo, agrupación, total y grupos.
2. Filtros.
3. Movimientos de un monto y su detalle.
4. Comparación y gráfico.
5. Pruebas de navegador, documentación y un PR.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** 12 meses de una familia muy activa pueden ser una respuesta
  grande; se acepta, y se puede pedir por tramos si hiciera falta. Si falla el gráfico, falla entero.
- **Decisiones pendientes:** Ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

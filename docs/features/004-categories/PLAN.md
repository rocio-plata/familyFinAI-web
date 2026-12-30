# PLAN: Categorías y etiquetas

**SPEC de referencia:** `docs/features/004-categories/SPEC.md`
**Versión de la spec revisada:** aprobada el 2026-12-29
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
| Familia activa y datos remotos | `features/account/{FamiliesContext,useResource}` | Familia, rol, recarga al volver y cambios propios |
| Formularios, desplegables y atrás | `shared/ui/{FormDialog,TextField,back}` | Reutilizar |
| Menú y rutas | `app/{sections,App,Layout}.tsx` | Nueva entrada y direcciones |
| API de categorías y etiquetas | `docs/backend/api-contract.md` §3.4.2 | Todas las operaciones existen |
| Iconos y colores de la app | `ui/categories/{CategoryIcons,CategoryColors}.kt`, `ui/theme/Color.kt` | Mismos 62 iconos (Material, relleno), 16 colores y color de respaldo por posición |

**Convenciones y patrón de referencia:** `AGENTS.md`; funcionalidad `003-header-profile`.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

- **Datos:** un solo `GET …/categories?includeDeprecated=true` por familia con `useResource`. Tras cada
  cambio correcto se vuelve a pedir la lista; el orden se aplica antes en pantalla y se revierte si falla.
- **Pantalla:** lista y detalle en la misma página. `/categorias` y `/categorias/:id`, con
  `?tipo=ingresos` para conservar la pestaña al recargar.
- **Reglas:** orden, búsqueda y color de respaldo como funciones puras, con los casos de prueba de la app.
- **Ordenar:** modo «Reordenar» con arrastre propio por eventos de puntero (ratón y táctil) y botones
  subir y bajar. Sin librería.
- **Iconos:** dependencia nueva `@material-design-icons/svg`; solo los 62 usados entran en la web.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

No aplica la tabla de módulos: el proyecto no está modularizado.

<!-- Distingue lo que se reutiliza, modifica o crea. Las rutas nuevas son propuestas.
Señala impacto sobre modelos, contratos o componentes compartidos. -->

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `src/features/categories/` | Crear | Datos, reglas, lista, detalle, formularios, etiquetas, orden, iconos y colores | RF-01 a RF-13 |
| `app/{sections,App,Layout}.tsx`, `shared/ui/Icon.tsx`, textos | Modificar | Entrada del menú, rutas y título | RF-01, RF-05 |
| `shared/ui/FormDialog.tsx` | Modificar | Admitir confirmaciones de archivar y eliminar, si no basta un diálogo aparte | RF-09, RF-10 |
| `theme.css`, `tests/e2e/api-mock.ts`, `AGENTS.md`, roadmap | Modificar | Colores de categoría, API simulada y documentación | RF-02 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** los del contrato; sin cambios.
- **Identificadores, relaciones y restricciones:** etiquetas dentro de su categoría; orden por
  `displayOrder`. Errores `FINANCIAL_TRACKING.*` y también `FINANCIAL.*`, como la app.
- **Origen de los datos mostrados y transformaciones:** backend; filtro y agrupación en la web.
- **Persistencia, consultas y actualizaciones:** nada en el navegador.
- **Convivencia entre datos locales y remotos:** No aplica: sin modo sin conexión.
- **Compatibilidad y migraciones de datos existentes:** ninguna; claves de icono y color de la app.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** dirección para categoría y tipo; el resto en memoria.
- **Conservación y restauración del estado:** recargar conserva tipo y categoría; buscador y formularios no.
  Cambiar de familia vuelve a la lista.
- **Ejecución, concurrencia y cancelación de operaciones:** una operación de cambio a la vez; reactivar es
  reactivar y después ordenar (si falla lo segundo, se avisa como en la app).
- **Errores, reintentos y prevención de duplicados:** nombre repetido junto al campo; inexistente: aviso y
  recarga; `FAMILY.INSUFFICIENT_ROLE`: aviso y recarga de familias; con movimientos: ofrecer archivar.
- **Otras consideraciones web aplicables y su solución:** icono y color con nombre accesible; selectores
  como grupos de opciones manejables con teclado.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- `@material-design-icons/svg` (Apache 2.0, unos 4 MB instalada, versión 0.14.15 verificada en npm).
  Alternativa descartada: copiar a mano 62 trazos. **Requiere aprobación al aprobar el plan.**

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01, CA-05 | Componentes y navegador: menú, rutas y recarga | API simulada y local | Resultado |
| CA-02 a CA-04 | Reglas puras y componentes | API simulada y local | Resultado |
| CA-06, CA-13 | Componentes con Integrante, rechazo por rol y recarga | API simulada y local | Resultado |
| CA-07 a CA-10 | Componentes y repaso con backend local | API simulada y local | Resultado |
| CA-11, CA-12 | Componentes, navegador (teclado y puntero), backend local y app | API simulada y local | Resultado |

**Comprobaciones de regresión:** pruebas de 001 a 003; cada clave de la app tiene icono y color.

**Comandos verificados para compilar y ejecutar tests:** `npm run lint`, `build`, `test`, `test:e2e`.

**Pruebas en navegador:** Chrome y WebKit en local, Firefox y Edge en CI; 360 px y escritorio; claro y oscuro.

**Limitaciones del entorno:** lector de pantalla y la comparación con la app quedan a cargo de la persona.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. Entrada del menú, lista con iconos y colores, archivadas y búsqueda.
2. Detalle, direcciones y solo lectura.
3. Crear y editar.
4. Archivar, reactivar y eliminar.
5. Etiquetas.
6. Reordenar categorías y etiquetas; documentación y publicación.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** el arrastre táctil puede competir con el desplazamiento: solo se
  arrastra desde el asa y siempre hay botones. Es una funcionalidad grande: se entrega en un PR, con
  una comprobación por etapa.
- **Decisiones pendientes:** Ninguna.
<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

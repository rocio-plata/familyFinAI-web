# PLAN: Medios de pago

**SPEC de referencia:** `docs/features/005-payment-methods/SPEC.md`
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
| Familia activa y datos remotos | `features/account/{FamiliesContext,useResource}` | Familia, recarga al volver y cambios propios |
| Formularios, confirmaciones y atrás | `shared/ui/{FormDialog,TextField,back}` | Reutilizar |
| Errores de dominio | `features/categories/errors.ts` | La parte común pasa a `shared` |
| Menú y rutas | `app/sections.tsx`, `shared/ui/Icon.tsx` | Nueva entrada |
| API de medios de pago | `docs/backend/api-contract.md` §3.4.1 | Todas las operaciones existen |

**Convenciones y patrón de referencia:** `AGENTS.md`; funcionalidad `004-categories`.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

- **Datos:** un solo `GET …/payment-methods?includeDeprecated=true` por familia con `useResource`. Tras
  cada cambio correcto se aplica en pantalla y se vuelve a pedir la lista.
- **Pantalla:** `/medios-de-pago`, sin dirección por medio. Lista con sus acciones en cada fila y los
  archivados en una sección plegable. Alta y renombrado en el mismo diálogo.
- **Orden:** el que devuelve el backend; la web no lo reordena.
- **Sin dependencias nuevas.**

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

<!-- Distingue lo que se reutiliza, modifica o crea. Las rutas nuevas son propuestas.
Señala impacto sobre modelos, contratos o componentes compartidos. -->

No aplica la tabla de módulos: el proyecto no está modularizado.

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `src/features/payment-methods/` | Crear | Lista, formulario y confirmaciones | RF-02 a RF-11 |
| `src/shared/errors.ts` | Crear | Código de error y mensaje de red o genérico, hoy dentro de categorías | RF-09, RF-10 |
| `features/categories/` | Modificar | Usar lo movido a `shared`, sin cambiar su comportamiento | — |
| `app/sections.tsx`, `shared/ui/Icon.tsx`, textos | Modificar | Entrada del menú y título | RF-01 |
| `tests/e2e/api-mock.ts`, `AGENTS.md`, roadmap | Modificar | API simulada y documentación | — |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** `{ id, name, status }`; crear y renombrar envían
  `{ name }`. Sin cambios en el contrato.
- **Identificadores, relaciones y restricciones:** por familia; nombre único, lo decide el backend.
- **Errores:** `DUPLICATE_PAYMENT_METHOD_NAME`, `PAYMENT_METHOD_NOT_FOUND`,
  `PAYMENT_METHOD_HAS_ASSOCIATED_ITEMS` y `PAYMENT_METHOD_IS_SOMEONES_DEFAULT` (llega al eliminar y
  también al archivar, aunque el contrato solo lo recoge en eliminar). Con prefijo `FINANCIAL_TRACKING.*`
  y también `FINANCIAL.*`.
- **Persistencia, consultas y actualizaciones:** nada en el navegador.
- **Convivencia entre datos locales y remotos:** No aplica: sin modo sin conexión.
- **Compatibilidad y migraciones de datos existentes:** ninguna.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** la sección tiene dirección; el resto en memoria.
- **Conservación y restauración del estado:** recargar conserva la sección. Cambiar de familia descarta
  formulario y avisos.
- **Ejecución, concurrencia y cancelación de operaciones:** una operación de cambio a la vez en la página.
- **Errores, reintentos y prevención de duplicados:** nombre repetido junto al campo; inexistente: aviso
  y recarga; con movimientos: ofrecer archivar; predeterminado: explicar que su dueño debe elegir otro.
- **Otras consideraciones web aplicables y su solución:** cada botón de fila nombra su medio; al
  desaparecer el botón pulsado, el foco pasa al título de la lista.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

Ninguna nueva.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

<!-- Esta sección planifica la validación. Durante la implementación, registra
en TASKS.md o en el informe de validación acordado los resultados y evidencias
reales. Distingue pruebas ejecutadas, fallidas, no ejecutadas y bloqueadas.
Compilar o tener tests en verde no sustituye revisar los criterios de la spec. -->

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01 a CA-03 | Componentes: menú, orden y archivados | API simulada y local | Resultado |
| CA-04 | Componentes con un Integrante | API simulada y local | Resultado |
| CA-05 a CA-09 | Componentes y repaso con backend local | API simulada y local | Resultado |
| CA-10 | Componentes; con backend local, el predeterminado «Efectivo» | API simulada y local | Resultado |
| CA-11 | Componentes: vuelta a la pestaña; comparación con la app | API simulada y local | Resultado |

**Comprobaciones de regresión:** pruebas de 001 a 004.

**Comandos verificados para compilar y ejecutar tests:** `npm run lint`, `build`, `test`, `test:e2e`.

**Pruebas en navegador:** Chrome y WebKit en local, Firefox y Edge en CI; 360 px y escritorio; claro y oscuro.

**Limitaciones del entorno:** lector de pantalla y la comparación con la app quedan a cargo de la persona.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. Errores comunes a `shared`; menú y lista con archivados.
2. Crear y renombrar.
3. Archivar, reactivar y eliminar.
4. Pruebas de navegador, documentación, PR y publicación.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** se parte de `main` con la 004 ya mergeada, para no mezclar los dos PR.
- **Decisiones pendientes:** ninguna. Plan y rama `feat/payment-methods` aprobados el 2026-12-29.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

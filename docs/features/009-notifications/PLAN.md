# PLAN: Notificaciones

**SPEC de referencia:** `docs/features/009-notifications/SPEC.md`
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
| Invitaciones recibidas | `src/features/family/InvitationsPage.tsx` | Aceptar y rechazar: se reutiliza |
| Campana y contador | `src/features/account/{NotificationsButton,AccountContext}.tsx` | Cambia el destino; el contador ya existe |
| Datos del backend | `src/features/account/useResource.ts` | Pide y repite al volver o reconectar |
| Rutas y títulos | `src/app/{App,Layout}.tsx`, `src/features/family/paths.ts` | Ruta nueva y redirección |
| Confirmaciones | `src/shared/ui/FormDialog.tsx` | Rechazo |

**Convenciones y patrón de referencia:** la página de invitaciones; API simulada en los tests y textos
en `es.ts`.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

- **Sin cambios en el backend:** `GET /me/notifications`, `unread-count`, `read` y `read-all`.
- **Carpeta `features/notifications`:** la página, con la lista paginada, y las reglas (tipos,
  textos, fechas y unión de tandas sin repetir).
- **Aceptar y rechazar:** la lógica de `InvitationsPage` pasa a la nueva página, que la sustituye. El
  id de una invitación recibida es el de la notificación, así que las rutas actuales sirven.
- **Lectura:** se marca al momento en pantalla; si el backend falla, se vuelve a pedir y se dice.
- **Contador:** el de `AccountContext`, que se vuelve a pedir tras leer o responder.
- **Dirección:** `/notificaciones`; `/invitaciones` redirige.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

No aplica la tabla de módulos: el proyecto no está modularizado.

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `features/notifications/` | Crear | Página, datos paginados y reglas | RF-02 a RF-08 |
| `features/family/InvitationsPage.tsx` | Sustituir | Su lógica pasa a la página nueva | RF-03 |
| `app/{App,Layout}.tsx` y campana | Modificar | Ruta, título y redirección | RF-01 |
| `features/account/FamilyNotices.tsx` | Modificar | El enlace sin familias lleva a la página nueva | RF-01 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** «Notificaciones» de `docs/backend/api-contract.md`.
- **Identificadores, relaciones y restricciones:** el id identifica la notificación; 20 por tanda.
- **Origen de los datos mostrados y transformaciones:** el vencimiento viene con la invitación.
- **Persistencia, consultas y actualizaciones:** nada en el navegador.
- **Convivencia entre datos locales y remotos:** no aplica.
- **Compatibilidad y migraciones de datos existentes:** ninguna.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** estado de la página.
- **Conservación y restauración del estado:** recargar vuelve a la primera tanda.
- **Ejecución, concurrencia y cancelación de operaciones:** una respuesta a la vez; al actualizar se
  vuelve a pedir la primera tanda y se conservan las siguientes ya cargadas; una respuesta anterior a
  la última petición se descarta.
- **Errores, reintentos y prevención de duplicados:** invitación ya resuelta: se dice y se actualiza.
- **Otras consideraciones web aplicables y su solución:** foco, teclado y 360 px como en 008.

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
| CA-01 | Componentes y navegador | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-02 | Reglas y componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-03 | Componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-04 | Componentes y backend local con dos cuentas | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-05 | Componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-06 | Componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-07 | Reglas y componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-08 | Componentes; sitio publicado y app | API simulada o dos cuentas de prueba | Resultado en TASKS.md |

**Comprobaciones de regresión:** aceptar y rechazar (pruebas de la 008) y cabecera.

**Comandos verificados para compilar y ejecutar tests:** `npm run lint`, `npm run build`, `npm test`,
`npx playwright test --project=chrome --project=webkit`.

**Pruebas en navegador:** 360 y 1280 px, claro y oscuro, accesibilidad; contra un backend local en
memoria con dos cuentas.

**Limitaciones del entorno:** lector de pantalla, sitio publicado y app quedan para la usuaria. Los
estados vencida y más de 20 se prueban con API simulada.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. Página con la lista, los tipos, aceptar y rechazar, y la redirección.
2. Leídas, contador, «Cargar más» y actualización.
3. Pruebas de navegador, documentación y un PR.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** el contador podría incluir un tipo futuro que no se muestra; se
  acepta, como en la app.
- **Decisiones pendientes:** Ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

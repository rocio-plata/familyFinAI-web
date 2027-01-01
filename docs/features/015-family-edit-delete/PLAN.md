# PLAN: Cambiar el nombre y eliminar una familia

**SPEC de referencia:** `docs/features/015-family-edit-delete/SPEC.md`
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
| `FamilyPage`, `MemberDialog` | `src/features/family/` | «Mi familia» y las acciones con confirmación; `Outdated` ya trata los rechazos por rol y pertenencia |
| `nameError`, `NAME_MAX` | `src/features/family/rules.ts` | Reglas del nombre. Se reutilizan |
| `NewFamilyDialog` | `src/features/family/` | Patrón para comprobar un cambio sin respuesta y para navegar antes de cambiar de familia |
| `FamiliesContext` (`leave`, `reload`) | `src/features/account/` | `leave` ya quita una familia y pasa a la primera sin el aviso de familia perdida |
| `FamilyNotices` | `src/features/account/` | Avisos encima de cualquier sección |
| `FormDialog`, `TextField` | `src/shared/ui/` | Diálogo con Escape, atrás y descarte. No permite deshabilitar solo el botón de enviar |
| `MovementRow`, `MovementDetail`, `rules.ts` | `src/features/movements/` | Texto de una transferencia; las separadas ya se cambian como un movimiento normal |

**Convenciones y patrón de referencia:** peticiones con `session.request`, códigos de error comparados por el final,
textos en `i18n/es.ts` y API simulada en los tests. Referencia: 008.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

La lógica está en el backend; el contrato (`PATCH /families/:id`, `GET …/deletion-impact`, `POST …/deletion` y
`counterpartFamilyDeleted`) se define en el PLAN de la 022 de la app.

- **Nombre:** `RenameFamilyDialog`, con las reglas del alta. Al guardar se recarga la lista de familias, de la que
  salen «Mi familia» y el selector.
- **Eliminar:** `DeleteFamilyDialog` con dos pasos en un mismo `FormDialog`: el botón de enviar es «Continuar» y después
  «Eliminar definitivamente». `FormDialog` gana `submitDisabled`, que también impide enviar con Enter.
- **Al terminar:** se navega a «Inicio» con `flushSync`, se llama a `leave` y `FamilyNotices` muestra «Se eliminó «X»».
- **Transferencias:** una función en `movements/rules.ts` da el nombre de la otra familia, con «(familia eliminada)» si
  procede, para la fila y el detalle.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

No aplica: el proyecto no está modularizado.

<!-- Distingue lo que se reutiliza, modifica o crea. Las rutas nuevas son propuestas.
Señala impacto sobre modelos, contratos o componentes compartidos. -->

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `family/RenameFamilyDialog.tsx` | Crear | Cambiar el nombre | RF-01 |
| `family/DeleteFamilyDialog.tsx` | Crear | Riesgos y confirmación | RF-03, RF-04, RF-08 |
| `family/FamilyPage.tsx`, `family.module.css` | Modificar | Las dos acciones y la sección de eliminar | RF-01, RF-02 |
| `account/FamiliesContext.tsx`, `FamilyNotices.tsx` | Modificar | Aviso de familia eliminada | RF-05, RF-07 |
| `shared/ui/FormDialog.tsx` | Modificar | `submitDisabled`, opcional: los demás diálogos no cambian | RF-04 |
| `movements/rules.ts`, `MovementRow.tsx`, `MovementDetail.tsx` | Modificar | «(familia eliminada)» | RF-06 |
| `shared/i18n/es.ts`, `docs/backend/` | Modificar | Textos y copia del contrato | Todos |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** los del PLAN de la 022 de la app; `Transfer` gana
  `counterpartFamilyDeleted?: boolean`.
- **Identificadores, relaciones y restricciones:** sin cambios.
- **Origen de los datos mostrados y transformaciones:** las cantidades vienen del backend.
- **Persistencia, consultas y actualizaciones:** nada nuevo en el navegador. `lastMethod` de la familia eliminada solo
  guarda un id y se borra al salir, como hoy.
- **Convivencia entre datos locales y remotos:** tras cada cambio se vuelve a pedir la lista de familias.
- **Compatibilidad y migraciones de datos existentes:** No aplica: la web no guarda estos datos.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** estado local de cada diálogo; sin rutas nuevas (P-01).
- **Conservación y restauración del estado:** en memoria mientras el diálogo está abierto.
- **Ejecución, concurrencia y cancelación de operaciones:** `busy` bloquea repetir y cerrar.
- **Errores, reintentos y prevención de duplicados:** sin respuesta al eliminar, se pide `/api/me/families`: si la familia
  no está, se da por eliminada; si sigue, se permite repetir. `DELETION_NAME_MISMATCH` recarga las familias, avisa y
  vuelve al primer paso. Rol o pertenencia, `onOutdated`.
- **Otras consideraciones web aplicables y su solución:** el foco pasa al contenido del segundo paso; el motivo del botón
  deshabilitado se enlaza con `aria-describedby`; el color de peligro cumple contraste en los dos temas.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- Sin librerías ni configuración nuevas. La reescritura `/api/*` y las cabeceras actuales sirven sin cambios.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01 | `family.test.tsx`; Playwright | API simulada | Resultado de los tests |
| CA-02 | `family.test.tsx`: cada nombre, sin pedido | API simulada | Resultado de los tests |
| CA-03 | `members.test.tsx` | API simulada | Resultado de los tests |
| CA-04 | `members.test.tsx` | API simulada | Resultado de los tests |
| CA-05 | `delete-family.test.tsx`; manual con el backend local | API simulada y backend local | Resultado de los tests y captura |
| CA-06 | `delete-family.test.tsx`: botón y Enter | API simulada | Resultado de los tests |
| CA-07 | `delete-family.test.tsx`; Playwright para atrás y Escape | API simulada | Resultado de los tests |
| CA-08 | `delete-family.test.tsx`; Playwright | API simulada | Resultado de los tests |
| CA-09 | `transfers.test.tsx`; manual con el backend local | API simulada y backend local | Resultado de los tests y captura |
| CA-10 | `account.test.tsx`; manual con dos pestañas | API simulada y backend local | Resultado de los tests y captura |
| CA-11 | `delete-family.test.tsx` con el rechazo por rol | API simulada | Resultado de los tests |
| CA-12 | `delete-family.test.tsx`: sin respuesta, con la familia presente y ausente | API simulada | Resultado de los tests |

**Comprobaciones de regresión:** salir de una familia, crear, el aviso de familia perdida, todos los formularios que usan
`FormDialog` y las transferencias normales y separadas.

**Comandos verificados para compilar y ejecutar tests:** definidos en `package.json`, no ejecutados en esta etapa:
`npm run lint`, `npm run build`, `npm test` y `npm run test:e2e`.

**Pruebas en navegador:** los navegadores de `playwright.config.ts`, 360 px y escritorio, los dos temas y solo teclado.

**Limitaciones del entorno:** la CI no tiene backend; las cantidades y las transferencias reales se comprueban en local.
El lector de pantalla lo prueba la persona.

<!-- Esta sección planifica la validación. Durante la implementación, registra
en TASKS.md o en el informe de validación acordado los resultados y evidencias
reales. Distingue pruebas ejecutadas, fallidas, no ejecutadas y bloqueadas.
Compilar o tener tests en verde no sustituye revisar los criterios de la spec. -->

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

Necesita el backend de la 022 desplegado. Rama `feat/family-edit-delete`.

1. Copiar el contrato y el nuevo campo; texto de las transferencias.
2. Cambiar el nombre.
3. `submitDisabled` en `FormDialog` y eliminar, con el aviso.
4. Playwright, prueba con el backend local, `AGENTS.md`, `ROADMAP.md` y pull request.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** si la web se publica antes que el backend, las acciones fallarían; su pull request se
  integra después de desplegar el backend, porque la web se publica sola al integrar en `main`.
- **Decisiones pendientes:** Ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

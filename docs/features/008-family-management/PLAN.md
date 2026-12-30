# PLAN: Gestión de familias

**SPEC de referencia:** `docs/features/008-family-management/SPEC.md`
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
| Familias y activa | `src/features/account/FamiliesContext.tsx` | Falta `memberCount` |
| Selector y avisos | `src/features/account/{FamilySelector,FamilyNotices}.tsx` | Opciones nuevas, orden y sin familias |
| Campana | `src/features/account/{NotificationsButton,AccountContext}.tsx` | Pasa a llevar a «Invitaciones» |
| Datos del backend | `src/features/account/useResource.ts` | Pide y repite al volver o reconectar |
| Formularios y confirmaciones | `src/shared/ui/{FormDialog,TextField}.tsx` | Se reutilizan |
| Menú y rutas | `src/app/sections.tsx` | Entrada «Mi familia» |
| Medios de pago | `src/features/payment-methods/` | Opciones del predeterminado |

**Convenciones y patrón de referencia:** `payment-methods`: lista, confirmaciones y errores por
código; componentes con API simulada y textos en `es.ts`.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

- **Sin cambios en el backend:** las rutas de §3.3 y la del medio predeterminado ya existen.
- **Carpeta `features/family`:** reglas (nombre, correo, orden de miembros e invitaciones), «Mi
  familia», crear e «Invitaciones».
- **Direcciones:** `/familia` y `/invitaciones`. Crear es un diálogo que se abre desde el selector o
  desde el aviso sin familias.
- **Familias:** el contexto sigue siendo la única fuente; tras crear, aceptar, salir u ordenar se
  vuelve a pedir la lista, y al crear se selecciona la nueva.
- **Secciones de «Mi familia»:** miembros, moneda, mi medio predeterminado e invitaciones enviadas,
  cada una con su carga y su error.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

No aplica la tabla de módulos: el proyecto no está modularizado.

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `features/family/rules.ts` | Crear | Validaciones y órdenes | RF-04, RF-09, RF-10 |
| `features/family/` (páginas y diálogos) | Crear | «Mi familia», crear e invitaciones | RF-03 a RF-12 |
| `features/account/FamilySelector.tsx` | Modificar | Opciones, número de miembros y orden | RF-01, RF-02 |
| `features/account/{FamiliesContext,FamilyNotices,NotificationsButton}.tsx` | Modificar | Sin familias, campana y avisos | RF-11, RF-13 |
| `app/sections.tsx` y el enrutador | Modificar | «Mi familia» en el menú e «Invitaciones» | RF-04, RF-11 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** §3.3 de `docs/backend/api-contract.md` y
  `…/me/default-payment-method`.
- **Identificadores, relaciones y restricciones:** se quita o cambia a un miembro por su `userId`.
- **Origen de los datos mostrados y transformaciones:** el vencimiento de una invitación se compara
  con la hora del navegador.
- **Persistencia, consultas y actualizaciones:** nada nuevo en el navegador; correos solo en memoria.
- **Convivencia entre datos locales y remotos:** no aplica.
- **Compatibilidad y migraciones de datos existentes:** ninguna.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** dos direcciones; diálogos en el estado de la
  página.
- **Conservación y restauración del estado:** recargar conserva la página.
- **Ejecución, concurrencia y cancelación de operaciones:** un cambio a la vez; cambiar de familia
  descarta las respuestas anteriores.
- **Errores, reintentos y prevención de duplicados:** errores por código junto al campo; rol
  insuficiente o fuera de la familia vuelve a pedir las familias; tras un alta sin respuesta se
  comprueba antes de repetirla.
- **Otras consideraciones web aplicables y su solución:** foco, teclado y 360 px como en 005.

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
| CA-01 | Componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-02 | Reglas y componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-03 | Componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-04 | Componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-05 | Componentes y backend local | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-06 | Reglas y componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-07 | Componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-08 | Componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-09 | Reglas y componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-10 | Reglas y componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-11 | Componentes y backend local con dos cuentas | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-12 | Componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-13 | Componentes | API simulada o dos cuentas de prueba | Resultado en TASKS.md |
| CA-14 | Componentes; sitio publicado y app | API simulada o dos cuentas de prueba | Resultado en TASKS.md |

**Comprobaciones de regresión:** cabecera, cambio de familia y el resto de pruebas.

**Comandos verificados para compilar y ejecutar tests:** `npm run lint`, `npm run build`, `npm test`,
`npx playwright test --project=chrome --project=webkit`.

**Pruebas en navegador:** 360 y 1280 px, claro y oscuro, accesibilidad; contra un backend local en
memoria con dos cuentas.

**Limitaciones del entorno:** lector de pantalla, sitio publicado y app quedan para la usuaria.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. Selector: opciones, orden, crear familia y sin familias.
2. «Mi familia»: miembros, roles, quitar y salir.
3. Moneda y medio de pago predeterminado.
4. Invitaciones enviadas y recibidas.
5. Pruebas de navegador, documentación y PR.

Un PR tras la etapa 3 y otro con las invitaciones, para revisarlo en partes.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** quitar, salir o cambiar la moneda afectan a datos reales: siempre
  con confirmación y probado primero en local.
- **Decisiones pendientes:** Ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

# PLAN: Cabecera, familia activa y perfil

**SPEC de referencia:** `docs/features/003-header-profile/SPEC.md`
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
| Cabecera y datos de ejemplo | `src/app/Header.tsx`, `sample-header.ts` | Pasan a datos reales; se elimina el ejemplo |
| Disposición y rutas | `src/app/Layout.tsx`, `App.tsx`, `main.tsx` | Alojan los datos y la ruta `/perfil` |
| Sesión | `src/features/auth/session.ts` | `request` renueva ante un token rechazado; se añade cerrar todas |
| Menú de cuenta y diálogo | `AccountMenu.tsx`, `LogoutDialog.tsx` | Se amplían y reutilizan |
| Reglas de campos y textos | `features/auth/validation.ts`, `shared/i18n/es.ts` | Reutilizar |
| Backend | `/me/families`, `/me/notifications/unread-count`, `/me/profile`, `/me/display-name`, `/me/password`, `/auth/logout` | Ya existen |
| Sesiones cerradas (backend) | `platform/auth/tokens.ts`, `*refresh-token.repository.ts` | `revokeAllForUser` marca como revocado, igual que una rotación: por eso un cierre se toma por robo |

**Convenciones y patrón de referencia:** `AGENTS.md`; funcionalidad `002-auth`.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

- **Datos:** un proveedor dentro de la zona con sesión pide familias, contador y perfil, cada uno con su
  estado (cargando, listo, error), y vuelve a pedirlos al recuperar la pestaña o la conexión. Al salir de
  la sesión se desmonta y los datos desaparecen. Sin librería de datos.
- **Familia activa:** en memoria; para sobrevivir a la recarga se guarda en `sessionStorage` (propio de
  cada pestaña) el identificador de la familia y el de la persona, y se borra al terminar la sesión.
- **Formularios:** diálogos sobre «Perfil». Para pedir confirmación al ir atrás hace falta el enrutador
  de datos de `react-router` (`createBrowserRouter` con una sola ruta que renderiza `App`).
- **Cerrar en todos los dispositivos:** `POST /api/auth/logout` y después el cierre web, que retira la
  cookie, y aviso a las demás pestañas.
- **Backend:** al cerrar todas las sesiones se **borran** las activas en lugar de marcarlas. Las ya
  rotadas se conservan marcadas, así que reutilizar una sigue siendo un robo. Sin migración.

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
| `src/features/account/` | Crear | Datos de cabecera, familia activa, selector, campana, «Perfil» y formularios | RF-01 a RF-15 |
| `src/app/{Header,Layout,App}.tsx`, `main.tsx` | Modificar | Datos reales, título con la familia, ruta `/perfil`, enrutador | RF-01, RF-03, RF-07 |
| `src/features/auth/{session.ts,AccountMenu.tsx,LogoutDialog.tsx}` | Modificar | Cerrar en todos, «Perfil» en el menú, textos del diálogo | RF-06, RF-11, RF-14 |
| `docs/backend/`, `AGENTS.md`, `docs/ROADMAP.md` | Modificar | Copiar el contrato vigente y documentar | — |
| Backend: repositorios de tokens y sus pruebas | Modificar | Borrar las sesiones activas al cerrar todas | RF-11 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** los de `docs/backend/api-contract.md`; sin cambios.
- **Identificadores, relaciones y restricciones:** la favorita es la primera de `/me/families`.
- **Origen de los datos mostrados y transformaciones:** backend; la inicial sale del nombre del perfil.
- **Persistencia, consultas y actualizaciones:** solo los dos identificadores en `sessionStorage`.
- **Convivencia entre datos locales y remotos:** No aplica: sin modo sin conexión.
- **Compatibilidad y migraciones de datos existentes:** sin migración. Las sesiones cerradas antes de
  publicar siguen marcadas y podrían dar una última alarma de robo.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** contexto de React; `/perfil` dentro de `Layout`.
- **Conservación y restauración del estado:** RF-04 y RF-13; recargar cierra los formularios.
- **Ejecución, concurrencia y cancelación de operaciones:** una operación de cambio a la vez; una
  respuesta anterior a otra más reciente, o a un cambio propio, se descarta.
- **Errores, reintentos y prevención de duplicados:** «Reintentar» en familias y perfil; el contador
  falla en silencio; `IDENTITY.INVALID_CREDENTIALS`, `IDENTITY.WEAK_PASSWORD` y 429 junto al formulario.
- **Otras consideraciones web aplicables y su solución:** menús con teclado y Escape, la activa marcada
  con `aria-current`, contador en el nombre accesible y nombres largos recortados con texto completo.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- Ninguna dependencia nueva.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01 a CA-06, CA-12, CA-13 | Pruebas de componentes y de navegador nuevas | API simulada | Resultado de las pruebas |
| CA-07 a CA-10, CA-15 | Pruebas de componentes y de navegador; repaso con backend local | API simulada y local | Pruebas y repaso |
| CA-11 | Prueba de backend (cerrar todas, volver a entrar y presentar el token antiguo); navegador; app | Local y producción | Pruebas y comprobación de la persona |
| CA-14 | Prueba de componentes sobre el almacenamiento | API simulada | Resultado |

**Comprobaciones de regresión:** pruebas de `001` y `002`; reuso de un token rotado sigue revocando todo.

**Comandos verificados para compilar y ejecutar tests:** web `npm run lint`, `build`, `test`,
`test:e2e`; backend `npm test`, `test:integration`, `test:e2e`, `build`, `lint`.

**Pruebas en navegador:** Chrome y WebKit en local, Firefox y Edge en CI; 360 px y escritorio.

**Limitaciones del entorno:** lector de pantalla y la app en un teléfono; quedan a cargo de la persona.

<!-- Esta sección planifica la validación. Durante la implementación, registra
en TASKS.md o en el informe de validación acordado los resultados y evidencias
reales. Distingue pruebas ejecutadas, fallidas, no ejecutadas y bloqueadas.
Compilar o tener tests en verde no sustituye revisar los criterios de la spec. -->

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. Backend (rama `fix/logout-all-sessions`): arreglo, pruebas, PR y publicación.
2. Web (rama `feat/header-profile`): datos, cabecera y selector.
3. Web: «Perfil», nombre y contraseña.
4. Web: cerrar en todos los dispositivos, documentación y publicación.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** el cambio de enrutador puede afectar la navegación de `002`: sus
  pruebas deben seguir en verde. Las peticiones al volver a la pestaña no deben provocar dos
  renovaciones: se usa `session.request`, que ya las coordina.
- **Decisiones pendientes:** Ninguna.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

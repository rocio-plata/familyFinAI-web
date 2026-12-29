# PLAN: Autenticación y sesión

**SPEC de referencia:** `docs/features/002-auth/SPEC.md`
**Versión de la spec revisada:** aprobada el 2026-12-28 (sin commit todavía)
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
| Rotación de tokens | `familyFinAI-backend/src/platform/auth/tokens.ts` | Acceso de 15 min, renovación de 30 días; reutilizar una revocada revoca todas. Se amplía |
| Rutas de renovación y cierre | `src/platform/auth/auth.module.ts` | Contrato de la app; no cambia |
| Registro y acceso | `src/contexts/identity/infrastructure/http/identity.routes.ts` | Devuelven los tokens en el JSON; no cambia |
| Repositorio de tokens | `src/platform/auth/refresh-token.repository.ts` | Sin operación para borrar uno solo |
| Rutas y layout de la web | `src/app/` | Se protegen las secciones |

**Prueba de Render (2026-12-28):** con dos reglas de reescritura en el sitio estático, `/api/*` llega al
backend (`GET /health` 200 y `POST /auth/login` 401 con su código). Contra un servicio de pruebas con
la misma clase de regla pasaron `Set-Cookie` (dos, con sus atributos), `Cookie`, `Authorization`,
`PATCH` y `DELETE`, sin caché. No se probó el arranque en frío a través de la regla.

**Convenciones y patrón de referencia:** `AGENTS.md` de cada repositorio. El backend exige preguntar el
nombre de la rama, TDD, contratos actualizados y sus cinco comprobaciones.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

**Mismo origen.** La web llama a `/api/…` en su propia dirección y Render lo reenvía al backend. No
hace falta CORS.

**Rutas de sesión propias de la web** en el backend; las de la app no cambian:

| Ruta | Hace |
| --- | --- |
| `POST /auth/web/register` y `/login` | Como las actuales, con `remember`; la renovación va en una cookie y no en el JSON |
| `POST /auth/web/refresh` | Rota la credencial de la cookie y devuelve el acceso |
| `POST /auth/web/logout` | Borra **solo** esa credencial y la cookie |

- **Cookie:** `__Host-ff_refresh`, `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`. Con `remember` dura
  30 días; sin él es de sesión. El valor lleva la marca para conservar la elección al rotar.
- **Peticiones falsificadas:** además de `SameSite`, las rutas web exigen una cabecera propia
  (`X-FamilyFin-Web`), que otro origen no puede enviar sin CORS.
- **Acceso:** solo en memoria. Al cargar, la web pide una renovación para saber si hay sesión.
- **Varias pestañas:** las renovaciones se hacen de una en una con Web Locks; el inicio y el cierre se
  avisan con `BroadcastChannel`. No se guarda nada en el almacenamiento del navegador.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

<!-- Distingue lo que se reutiliza, modifica o crea. Las rutas nuevas son propuestas.
Señala impacto sobre modelos, contratos o componentes compartidos. -->

| Módulo | Existe / nuevo | Responsabilidad y cambios | Dependencias afectadas |
| --- | --- | --- | --- |
| Backend `src/platform/auth` | Existente | Rutas web, cookie y borrado de una credencial | Usa los casos de uso de identidad |
| Web `src/features/auth` | Nuevo | Sesión, cliente HTTP, formularios y protección de rutas | `src/shared` |

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| Backend `auth.module.ts` o `web-session.routes.ts` | Crear | Las cuatro rutas web y la cookie | RF-06, RF-09, RF-13 |
| Backend `tokens.ts` y los dos repositorios | Modificar | Borrar una sola credencial | RF-09 |
| Backend `docs/api-contract.md`, `openapi.yaml`, casos de uso | Modificar | Contrato nuevo | — |
| Web `features/auth/session.ts` | Crear | Estado, renovación única, pestañas y fin de sesión | RF-07, RF-08, RF-10, RF-11 |
| Web `features/auth/api.ts` | Crear | Peticiones, errores, espera y reintento tras 401 | RF-04, RF-12 |
| Web `features/auth/LoginPage.tsx`, `RegisterPage.tsx`, `validation.ts` | Crear | Formularios y reglas | RF-01, RF-02, RF-03, RF-06 |
| Web `app/App.tsx` | Modificar | Rutas `/iniciar-sesion` y `/crear-cuenta` y protección | RF-05 |
| Web `app/Header.tsx` | Modificar | Menú del avatar y confirmación | RF-09 |
| `render.yaml`, `vite.config.ts` | Modificar | Regla `/api/*` antes de `/*`; proxy en desarrollo | RF-13 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** registro y acceso reciben además `remember`; responden
  `userId`, `email`, `displayName` y `accessToken` (y `defaultFamilyId` al registrar). La renovación
  responde `userId` y `accessToken`. Errores y códigos, los actuales.
- **Identificadores, relaciones y restricciones:** la tabla `refresh_tokens` no cambia.
- **Origen de los datos mostrados y transformaciones:** backend.
- **Persistencia, consultas y actualizaciones:** solo la cookie, que la página no puede leer.
- **Convivencia entre datos locales y remotos:** no hay datos locales.
- **Compatibilidad y migraciones de datos existentes:** sin migraciones; las sesiones de la app siguen
  siendo válidas.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** `comprobando`, `sin sesión (motivo)`, `con sesión` y
  `sin conexión`. La dirección pedida se recuerda solo si es interna.
- **Conservación y restauración del estado:** por la renovación al cargar (CA-08).
- **Ejecución, concurrencia y cancelación de operaciones:** una renovación a la vez entre pestañas; un
  solo envío por formulario; tras un 401 se renueva y se reintenta una vez.
- **Errores, reintentos y prevención de duplicados:** `AUTH.INVALID_REFRESH_TOKEN` es sesión expirada y
  `AUTH.POSSIBLE_TOKEN_THEFT`, cierre por seguridad. Un fallo de red no cierra la sesión.
- **Otras consideraciones web aplicables y su solución:** aviso de arranque a los 5 s y fallo a los 90 s;
  campos con `autocomplete` para el gestor de contraseñas; el menú y el diálogo devuelven el foco.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- **Sin dependencias nuevas** en la web ni en el backend: la cookie se lee y escribe a mano.
- **Render:** la regla `/api/*` pasa a `render.yaml`. La regla temporal `/probe/*` se elimina ya.
- **Orden de publicación:** primero el backend y después la web.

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
| CA-01 | Test de componentes y Playwright con la API simulada | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-02 | Test de componentes; Playwright contra el backend local | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-03 | Playwright contra el backend local | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-04 | Unitario de las reglas y test de componentes | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-05 | Test de componentes | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-06 | Test de componentes | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-07 | Playwright | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-08 | Test de las cookies en el backend; prueba manual reiniciando el navegador | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-09 | Unitario de la renovación única; dos pestañas en Playwright contra el backend local | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-10 | Tests del backend y de componentes | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-11 | E2E del backend: otra credencial sigue válida; prueba manual con la app | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-12 | Playwright con dos pestañas | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-13 | Playwright revisando almacenamiento y cookies | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-14 | Unitario con reloj simulado; prueba manual tras 15 minutos sin uso | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-15 | Test de atributos en el backend y `document.cookie` en el navegador | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |
| CA-16 | Tests actuales del backend sin cambios y prueba con la app | Local y CI; lo manual, en producción con una cuenta de prueba | Resultado del test o de la prueba |

**Comprobaciones de regresión:** tests de la 001 (CA-02 a CA-08 pasan a necesitar sesión) y todos los del
backend.

**Comandos verificados para compilar y ejecutar tests:** web: `npm run lint`, `npm run build`, `npm test`,
`npm run test:e2e`. Backend: los cinco de su `AGENTS.md`.

**Pruebas en navegador:** los cuatro, y Safari a mano.

**Limitaciones del entorno:** el backend local en memoria permite probar sin base de datos, pero la CI de
la web no lo tiene: allí la API se simula. Los tests de integración del backend requieren
`DATABASE_URL`. Safari no admite cookies `Secure` en `http://localhost`, así que se prueba publicado.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. Backend (rama `feat/web-session`): borrar una credencial y rutas web, con TDD y contratos. Pull request
   y despliegue; comprobar que la app sigue igual.
2. Web (rama `feat/auth`): sesión y cliente HTTP, con tests.
3. Formularios y protección de rutas.
4. Menú del avatar, pestañas y aviso de arranque.
5. `render.yaml`, publicación y pruebas manuales.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:**
  - Un navegador configurado para «continuar donde lo dejaste» conserva las cookies de sesión: ahí CA-08
    sin marcar la casilla no se cumple. Se documenta.
  - Si la app cierra todas las sesiones y una pestaña web renueva después, el backend lo trata como
    robo y **cierra también las sesiones nuevas de la app**. Ya ocurre entre dos móviles; no se cambia
    aquí para no alterar el comportamiento de la app.
  - Si se pierde la respuesta de una renovación, la siguiente se trata como robo. También ocurre hoy.
    Al recargar la web es fácil provocarlo si el servidor está despertando, así que antes de renovar se
    le despierta con `GET /api/health` (2026-12-29). Queda el riesgo si la propia renovación tarda.
  - Si Render dejara de reenviar cookies, el acceso dejaría de funcionar: se comprueba al publicar.
- **Decisiones pendientes:** nombre de la rama del backend (propuesta: `feat/web-session`).

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

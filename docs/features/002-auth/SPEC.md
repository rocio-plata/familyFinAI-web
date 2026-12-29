# SPEC: Autenticación y sesión

**Estado:** Aprobada <!-- Borrador | En revisión | Aprobada -->

<!-- PARA LA PERSONA
Copia esta plantilla como SPEC.md en una carpeta de la funcionalidad.
Pide al agente que la complete contigo usando WEB_GUIDELINES.md.
SPEC.md define qué debe cumplirse; PLAN.md desarrolla cómo implementarlo;
TASKS.md organiza los pasos de ejecución.
-->

<!-- PARA EL AGENTE
- Lee las instrucciones del proyecto y WEB_GUIDELINES.md. Inspecciona el
  repositorio para comprobar el comportamiento actual. Si falta la guía, pide su ubicación.
- Completa esta spec con la persona: investiga lo comprobable y consulta las
  decisiones pendientes. Haz pocas preguntas por vez y actualiza las respuestas.
- No inventes requisitos ni exclusiones. Distingue propuestas de decisiones
  confirmadas y marca como PENDIENTE lo que aún no esté resuelto.
- Aplica las consideraciones web relevantes sin ampliar el alcance automáticamente.
- No incluyas diseño de clases, tablas, componentes, archivos o algoritmos:
  esos detalles pertenecen a PLAN.md. Sí registra restricciones explícitas del pedido.
- Mantén el documento breve y proporcional a la funcionalidad. Conserva los comentarios.
- Un documento completo no está aprobado automáticamente. Solicita aprobación
  antes de marcarlo como Aprobada. No implementes durante esta etapa.
-->

## Qué construimos y para quién

<!-- Qué necesidad resolvemos, quién tiene esa necesidad y qué podrá hacer.
Describe el objetivo en lenguaje de producto. -->

Cualquier persona que use FamilyFin AI necesita entrar en la web con la misma cuenta que usa en la
app, o crear una, para ver y gestionar las finanzas de sus familias. Esta funcionalidad permite
registrarse, iniciar sesión, permanecer conectada de forma segura y cerrar sesión.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

La web (001) muestra sus secciones a cualquiera, con datos de ejemplo y sin cuentas. La app ya
resuelve el acceso (`003-auth` de la app): es la referencia de comportamiento. El backend ofrece
registro, inicio de sesión, renovación y cierre; cerrar sesión cierra la de todos los dispositivos (la web
necesita cerrar solo la suya), y
reutilizar una renovación ya usada cierra todas las sesiones del usuario.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

- **RF-01:** Sin sesión, la web muestra «Iniciar sesión» (email y contraseña) con acceso a «Crear
  cuenta». Las contraseñas están ocultas y se pueden mostrar.
- **RF-02:** «Crear cuenta» pide nombre visible, email, contraseña y repetirla. Al terminar se entra
  directamente, con la familia personal creada.
- **RF-03:** Los campos se validan antes de enviar: error al salir del campo y todos al enviar; con
  errores no se envía nada.
- **RF-04:** Los rechazos se muestran sin códigos técnicos: «Correo o contraseña incorrectos.» sin
  indicar cuál; con un email ya registrado, «No pudimos crear la cuenta con esos datos. Si ya tienes una
  cuenta, inicia sesión.»; cualquier otro, mensaje genérico con «Reintentar».
- **RF-05:** Sin sesión no se ve ninguna sección. Al abrir la dirección de una, se pide iniciar sesión
  y después se muestra esa sección. Con sesión, las pantallas de acceso llevan a Inicio.
- **RF-06:** «Iniciar sesión» y «Crear cuenta» tienen la casilla «Mantener sesión iniciada», marcada.
  Marcada, la sesión se conserva al recargar, cerrar la pestaña o reiniciar el navegador; sin marcar,
  se conserva al recargar y termina al cerrar el navegador.
- **RF-07:** La sesión se renueva sola cuando caduca el acceso, también con varias pestañas abiertas,
  sin que eso cierre la sesión.
- **RF-08:** Si el backend invalida la sesión, se muestra el acceso con «Tu sesión expiró. Inicia
  sesión de nuevo.» o «Cerramos tu sesión por seguridad. Inicia sesión de nuevo.», según el caso.
- **RF-09:** El avatar de la cabecera abre un menú con «Cerrar sesión», con confirmación. Cierra solo
  la sesión de este navegador: la app y otros navegadores siguen conectados.
- **RF-10:** Iniciar o cerrar sesión en una pestaña se refleja en las demás.
- **RF-11:** Al terminar la sesión no queda en el navegador ningún dato de la persona.
- **RF-12:** Si el backend tarda en responder porque estaba suspendido, se avisa de que puede tardar
  alrededor de un minuto, sin darlo por fallido antes.
- **RF-13:** La credencial que mantiene la sesión no puede ser leída por el código de la página.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

- Recuperación de contraseña, verificación del email, acceso con Google u otros y biometría (igual
  que la app).
- Perfil, cambio de nombre y de contraseña (funcionalidad 3).
- Familias y datos reales en la cabecera y las secciones (funcionalidad 3 en adelante).

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. La persona abre la web sin sesión y ve «Iniciar sesión».
2. Entra con su cuenta, o crea una, y llega a Inicio o a la sección que había abierto.
3. En visitas posteriores entra directamente.
4. Para salir, abre el menú del avatar, elige «Cerrar sesión» y confirma.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Nombre visible: de 1 a 60 caracteres, sin espacios sobrantes.
- Email: obligatorio y con formato válido; no distingue mayúsculas.
- Contraseña: en el registro, 8 caracteres o más; al entrar, solo no vacía. No se recorta.
- El acceso dura 15 minutos y la sesión se puede renovar durante 30 días desde la última renovación.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | El botón muestra progreso y no admite envíos repetidos. |
| Sin datos | Sin sesión: acceso con campos vacíos. |
| Entrada inválida | Errores por campo (RF-03) y foco en el primero. |
| Error o espera excesiva | Mensaje con «Reintentar», conservando lo escrito (RF-04, RF-12). |
| Sin conexión o conexión interrumpida | «Sin conexión. Revisa tu red e inténtalo de nuevo.» Una renovación que falla por red no cierra la sesión. |
| Cancelar o volver atrás | Tras entrar, atrás no vuelve a las pantallas de acceso. |
| Cambiar de pestaña y regresar | Refleja el estado actual de la sesión (RF-10). |
| Recargar la página | Con sesión se mantiene la sección; sin sesión, los campos quedan vacíos. |
| Abrir en otra pestaña o desde un enlace directo | RF-05. |
| Otros puntos aplicables de la guía | Envío con Enter, gestor de contraseñas del navegador, uso con teclado y lector de pantalla, y contraseñas y credenciales fuera de direcciones, registros y mensajes. |

**Puntos de la guía no aplicables y motivo:** formatos de moneda y listas grandes: no hay datos.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- Mismas cuentas y reglas que la app.
- El backend se puede cambiar para RF-09 y RF-13, sin romper la app: su acceso, renovación y cierre
  de sesión siguen funcionando igual.
- La web se publica en Render como sitio estático; el repositorio es público.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Sin sesión, al abrir la web veo «Iniciar sesión» con campos vacíos y acceso a «Crear cuenta».
- **CA-02 · RF-01:** Con una cuenta existente, al entrar veo Inicio.
- **CA-03 · RF-02:** Con un email nuevo y datos válidos, al registrarme veo Inicio y existe mi familia personal.
- **CA-04 · RF-03:** Con cada dato inválido veo su error, no se envía nada y desaparece al corregirlo.
- **CA-05 · RF-04:** Con contraseña errónea o email inexistente veo el mismo mensaje.
- **CA-06 · RF-04:** Con un email ya registrado veo el mensaje neutro y el email no se marca.
- **CA-07 · RF-05:** Al abrir `/reportes` sin sesión se pide entrar y después veo Reportes.
- **CA-08 · RF-06:** Con la casilla marcada, tras reiniciar el navegador sigo dentro; sin marcar, al
  reiniciarlo se me pide entrar, pero al recargar no.
- **CA-09 · RF-07:** Con el acceso caducado y dos pestañas, ambas siguen funcionando y la sesión de la app no se cierra.
- **CA-10 · RF-08:** Si la sesión expiró o se revocó, veo el acceso con el mensaje correspondiente.
- **CA-11 · RF-09:** Al confirmar «Cerrar sesión» veo el acceso, atrás no muestra las secciones y la
  app sigue con su sesión.
- **CA-12 · RF-10:** Al cerrar sesión en una pestaña, las demás muestran el acceso.
- **CA-13 · RF-11:** Tras cerrar sesión no queda en el navegador ningún dato mío.
- **CA-14 · RF-12:** Con el backend suspendido veo el aviso y el acceso termina bien sin recargar.
- **CA-15 · RF-13:** Con sesión iniciada, el código ejecutado en la página no puede obtener la
  credencial que la mantiene.
- **CA-16 · RF-09, RF-13:** Tras los cambios del backend, en la app se puede iniciar, renovar y cerrar
  sesión como antes.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Abrir sin sesión | Según CA-01 |
| CA-02 | Entrar con una cuenta de prueba | Según CA-02 |
| CA-03 | Registrar un email nuevo | Según CA-03 |
| CA-04 | Probar cada dato inválido | Según CA-04 |
| CA-05 | Probar ambos casos | Según CA-05 |
| CA-06 | Registrar un email repetido | Según CA-06 |
| CA-07 | Abrir la dirección y entrar | Según CA-07 |
| CA-08 | Probar con la casilla marcada y sin marcar, recargando y reiniciando | Según CA-08 |
| CA-09 | Esperar la caducidad con dos pestañas y la app | Según CA-09 |
| CA-10 | Caducar o revocar la sesión | Según CA-10 |
| CA-11 | Cerrar sesión con la app conectada y pulsar atrás | Según CA-11 |
| CA-12 | Dos pestañas abiertas | Según CA-12 |
| CA-13 | Revisar el almacenamiento del navegador | Según CA-13 |
| CA-14 | Probar tras 15 minutos sin uso | Según CA-14 |
| CA-15 | Intentar leer la credencial desde la consola del navegador | No se puede obtener |
| CA-16 | Tests del backend y prueba con la app | La app funciona como antes |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna.

- Resuelto (2026-12-28): «Cerrar sesión» en un menú del avatar, aunque en la 001 el avatar no hacía
  nada; cierra solo este navegador; casilla «Mantener sesión iniciada», marcada; se aceptan los cambios
  del backend para que la credencial no sea legible desde la página.
- Resuelto (2026-12-29): al abrir la web no se distingue una sesión expirada de no haber entrado, así
  que en ese caso el acceso no muestra mensaje. El de expiración (RF-08, CA-10) aparece cuando ocurre
  con la web en uso; el de seguridad, en ambos casos.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

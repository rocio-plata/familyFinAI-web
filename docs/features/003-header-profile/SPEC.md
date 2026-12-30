# SPEC: Cabecera, familia activa y perfil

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

Quienes usan la web necesitan ver y cambiar qué familia están consultando, saber si tienen
notificaciones y gestionar su cuenta: ver nombre y correo, cambiar nombre y contraseña y cerrar
sesión. Con esta funcionalidad la cabecera muestra datos reales y existe la pantalla «Perfil».

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

La cabecera muestra datos de ejemplo («Familia Ejemplo», «Propietario», «A»); el selector y la campana
no hacen nada, y el avatar abre un menú con «Cerrar sesión» (002), que debe conservarse. La referencia
es la app: `002-main-header` y `011-profile`. El backend ya ofrece familias, contador de
notificaciones, perfil, cambio de nombre y de contraseña.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

- **RF-01:** La cabecera muestra la familia activa con su nombre y el rol («Propietario» o
  «Integrante»). Al entrar es la favorita: la primera de la lista de la persona.
- **RF-02:** El selector muestra todas sus familias, en su orden, con nombre y rol y la activa marcada.
  Se abre también con una sola. Elegir una la activa y cierra la lista.
- **RF-03:** Cada sección muestra su título seguido del nombre de la familia activa.
- **RF-04:** La familia activa se conserva al recargar la pestaña; una pestaña nueva empieza en la
  favorita.
- **RF-05:** La campana muestra el número de notificaciones sin leer cuando es mayor que 0. Al
  pulsarla se indica que por ahora las notificaciones se revisan en la app.
- **RF-06:** El avatar muestra la inicial del nombre y abre un menú con «Perfil» y «Cerrar sesión».
- **RF-07:** «Perfil» tiene dirección propia, se ve dentro de la web (con menú y cabecera) y muestra
  nombre visible y correo, «Editar nombre», «Cambiar contraseña» y «Cerrar sesión».
- **RF-08:** Editar el nombre actualiza «Perfil» y la inicial de la cabecera. Guardar sin cambios no
  envía nada.
- **RF-09:** Cambiar la contraseña pide la actual, la nueva y su repetición. Al guardar se muestra
  «Contraseña actualizada.» y la sesión sigue iniciada; las de otros dispositivos tampoco se cierran.
- **RF-10:** Con la contraseña actual incorrecta se muestra «La contraseña actual no es correcta.» en
  ese campo, se conserva lo escrito y la sesión no se cierra.
- **RF-11:** «Perfil» ofrece además «Cerrar sesión en todos los dispositivos», con confirmación.
  Cierra también la de la app. Después se puede volver a entrar sin que un dispositivo antiguo cierre
  la sesión nueva.
- **RF-15:** Si la contraseña nueva es muy común se indica en su campo; tras demasiados intentos con la
  actual incorrecta se pide esperar, sin cerrar la sesión.
- **RF-12:** Sin familias, la cabecera lo indica y se explica que se puede crear una o aceptar una
  invitación desde la app, hasta que la web lo permita.
- **RF-13:** Los datos se vuelven a consultar al volver a la pestaña y al recuperar la conexión. Si la
  activa ya no existe, se pasa a la favorita y se avisa.
- **RF-14:** Al terminar la sesión no queda ningún dato de la persona en el navegador.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

- Crear y reordenar familias, miembros, invitaciones y su gestión (funcionalidad 8).
- Lista de notificaciones (funcionalidad 9).
- Uso sin conexión, datos guardados e icono de cambios locales (acordado en el roadmap).
- Cambiar el correo, recuperar la contraseña, eliminar la cuenta y foto de perfil (igual que la app).

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. La persona entra y ve en la cabecera su familia favorita, el contador y su inicial.
2. Abre el selector y elige otra familia; cabecera y sección cambian.
3. Desde el avatar abre «Perfil», edita su nombre o su contraseña, o cierra sesión.
4. Cancelar o ir atrás en un formulario con cambios pide confirmar el descarte.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Nombre visible: de 1 a 60 caracteres sin espacios sobrantes; no se puede escribir más.
- Contraseña actual: obligatoria. Nueva: de 8 a 128 caracteres, sin recortar y que no sea muy común. La repetición debe coincidir.
- Cada campo muestra su error al salir de él y todos al guardar; con errores no se envía nada.
- El correo no se puede editar ni se guarda en el navegador.
- El rol lo decide el backend; el nombre visible es el que ven los demás miembros.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Familia y perfil muestran que están cargando. Una sola operación de cambio a la vez, sin envíos repetidos. |
| Sin datos | RF-12; sin contador si es 0. |
| Entrada inválida | Errores por campo; los rechazos del backend, junto a su campo. |
| Error o espera excesiva | Si fallan las familias, error con «Reintentar». Si falla el contador o el perfil, no bloquea la cabecera. |
| Sin conexión o conexión interrumpida | No se envía nada, se avisa y se conserva lo escrito. |
| Cancelar o volver atrás | Atrás y Escape cierran el selector; formularios según el flujo. |
| Cambiar de pestaña y regresar | RF-13; lo escrito se conserva. |
| Recargar la página | Se mantienen sección y familia (RF-04); los formularios quedan cerrados. |
| Abrir en otra pestaña o desde un enlace directo | `/perfil` pide sesión y después se muestra. |
| Otros puntos aplicables de la guía | Teclado y lector de pantalla (la activa y el contador se anuncian), 360 px, tema claro y oscuro, nombres largos sin romper la cabecera. |

**Puntos de la guía no aplicables y motivo:** monedas y listas grandes: no hay.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- Mismos datos y reglas que la app. El único cambio de backend es el que exige RF-11: un token de una
  sesión ya cerrada se rechaza sin tratarlo como un robo.
- El repositorio es público.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Con varias familias, al entrar veo nombre y rol de la primera.
- **CA-02 · RF-02:** Al abrir el selector veo todas, con la activa marcada; al elegir otra, la cabecera cambia.
- **CA-03 · RF-03:** Al cambiar de familia o de sección, el título muestra la familia activa.
- **CA-04 · RF-04:** Tras recargar sigue la elegida; en una pestaña nueva, la favorita.
- **CA-05 · RF-05:** Con 3 sin leer la campana muestra 3; con 0 no muestra número.
- **CA-06 · RF-06:** El avatar muestra la inicial y el menú ofrece «Perfil» y «Cerrar sesión».
- **CA-07 · RF-07:** En `/perfil` veo mi nombre y correo; sin sesión, primero se pide entrar.
- **CA-08 · RF-08:** Al guardar un nombre nuevo cambian «Perfil» y la inicial; sin cambios no se envía nada.
- **CA-09 · RF-09:** Tras cambiar la contraseña sigo dentro y solo la nueva permite entrar.
- **CA-10 · RF-10:** Con la actual incorrecta veo el mensaje en su campo y sigo dentro.
- **CA-11 · RF-11:** Al confirmar el cierre en todos, la web muestra el acceso y la app pierde la sesión en su siguiente consulta. Si vuelvo a
  entrar en la web y después abro la app, la web sigue dentro.
- **CA-15 · RF-15:** Con una contraseña nueva muy común, o tras 5 intentos con la actual incorrecta, veo
  el aviso correspondiente y sigo dentro.
- **CA-12 · RF-12:** Sin familias veo la explicación y puedo abrir «Perfil».
- **CA-13 · RF-13:** Un cambio hecho en la app se ve al volver a la pestaña; si ya no soy miembro, paso a la favorita con aviso.
- **CA-14 · RF-14:** Tras cerrar sesión no queda en el navegador ningún dato mío.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Entrar con una cuenta con dos familias | Según CA-01 |
| CA-02 | Abrir y elegir en el selector | Según CA-02 |
| CA-03 | Recorrer secciones | Según CA-03 |
| CA-04 | Recargar y abrir otra pestaña | Según CA-04 |
| CA-05 | Con y sin notificaciones | Según CA-05 |
| CA-06 | Abrir el menú | Según CA-06 |
| CA-07 | Abrir la dirección con y sin sesión | Según CA-07 |
| CA-08 | Editar el nombre | Según CA-08 |
| CA-09 | Cambiar la contraseña y volver a entrar | Según CA-09 |
| CA-10 | Escribir mal la actual | Según CA-10 |
| CA-11 | Cerrar en todos con la app conectada | Según CA-11 |
| CA-12 | Cuenta sin familias | Según CA-12 |
| CA-15 | En local, contraseña común y 5 intentos fallidos | Según CA-15 |
| CA-13 | Cambiar datos en la app | Según CA-13 |
| CA-14 | Revisar el almacenamiento | Según CA-14 |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna.

- Resuelto (2026-12-29): se incluye el cambio de backend de RF-11; SPEC aprobada.

- Resuelto (2026-12-29): la familia activa se conserva al recargar la pestaña; «Perfil» es una página
  propia con menú y cabecera; se añade «Cerrar sesión en todos los dispositivos»; la campana muestra
  el contador y remite a la app.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

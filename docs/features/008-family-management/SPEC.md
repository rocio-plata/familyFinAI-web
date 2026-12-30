# SPEC: Gestión de familias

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

Compartir la economía con otras personas desde la web, igual que en la app (009): crear y ordenar
familias, ver quién pertenece a la activa, invitar, responder invitaciones, cambiar roles, quitar
miembros, salir, elegir la moneda y el medio de pago predeterminado propio.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

El selector de la cabecera solo cambia de familia. La campana muestra el número de notificaciones y
remite a la app. Sin familias, se explica que se crean o aceptan desde la app. «Movimientos» ya usa
los miembros para decir quién registró. Se conservan la familia activa por pestaña y la favorita al
entrar (003).

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

**Selector y creación**

- **RF-01:** El selector se abre también con una sola familia; muestra nombre, rol y número de
  miembros de cada una, y ofrece «Crear familia» y «Mi familia».
- **RF-02:** Con dos o más, se pueden subir y bajar. La primera es la favorita; reordenar no cambia
  la activa.
- **RF-03:** Al crear una familia (solo el nombre) queda activa y se abre su «Mi familia».

**Mi familia**

- **RF-04:** Muestra nombre, moneda y miembros con su rol, «Tú» en el propio, y qué puede hacer cada
  rol. El Propietario ve además los correos; el Integrante, nunca.
- **RF-05:** El Propietario cambia el rol de cualquier miembro, incluido el suyo, y quita a otros,
  con confirmación. Siempre queda al menos un Propietario.
- **RF-06:** Cualquier miembro puede salir, con confirmación. No si es su única familia o su único
  Propietario: se explica el motivo.
- **RF-07:** El Propietario cambia la moneda (CLP, USD o EUR) mientras no haya movimientos ni
  presupuestos; si está bloqueada, se dice por qué.
- **RF-08:** Cada persona ve y cambia su medio de pago predeterminado, entre los activos.

**Invitaciones**

- **RF-09:** El Propietario invita por correo como Integrante o Propietario. Se avisa de que no se
  envía ningún correo y de que vence a los 7 días.
- **RF-10:** El Propietario ve las enviadas pendientes, revoca las vigentes y, en las vencidas,
  vuelve a invitar o las quita.
- **RF-11:** La campana abre «Invitaciones», con las recibidas: familia, quién invita, rol y
  vencimiento. Se aceptan o se rechazan (con confirmación); al aceptar se ofrece cambiar a ella.

**Reglas comunes**

- **RF-12:** Si el backend rechaza por rol o ya no se pertenece a la familia, se avisa y se actualiza.
- **RF-13:** Sin familias, se ofrece «Crear familia» y «Ver invitaciones».
- **RF-14:** Los cambios hechos por otros se ven al volver a la pestaña o recuperar la conexión.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

Acordado:

- Renombrar o eliminar una familia (el backend no lo ofrece).
- Enviar avisos de invitación por correo, o unirse con un enlace o código.
- Ver o cambiar el medio predeterminado de otros miembros.
- Las demás notificaciones, como las respuestas a mis invitaciones (009 de la web).
- Ordenar arrastrando.

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. Abro el selector y creo una familia; veo «Mi familia» y la invito a otra persona.
2. Esa persona entra, pulsa la campana y acepta; puede cambiar a la familia.
3. En «Mi familia» gestiono miembros, moneda y mi medio predeterminado, o salgo.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Nombre de familia: de 1 a 60 caracteres, sin espacios al borde ni emojis, y distinto del de mis
  otras familias.
- Correo: obligatorio, con formato válido, hasta 255 caracteres. No se invita a quien ya tiene una
  invitación vigente o ya es miembro.
- Miembros: primero yo, luego Propietarios e Integrantes, por nombre.
- Los correos no se guardan en el navegador.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Indicador de carga. Un cambio a la vez, sin envíos repetidos. |
| Sin datos | Sin invitaciones, se dice. Sin familias, RF-13. |
| Entrada inválida | Error junto al campo, también los del backend. |
| Error o espera excesiva | «Reintentar». Si un alta no responde, se comprueba antes de repetirla. |
| Sin conexión o conexión interrumpida | No se cambia nada, se avisa y se conserva lo escrito. |
| Cancelar o volver atrás | Atrás y Escape cierran, con confirmación si hay cambios. |
| Cambiar de pestaña y regresar | Se actualizan los datos y se conserva lo escrito. |
| Recargar la página | Se conserva la página; los formularios se cierran. |
| Abrir en otra pestaña o desde un enlace directo | Pide sesión y muestra la página de la familia activa. |
| Otros puntos aplicables de la guía | Teclado y lector de pantalla, 360 px, tema claro y oscuro, nombres y correos largos. |

**Puntos de la guía no aplicables y motivo:** ninguno.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- Mismos datos y reglas que la app.
- Los cambios del backend que hagan falta se aprueban aparte.
- El repositorio es público.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Abro el selector con una sola familia y veo sus datos y opciones.
- **CA-02 · RF-02:** Reordeno y la primera es la que se abre en una pestaña nueva.
- **CA-03 · RF-03:** Creo una familia y queda activa.
- **CA-04 · RF-04:** Solo el Propietario ve los correos.
- **CA-05 · RF-05:** Cambio roles y quito miembros; no puedo dejarla sin Propietario.
- **CA-06 · RF-06:** Salgo de una familia; si no puedo, veo el motivo.
- **CA-07 · RF-07:** Cambio la moneda o veo por qué está bloqueada.
- **CA-08 · RF-08:** Cambio mi medio predeterminado.
- **CA-09 · RF-09:** Invito a un correo y se me avisa de que no se envía nada.
- **CA-10 · RF-10:** Veo, revoco y repito invitaciones enviadas.
- **CA-11 · RF-11:** Acepto y rechazo invitaciones desde la campana.
- **CA-12 · RF-12:** Si me quitan o cambian el rol, la web lo refleja con aviso.
- **CA-13 · RF-13:** Sin familias puedo crear una o ver invitaciones.
- **CA-14 · RF-14:** Un cambio hecho en la app aparece al volver.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Cuenta con una familia | Según CA-01 |
| CA-02 | Dos familias, pestaña nueva | Según CA-02 |
| CA-03 | Crear desde el selector | Según CA-03 |
| CA-04 | Entrar como Propietario y como Integrante | Según CA-04 |
| CA-05 | Familia con dos cuentas | Según CA-05 |
| CA-06 | Único y varios Propietarios | Según CA-06 |
| CA-07 | Familia sin movimientos y con ellos | Según CA-07 |
| CA-08 | Medios activos y archivados | Según CA-08 |
| CA-09 | Correo nuevo, repetido y de un miembro | Según CA-09 |
| CA-10 | Invitaciones vigentes y vencidas | Según CA-10 |
| CA-11 | Segunda cuenta invitada | Según CA-11 |
| CA-12 | Quitar o cambiar el rol desde otra cuenta | Según CA-12 |
| CA-13 | Cuenta sin familias | Según CA-13 |
| CA-14 | Cambiar algo en la app | Según CA-14 |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna. Aprobada el 2026-12-30 con estas decisiones:

- **P-01:** Las invitaciones recibidas entran aquí, desde la campana; sin ellas no se puede probar el
  alta de miembros desde la web. La 009 añade el resto de notificaciones.
- **P-02:** «Mi familia» tiene dirección propia y aparece en el menú lateral, además del selector.
- **P-03:** Para ordenar, botones de subir y bajar, sin arrastre.
- **P-04:** Las exclusiones de «Fuera de alcance».

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

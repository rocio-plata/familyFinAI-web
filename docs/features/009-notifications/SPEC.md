# SPEC: Notificaciones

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

Que la campana de la web muestre lo mismo que la de la app (012): las invitaciones que recibo, para
responderlas, y cómo respondieron las personas que invité, distinguiendo lo leído de lo nuevo.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

La campana muestra el número de no leídas y abre «Invitaciones» (008 RF-11), donde se aceptan o
rechazan las recibidas. Las respuestas a mis invitaciones solo se ven en la app, así que el número
puede incluir avisos que la web no muestra. Se conserva todo lo de aceptar y rechazar de la 008.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

- **RF-01:** La campana abre «Notificaciones», también sin familias. Sustituye a «Invitaciones».
- **RF-02:** Lista de la más reciente a la más antigua, con texto, cuándo ocurrió y si está leída,
  sin depender solo del color.
- **RF-03:** Una invitación recibida muestra familia, quién invita, rol y vencimiento, con «Aceptar»
  y «Rechazar» como en la 008. Ya respondida, revocada o vencida, lo indica y no ofrece acciones.
- **RF-04:** Quien invitó ve que la persona aceptó o rechazó, sin acciones.
- **RF-05:** Una respuesta pasa a leída al pulsarla, o con «Marcar todas como leídas». Una invitación
  pendiente sigue sin leer hasta que se responde, vence o se revoca.
- **RF-06:** La campana muestra el número de no leídas y lo actualiza al leer o responder.
- **RF-07:** Se muestran 20 y «Cargar más» trae las siguientes.
- **RF-08:** La lista y el número se actualizan al volver a la pestaña y al recuperar la conexión.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

Acordado, como en la app:

- Avisos del navegador, push o correo.
- Otros eventos: cambios de rol, expulsiones, movimientos, presupuestos o recordatorios.
- Borrar o descartar notificaciones, y silenciar tipos.
- Ir a «Mi familia» al pulsar una respuesta.

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. Alguien responde mi invitación y la campana muestra un número.
2. La pulso, veo la respuesta y la marco como leída.
3. Si tengo una invitación, la acepto o rechazo; al aceptar puedo cambiar a esa familia.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Tipos: invitación recibida, aceptada y rechazada. Un tipo desconocido no se muestra.
- La respuesta solo la ve quien creó la invitación.
- Se muestran nombres visibles, nunca correos.
- El backend conserva 90 días. El estado de lectura es de la cuenta, compartido con la app.
- No se guarda nada en el navegador.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Indicador la primera vez; al actualizar se conserva la lista. Una respuesta a la vez. |
| Sin datos | «No tienes notificaciones», sin número en la campana. |
| Entrada inválida | No aplica: no hay campos. |
| Error o espera excesiva | «Reintentar»; si ya había lista, se conserva. Si no se puede marcar como leída, se dice. |
| Sin conexión o conexión interrumpida | No se cambia nada y se avisa. Al volver se actualiza. |
| Cancelar o volver atrás | Atrás vuelve a la sección anterior; cancelar el rechazo no cambia nada. |
| Cambiar de pestaña y regresar | Se actualizan lista y número. |
| Recargar la página | Se conserva la página y se vuelve a pedir la primera tanda. |
| Abrir en otra pestaña o desde un enlace directo | Pide sesión y muestra «Notificaciones». |
| Otros puntos aplicables de la guía | Teclado y lector de pantalla, 360 px, tema claro y oscuro, nombres largos. |

**Puntos de la guía no aplicables y motivo:** entrada de formularios; no hay campos.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- Mismos datos y reglas que la app.
- El backend ya ofrece lo necesario; un cambio se aprobaría aparte.
- El repositorio es público.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Pulso la campana y veo «Notificaciones», con o sin familias.
- **CA-02 · RF-02:** Están en orden y distingo las leídas.
- **CA-03 · RF-03:** Acepto o rechazo; una ya resuelta no ofrece acciones.
- **CA-04 · RF-04:** Veo quién aceptó o rechazó mi invitación.
- **CA-05 · RF-05:** Marco una respuesta, o todas, como leídas.
- **CA-06 · RF-06:** El número de la campana coincide con lo pendiente.
- **CA-07 · RF-07:** Con más de 20 puedo cargar las siguientes.
- **CA-08 · RF-08:** Lo nuevo y lo leído en la app aparecen al volver.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Cuenta con y sin familias | Según CA-01 |
| CA-02 | Varias, leídas y sin leer | Según CA-02 |
| CA-03 | Invitación vigente, revocada y vencida | Según CA-03 |
| CA-04 | Dos cuentas: aceptar y rechazar | Según CA-04 |
| CA-05 | Pulsar una y usar «todas» | Según CA-05 |
| CA-06 | Antes y después de leer y responder | Según CA-06 |
| CA-07 | Más de 20 | Según CA-07 |
| CA-08 | Leer en la app y volver a la web | Según CA-08 |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna. Aprobada el 2026-12-30 con estas decisiones:

- **P-01:** La página pasa a ser `/notificaciones`; `/invitaciones` lleva a ella.
- **P-02:** Se entra por la campana, sin entrada en el menú lateral.
- **P-03:** «Cargar más» en lugar de cargar al desplazarse.
- **P-04:** Las exclusiones de «Fuera de alcance».

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

# SPEC: Asistente y destacados del mes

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

Para saber cómo va el mes hoy hay que recorrer «Inicio», «Presupuestos» y «Reportes» y sacar las
conclusiones a mano. Cualquier miembro de la familia activa tendrá en «IA» dos cosas, como en la app
(018):

- **Lo destacado del mes:** unas pocas frases con lo más relevante, calculadas en el navegador, sin
  IA ni cuota.
- **El Asistente:** un chat para preguntar con sus palabras («¿cuánto gastamos en comida los últimos
  tres meses?») y recibir una respuesta con las cifras en las que se apoya.

El Asistente **solo consulta**: no registra, edita ni borra nada.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

«IA» permite registrar por texto o boleta y ver las pendientes (012). No hay forma de preguntar
sobre los datos ni de ver hallazgos del mes. «Inicio», «Presupuestos» y «Reportes» calculan sus
cifras en el navegador. El backend ya responde preguntas (hasta 500 caracteres, con hasta 10 turnos
anteriores y 4.000 caracteres en total), calcula él las cifras, no guarda conversaciones y descuenta
la misma cuota diaria que las sugerencias. Todo lo de «IA» se conserva.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

**Lo destacado del mes**

- **RF-01:** «IA» muestra «Lo destacado del mes» del mes en curso de la familia activa, sin llamar
  a la IA ni gastar cuota.
- **RF-02:** Tipos de hallazgo:
  - **Presupuestos:** excedidos y cerca (desde el 80 %), con lo excedido o lo que queda.
  - **Gasto e ingreso del mes**, comparados con el anterior como en «Inicio».
  - **Variación por categoría** de gasto: al menos un 20 % y una diferencia mayor que el 5 % del
    gasto total del mes anterior al mismo día.
  - **Mayor gasto del mes**, con concepto, categoría, día y monto; al pulsarlo se abre.
- **RF-03:** Como máximo 5, en este orden: presupuestos excedidos, presupuestos cerca, totales,
  variaciones (de mayor a menor diferencia) y mayor gasto. Lo favorable o desfavorable no se indica
  solo con color.
- **RF-04:** Sin nada que destacar se dice «Aún no hay nada destacado este mes».

**Asistente**

- **RF-05:** «IA» tiene un acceso «Preguntar al Asistente» que abre el chat de la familia activa, con
  dirección propia y una forma de volver a «IA».
- **RF-06:** Se envía una pregunta de 1 a 500 caracteres, con contador; se ve en la conversación con
  un indicador de espera, y solo hay una en curso.
- **RF-07:** La respuesta muestra su texto y, debajo, sus cifras: etiqueta, monto y, si vienen,
  porcentaje y límite del presupuesto.
- **RF-08:** Cada pregunta lleva los turnos anteriores más recientes que quepan, para poder seguir
  preguntando («¿y el mes pasado?»).
- **RF-09:** Se ve la cuota restante, se actualiza con cada respuesta y sin cuota no se puede enviar.
- **RF-10:** La conversación solo vive en la página (P-02).
- **RF-11:** Vacío, el chat explica qué se puede preguntar y ofrece cuatro ejemplos: «¿Cuánto
  gastamos este mes?», «¿En qué categoría gastamos más?», «¿Cómo van los presupuestos?» y «¿Dónde
  podemos gastar menos?». Pulsar uno lo escribe en el campo, sin enviarlo.
- **RF-12:** Se avisa de que las preguntas se envían a un servicio externo de IA.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

Acordado:

- Que el Asistente registre, edite o borre.
- Guardar conversaciones o recuperarlas al volver otro día.
- Destacados de otros meses.
- Pulsar las cifras de una respuesta para abrir algo.
- Dictado por voz (acordado en el ROADMAP).
- Propuestas accionables y proyección de presupuestos (014).

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. En «IA» la persona ve lo destacado, el acceso al Asistente y, como hasta ahora, el registro con
   IA y las pendientes.
2. Entra al Asistente, escribe o elige un ejemplo y envía.
3. Lee la respuesta con sus cifras y puede seguir preguntando.
4. Vuelve a «IA».

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Las cifras de los destacados coinciden con «Inicio» y «Presupuestos»: mismo mes, misma moneda,
  del día 1 a hoy en la comparación; las transferencias cuentan como ahí.
- Mayor gasto con empate: el registrado más tarde.
- Las cifras del chat las da el backend y la web no las recalcula.
- Cada respuesta gasta 1 de la cuota, también la que explica que no puede responder; un error no
  gasta.
- Las preguntas fallidas no forman parte del contexto.
- Cualquier miembro puede usar ambas cosas.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Los destacados cargan sin bloquear el resto de «IA». En el chat, indicador y envío bloqueado. |
| Sin datos | Frase de RF-04; chat vacío con la explicación y los ejemplos. |
| Entrada inválida | Pregunta vacía o de más de 500: no se envía y se ve el motivo. |
| Error o espera excesiva | Si fallan los destacados, «Reintentar» sin afectar al registro. En el chat la pregunta vuelve al campo con «Reintentar» y no gasta cuota; con la cuota agotada se dice cuándo se renueva. |
| Sin conexión o conexión interrumpida | Se avisa y la pregunta queda en el campo. La web no guarda copia para usar sin conexión. |
| Cancelar o volver atrás | Atrás durante la espera sale igual. |
| Cambiar de pestaña y regresar | La conversación sigue; los destacados y la cuota se actualizan. |
| Recargar la página | La conversación y lo escrito se pierden. |
| Abrir en otra pestaña o desde un enlace directo | Pide sesión; el chat empieza vacío. |
| Cambio de familia | Los destacados siguen a la familia y cada familia tiene su conversación vacía. |
| Cierre de sesión | No queda nada de la conversación. |
| Otros puntos aplicables de la guía | Teclado (Enter envía, Mayús+Enter salta línea), lector de pantalla que anuncia cada respuesta y distingue quién habla, 360 px, tema claro y oscuro. |

**Puntos de la guía no aplicables y motivo:** ninguno.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- La web no contiene claves ni llama a proveedores de IA.
- Las mismas cuentas y cuota que la app; dinero en la unidad menor.
- Ni preguntas ni respuestas se guardan en el navegador.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01, RF-02:** Los totales y porcentajes destacados coinciden con los de «Inicio», y la
  cuota no cambia.
- **CA-02 · RF-02:** Una categoría sobre el umbral aparece y otra bajo él no.
- **CA-03 · RF-02:** Un presupuesto excedido y otro al 80 % aparecen como en «Presupuestos»; el mayor
  gasto se abre al pulsarlo.
- **CA-04 · RF-03, RF-04:** Se respetan el orden y el máximo; sin movimientos se ve la frase.
- **CA-05 · RF-05, RF-11, RF-12:** El chat vacío muestra explicación, ejemplos y aviso; un ejemplo se
  escribe sin enviarse.
- **CA-06 · RF-06, RF-07:** Pregunto y veo la respuesta con sus cifras; enviar varias veces seguidas
  envía una sola.
- **CA-07 · RF-08:** «¿Y el mes pasado?» responde sobre el mes pasado, y con más de 10 turnos se
  envía igual.
- **CA-08 · RF-09:** Sin cuota no puedo enviar y veo cuándo se renueva.
- **CA-09 · RF-06:** Con el servicio caído o sin red, la pregunta vuelve al campo y no gasta cuota.
- **CA-10 · RF-10:** La conversación sigue al ir a «Movimientos» y volver; se pierde al recargar o
  cerrar sesión.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Dos meses con datos; comparar con «Inicio» | Mismas cifras, misma cuota |
| CA-02 | Variaciones a ambos lados del umbral | Solo una |
| CA-03 | Presupuestos excedido y al 80 %; tres gastos | Destacados correctos y movimiento abierto |
| CA-04 | Muchos hallazgos; familia sin movimientos | Cinco en orden; frase de vacío |
| CA-05 | Abrir el chat y pulsar un ejemplo | Texto en el campo |
| CA-06 | Enviar dos veces seguidas | Una pregunta y su respuesta |
| CA-07 | Preguntas encadenadas; más de 10 turnos | Contexto usado y envío correcto |
| CA-08 | Cuota agotada | Envío bloqueado |
| CA-09 | Error 503 y sin red | Pregunta conservada |
| CA-10 | Navegar, volver, recargar, cerrar sesión | Se conserva y luego se pierde |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna pendiente. Aprobadas el 2026-12-31, con las exclusiones:

- **P-01:** Dos entregas, cada una utilizable: destacados y luego Asistente.
- **P-02:** En la web la conversación se conserva al navegar a otras secciones y se pierde al
  recargar, cerrar la pestaña o cerrar sesión. En la app se pierde al salir del chat; en el computador
  es cómodo ir a revisar un movimiento y volver.
- **P-03:** El chat ofrece «Nueva conversación» para empezar de cero, sin pedir confirmación.
- **P-04:** Los destacados van arriba de «IA», antes del registro; en pantalla ancha, lo destacado y
  el acceso al Asistente en una columna lateral.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

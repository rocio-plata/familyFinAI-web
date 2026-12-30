# SPEC: Dashboard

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

Ver de un vistazo, al entrar en la web, cómo va el mes de la familia activa: cuánto se ha gastado e
ingresado, cuánto queda disponible y en qué categorías y medios de pago se va o de dónde viene el
dinero, con la comparación con el mes anterior. Igual que «Inicio» en la app (008), para cualquier
miembro.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

«Inicio» está vacío salvo por «Nuevo movimiento» (006). «Movimientos» muestra el resumen de un mes,
pero no hay reparto por categoría o medio de pago ni comparación entre meses. Las categorías ya
tienen icono y color, elegibles en «Categorías» (004). Se conserva «Nuevo movimiento» en «Inicio».

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

**Mes y totales**

- **RF-01:** «Inicio» muestra el mes en curso de la familia activa, con flechas para cambiar de mes y
  «Mes actual» para volver. No hay meses futuros. Su mes es independiente del de «Movimientos».
- **RF-02:** Se ven los gastos, los ingresos y «Disponible» (ingresos menos gastos, puede ser
  negativo) del mes.
- **RF-03:** Uno de los dos tipos está activo, gastos de entrada, y se cambia tocando el otro. El
  gráfico y las secciones por categoría y por medio de pago corresponden al tipo activo.
- **RF-04:** Un gráfico circular reparte el total del tipo activo entre las categorías, cada una con
  su color, con el total en el centro.
- **RF-05:** Se muestra el porcentaje del tipo activo: en gastos, qué parte de los ingresos del mes
  se ha gastado; en ingresos, 100 %. Sin ingresos no se muestra.
- **RF-06:** Un indicador compara el total del tipo activo con el del mes anterior, en verde si es
  favorable y en rojo si no, con la dirección también en texto o símbolo. En el mes en curso compara
  los mismos días de ambos meses; en uno pasado, los meses completos. Si el mes anterior está en $0
  o no se puede cargar, no se muestra.

**Por categoría y medio de pago**

- **RF-07:** «Gastos por categoría» o «Ingresos por categoría» muestra una tarjeta por categoría, con
  icono, color, nombre y monto, y cuántas son. Están todas las activas del tipo (en $0 atenuadas) y
  las archivadas solo si tienen monto, marcadas y al final; en el orden de la gestión.
- **RF-08:** Tocar una categoría activa abre «Nuevo movimiento» con ese tipo y categoría y la fecha de
  hoy, sea cual sea el mes. Las archivadas no se pueden tocar.
- **RF-09:** «Medios de pago» muestra una tarjeta por medio con su monto del tipo activo: los activos
  siempre (en $0 atenuados), los archivados solo con monto, marcados y al final, y «Sin medio de
  pago» si hay movimientos sin él. No se pueden tocar.
- **RF-10:** Cada sección tiene «Gestionar», que lleva a «Categorías» o a «Medios de pago».

**Actualización**

- **RF-11:** Los cambios hechos en «Inicio» se ven al momento, y los hechos en la app al volver a la
  pestaña o recuperar la conexión.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

Acordado:

- Cambiar de mes deslizando (020 de la app).
- Porcentaje o gráfico por medio de pago.
- Abrir los movimientos de una categoría o de un medio desde «Inicio» (Reportes, 011).
- Presupuestos, lo destacado y propuestas (010, 013 y 014).
- Ver datos sin conexión.

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. Entro y veo en «Inicio» el mes en curso con los gastos.
2. Toco «Ingresos» para ver su reparto, o cambio de mes.
3. Toco una categoría para registrar un movimiento en ella y, al guardar, los montos se actualizan.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Las cifras salen de los movimientos del mes, así que coinciden con «Movimientos». Las
  transferencias cuentan como un gasto o un ingreso más.
- Montos en la moneda de la familia, sin redondeos intermedios; porcentajes con un decimal.
- Variación = (tramo actual − tramo anterior) / tramo anterior. Si el mes anterior no tiene el día de
  hoy, se compara con ese mes completo.
- Las tarjetas de medios de pago, con «Sin medio de pago», suman el total del tipo activo.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Indicador de carga mientras no haya datos del mes. |
| Sin datos | Montos en $0, gráfico vacío e invitación a registrar. Sin categorías, se dice y queda «Gestionar». |
| Entrada inválida | No aplica: no hay campos propios. |
| Error o espera excesiva | «Reintentar». Si solo falla el mes anterior, se oculta la comparación. |
| Sin conexión o conexión interrumpida | Se avisa; lo ya cargado sigue a la vista. |
| Cancelar o volver atrás | Cerrar el formulario vuelve a «Inicio» con el mismo mes y tipo. |
| Cambiar de pestaña y regresar | Se conservan mes y tipo y se actualizan los datos. |
| Recargar la página | Se conservan mes y tipo. |
| Abrir en otra pestaña o desde un enlace directo | Pide sesión y muestra ese mes y tipo de la familia activa. |
| Otros puntos aplicables de la guía | Gráfico descrito en texto, nada depende solo del color, teclado y lector de pantalla, 360 px, tema claro y oscuro, nombres largos y montos grandes. En pantalla ancha se aprovecha el ancho. Cambiar de familia muestra el mes en curso con gastos. |

**Puntos de la guía no aplicables y motivo:** permisos por rol: cualquier miembro ve y registra lo
mismo.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- Mismas cifras y reglas que la app; no se usan los reportes del backend.
- El repositorio es público.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Veo el mes en curso, voy a meses anteriores, no a futuros, y vuelvo con «Mes actual».
- **CA-02 · RF-02:** Gastos, ingresos y disponible coinciden con los de la app y «Movimientos».
- **CA-03 · RF-03:** Al cambiar de tipo cambian el gráfico y las secciones.
- **CA-04 · RF-04:** El gráfico reparte el total entre las categorías con sus colores.
- **CA-05 · RF-05:** Con ingresos veo el porcentaje; sin ellos, no.
- **CA-06 · RF-06:** La comparación usa los mismos días en el mes en curso y se oculta sin datos previos.
- **CA-07 · RF-07:** Veo las activas en orden y las archivadas solo si tienen monto.
- **CA-08 · RF-08:** Desde una categoría activa registro un movimiento en ella.
- **CA-09 · RF-09:** Las tarjetas de medios suman el total del tipo.
- **CA-10 · RF-10:** «Gestionar» lleva a cada gestión.
- **CA-11 · RF-11:** Un cambio en la web o en la app se refleja en «Inicio».

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Cambiar de mes en «Inicio» | Según CA-01 |
| CA-02 | Un mes con ingresos y gastos; comparar con la app | Según CA-02 |
| CA-03 | Tocar «Ingresos» y «Gastos» | Según CA-03 |
| CA-04 | Gastos en varias categorías | Según CA-04 |
| CA-05 | Un mes con ingresos y otro sin ellos | Según CA-05 |
| CA-06 | Mes en curso, mes pasado y anterior vacío | Según CA-06 |
| CA-07 | Con categorías sin monto y archivadas | Según CA-07 |
| CA-08 | Tocar una activa y una archivada | Según CA-08 |
| CA-09 | Con un medio archivado y un movimiento sin medio | Según CA-09 |
| CA-10 | Pulsar los dos «Gestionar» | Según CA-10 |
| CA-11 | Registrar en la web y en la app | Según CA-11 |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna. Aprobada el 2026-12-30 con estas decisiones:

- **P-01:** El mes y el tipo quedan en la dirección, así que recargar los conserva (en la app se
  pierden al cerrarla).
- **P-02:** En pantalla ancha, totales y gráfico a un lado y categorías y medios al otro; en el
  teléfono, en una columna.
- **P-03:** Las exclusiones de «Fuera de alcance».

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

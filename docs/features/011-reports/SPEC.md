# SPEC: Reportes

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

Para las familias que quieren entender en qué se va (o de dónde llega) su dinero y cómo cambia:
desglosar un mes por categoría, etiqueta o medio de pago, filtrarlo, ver los movimientos de cada
monto y compararlo con otros meses. Lo mismo que la app (014), con los mismos datos.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

«Reportes» solo muestra su título (001). «Inicio» ya muestra los totales del mes, el reparto por
categoría y por medio de pago y la variación contra el mes anterior, sin filtros, etiquetas, detalle
ni varios meses. «Movimientos» lista un mes. «Inicio», «Movimientos» y «Presupuestos» no cambian.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

- **RF-01:** Para la familia activa, un mes y gastos o ingresos: el total y su desglose en montos
  con su porcentaje. Se abre en el mes en curso y en gastos.
- **RF-02:** Elegir el mes: el en curso o cualquiera pasado.
- **RF-03:** Agrupar por categoría, etiqueta o medio de pago.
- **RF-04:** Filtrar por categorías, etiquetas y medios de pago, con varios valores en cada filtro,
  ver cuáles están activos y quitarlos.
- **RF-05:** Al pulsar un monto, ver los movimientos que lo componen y abrir su detalle.
- **RF-06:** Comparar con otro mes a elección: ambos montos, diferencia y variación en porcentaje.
- **RF-07:** Gráfico mes a mes de lo filtrado, de los 6 o 12 meses que terminan en el elegido.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

Como en la app:

- Un año o un rango de meses como periodo del desglose, y rangos distintos de 6 y 12 meses.
- Comparar contra un promedio; mezclar gastos e ingresos, y el balance.
- Exportar o compartir (PDF, CSV, imagen).
- Filtrar por persona, monto o texto, y guardar filtros como favoritos.
- Análisis con IA y cambios en «Inicio».

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. Abro «Reportes» y veo los gastos del mes por categoría.
2. Cambio mes, tipo, agrupación o filtros y todo se recalcula.
3. Pulso un monto, veo sus movimientos, abro uno y «atrás» me devuelve al reporte como estaba.
4. Elijo otro mes para comparar y miro la tendencia en el gráfico.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Las cifras se calculan en la web con los movimientos: coinciden con «Movimientos» e «Inicio».
- Cualquier miembro ve los de toda la familia. Montos de monedas distintas no se suman: se dice.
- Filtros: dentro de uno basta coincidir con un valor; entre filtros deben cumplirse todos.
- Se puede filtrar y agrupar «Sin etiqueta» y «Sin medio de pago».
- Cada etiqueta se identifica con su categoría y, con categorías elegidas, solo se ofrecen las suyas.
- Lo archivado aparece, marcado, si tiene montos en el mes, el comparado o el gráfico.
- Cambiar de tipo quita los filtros de categoría y etiqueta; el de medio de pago se conserva.
- Se muestran los grupos con monto en el mes o en el comparado, de mayor a menor según el mes
  elegido y, a igualdad, por nombre.
- Se compara por defecto con el mes anterior; vale cualquier otro no futuro. Si interviene el mes en
  curso, ambos van del día 1 al de hoy y se indica; el desglose sigue siendo del mes completo.
- Si antes no hubo monto, no hay porcentaje y se dice.
- Favorable (menos gasto o más ingreso), desfavorable o sin cambio, siempre con texto además del color.
- Gráfico: un total por mes con el tipo y los filtros. Un mes sin movimientos es 0; uno que no se
  pudo cargar se señala y no es 0; el mes en curso se marca como parcial. Cada valor se lee en texto.
- No se guarda nada en el navegador.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Indicador la primera vez; al actualizar se conserva lo visible. El desglose no espera al gráfico. |
| Sin datos | Mes sin movimientos: mensaje y total 0, con comparación y gráfico. Filtros sin coincidencias: se dice y se ofrece quitarlos. |
| Entrada inválida | Un valor mal escrito en la dirección se ignora y se usa el predeterminado. |
| Error o espera excesiva | «Reintentar». Si falla solo el mes comparado o parte del gráfico, se ve el resto y se señala. |
| Sin conexión o conexión interrumpida | Se avisa; al volver se actualiza. |
| Cancelar o volver atrás | «Atrás» cierra el detalle y la lista, y vuelve al reporte como estaba. |
| Cambiar de pestaña y regresar | Se actualiza y se conserva la selección. |
| Recargar la página | Se conserva la selección, que está en la dirección. |
| Abrir en otra pestaña o desde un enlace directo | Pide sesión y muestra la misma selección. |
| Cambio de familia | Empieza de nuevo, con los valores iniciales. |
| Un filtro deja de existir | Se quita del filtro. |
| Movimiento cambiado desde el detalle | La lista y los montos se actualizan; si ya no cumple, sale. |
| Otros puntos aplicables de la guía | Teclado y lector de pantalla, 360 px, tema claro y oscuro, nombres y montos largos. Cambiar filtros con 12 meses no bloquea la página. |

**Puntos de la guía no aplicables y motivo:** ninguno.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- Cifras calculadas en la web, no con los reportes del backend, como la app.
- Dinero como entero en la unidad menor. Sin dependencias nuevas sin aprobación: el gráfico se
  dibuja sin librerías.
- No se prevén cambios de backend. El repositorio es público.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Veo gastos o ingresos del mes por categoría, con total y porcentajes que coinciden con «Movimientos».
- **CA-02 · RF-02:** Cambio de mes sin pasar del actual.
- **CA-03 · RF-03:** En las tres agrupaciones, la suma de los grupos es el total, incluidos «Sin etiqueta» y «Sin medio de pago».
- **CA-04 · RF-04:** Los filtros combinados acotan total y grupos; al quitarlos recupero todo.
- **CA-05 · RF-05:** Al pulsar un monto se listan exactamente sus movimientos, abro uno y vuelvo.
- **CA-06 · RF-06:** La comparación muestra ambos montos, diferencia y porcentaje, también de grupos de un solo mes; con el mes en curso corta en el día de hoy.
- **CA-07 · RF-07:** El gráfico muestra 6 o 12 meses, distingue vacíos de no cargados y cada valor se lee como texto.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Gastos e ingresos del mes contra «Movimientos» | Según CA-01 |
| CA-02 | Flechas y direcciones con meses futuros | Según CA-02 |
| CA-03 | Datos con y sin etiqueta y medio de pago | Según CA-03 |
| CA-04 | Dos categorías y un medio de pago | Según CA-04 |
| CA-05 | Total y grupo con filtros activos | Según CA-05 |
| CA-06 | Meses con grupos comunes y exclusivos, y el mes en curso | Según CA-06 |
| CA-07 | 6 y 12 meses, con vacíos y un fallo | Según CA-07 |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna. Aprobada el 2026-12-30 con estas decisiones:

- **P-01:** Mes, tipo, agrupación, filtros, mes comparado y rango van en la dirección: recargar o
  compartir el enlace muestra lo mismo.
- **P-02:** En el computador, los grupos se ven como una tabla (monto, porcentaje, mes comparado,
  diferencia y variación) con los filtros a la vista encima; en pantallas estrechas, como tarjetas.
- **P-03:** Las exclusiones de «Fuera de alcance»; exportar a CSV queda como mejora para después.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

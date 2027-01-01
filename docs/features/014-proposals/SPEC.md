# SPEC: Bandeja de propuestas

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

«Lo destacado del mes» informa, pero no propone qué hacer. Cualquier miembro de la familia activa
verá en «IA» **propuestas concretas que puede aceptar**, como en la app (019 y las transferencias
frecuentes de 021):

- **Registrar un gasto que se repite** y este mes falta.
- **Registrar una transferencia frecuente** entre sus familias que este mes falta.
- **Crear los presupuestos del mes** a partir de lo gastado los meses anteriores.
- **Ordenar categorías:** mover los movimientos de un concepto a su categoría habitual.

Además, «Lo destacado» avisa **antes** de que un presupuesto se supere. Nada se aplica sin que la
persona lo confirme, y cada propuesta se puede descartar. No usa IA ni cuota.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

«IA» tiene el registro por texto y boleta, las pendientes, «Lo destacado del mes» y el acceso al
Asistente (012, 013). La web ya permite registrar y editar movimientos y transferencias (006) y crear
presupuestos uno a uno (010). El backend no ofrece propuestas ni hace falta: la app las calcula con
los datos que ya descarga. Todo lo anterior se conserva.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

**La bandeja**

- **RF-01:** «IA» muestra «Propuestas», de la familia activa, calculadas en el navegador.
- **RF-02:** Cada propuesta dice qué se detectó y por qué, con una acción («Registrar», «Revisar y
  crear» o «Mover») y «Descartar». Se muestran todas: primero los gastos y transferencias que faltan
  (por día habitual), después los presupuestos y por último ordenar categorías (de más a menos
  movimientos).
- **RF-03:** Sin ninguna se dice «No hay propuestas por ahora».
- **RF-04:** «Descartar» la quita y ese navegador la recuerda para esa persona y familia; la de otro
  mes u otro concepto sí aparece.
- **RF-05:** Una propuesta aplicada deja de verse; si se aplicó en parte, muestra lo que falta.

**Gasto y transferencia que faltan**

- **RF-06:** Un gasto se propone si el mismo concepto (sin distinguir mayúsculas, tildes ni espacios
  sobrantes) y categoría se registró en cada uno de los 3 meses anteriores, con montos a no más de un
  10 % del último, y este mes falta pasados 3 días de su día habitual (el más tardío de los tres).
- **RF-07:** «Registrar» abre el formulario de movimiento con los datos del último y la fecha de hoy.
  Lo archivado queda vacío.
- **RF-08:** Con las mismas reglas se propone una transferencia con el mismo concepto y destino, solo
  en la familia de origen y a quien está en las dos. «Registrar» abre el formulario de transferencia
  con los datos de la última en ambas familias.

**Presupuestos del mes**

- **RF-09:** Se proponen para el mes en curso si no tiene ninguno, o para el siguiente en los últimos
  7 días del mes: cada categoría de gasto activa con gasto en al menos 2 de los 3 meses anteriores,
  con el promedio de los tres redondeado hacia arriba a dos cifras significativas.
- **RF-10:** «Revisar y crear» muestra cada categoría con su límite editable y una casilla. Se crean
  las marcadas y se dice cuántas; las que fallen se pueden reintentar. Una que ya tenga presupuesto se
  informa y se omite.

**Ordenar categorías**

- **RF-11:** Se propone cuando un concepto aparece en al menos 4 movimientos (3 meses anteriores y el
  actual), el 75 % o más en una categoría activa y el resto en otras del mismo tipo.
- **RF-12:** «Mover» muestra esos movimientos, todos marcados, y al confirmar los pasa a la categoría
  habitual con su etiqueta más usada para ese concepto. Los que fallen se pueden reintentar.

**Proyección**

- **RF-13:** «Lo destacado» añade, desde el día 7, los presupuestos aún por debajo del 80 % que al
  ritmo actual se superarán: día aproximado y gasto proyectado. Va después de los excedidos y cerca,
  dentro del máximo de 5.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

Propuesto, como en la app:

- Ingresos que se repiten.
- Avisar de cambios de precio o de cobros que cesaron.
- Avisos fuera de la web.
- Registrar sin pasar por el formulario o de forma automática.
- Volver a ver las descartadas.
- Agrupar conceptos parecidos con IA.

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. En «IA» la persona ve las propuestas junto a lo destacado.
2. Pulsa la acción, revisa en el formulario o la lista y confirma.
3. Vuelve a «IA»: se avisa de lo aplicado y la propuesta ya no está.
4. O la descarta y no la vuelve a ver.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Se usan el mes en curso y los 3 anteriores, según el calendario del navegador. Si falta alguno, no
  se calculan las propuestas que lo necesitan.
- Solo movimientos en la moneda de la familia.
- Las partes de una transferencia no se proponen como gasto que se repite ni para cambiar de
  categoría, pero cuentan en los presupuestos.
- Las categorías archivadas nunca son destino.
- Proyectado = gastado hasta hoy × días del mes ÷ día de hoy, redondeado hacia arriba.
- Los descartes no guardan montos ni conceptos legibles, caducan a los 6 meses y se borran al cerrar
  sesión, como en la app. Los de la web y los del teléfono son independientes.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | La sección carga sin bloquear el resto de «IA»; aplicar no se puede repetir. |
| Sin datos | Frase de RF-03. |
| Entrada inválida | Un límite vacío o cero marcado marca su campo y no deja crear. |
| Error o espera excesiva | Si falla la carga, «Reintentar». Si falla parte de lo aplicado, se conserva lo hecho y se reintenta solo lo que falta. |
| Sin conexión o conexión interrumpida | Se avisa y no se aplica. La web no guarda copia para verlas sin conexión. |
| Cancelar o volver atrás | Cierra la revisión sin aplicar; con cambios, pide confirmar. |
| Cambiar de pestaña y regresar | Se recalculan. |
| Recargar la página | Se pierde una revisión abierta; los descartes se conservan. |
| Abrir en otra pestaña o desde un enlace directo | Pide sesión; las revisiones no tienen dirección propia. |
| Cambio de familia | Las propuestas siguen a la familia activa. |
| Otro miembro ya lo resolvió | La propuesta desaparece o, al aplicar, se informa sin duplicar. |
| Otros puntos aplicables de la guía | Teclado, lector de pantalla (cada propuesta se lee con su frase y acciones; el resultado se anuncia), 360 px, tema claro y oscuro. |

**Puntos de la guía no aplicables y motivo:** ninguno.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- Nada se aplica sin confirmación.
- Sin cambios de backend ni claves de IA; dinero en la unidad menor.
- Las mismas reglas que la app, para que ambas propongan lo mismo con los mismos datos.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01 a RF-03:** Veo las propuestas en orden, o la frase de vacío, sin gastar cuota.
- **CA-02 · RF-06, RF-07:** Un gasto de tres meses seguidos que falta se propone; al registrarlo
  desaparece. Con 2 de 3 meses, montos a más del 10 % o ya registrado, no aparece.
- **CA-03 · RF-08:** Una transferencia frecuente aparece solo en el origen y registra las dos partes.
- **CA-04 · RF-09, RF-10:** Cambio un límite, desmarco otro y se crean solo los marcados; gastos de
  300.000, 310.000 y 345.000 proponen 320.000.
- **CA-05 · RF-10:** Si uno ya existía, se informa, se crean los demás y no se duplica.
- **CA-06 · RF-11, RF-12:** 3 movimientos fuera de 15 se mueven a la habitual; con reparto 60/40 no hay
  propuesta.
- **CA-07 · RF-04:** Descarto, recargo y no vuelve.
- **CA-08 · RF-13:** Día 10 de un mes de 30 con 60.000 de 150.000: se superaría hacia el día 25 con
  180.000; el día 5 no se muestra.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Familia con y sin datos | Orden o frase de vacío |
| CA-02 | Las variantes indicadas | Solo se propone la que cumple |
| CA-03 | Dos familias, tres meses de la misma transferencia | Dos partes registradas |
| CA-04 | Mes sin presupuestos; editar y desmarcar | Límites creados |
| CA-05 | Crear uno aparte antes de confirmar | Omitido e informado |
| CA-06 | 12 y 3; 6 y 4 | Se mueven 3; sin propuesta |
| CA-07 | Descartar y recargar | No vuelve |
| CA-08 | Reglas con fecha fija | Proyección solo el día 10 |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna. Aprobadas por la usuaria el 2026-12-31, con las exclusiones:

- **P-01:** Tres entregas, cada una utilizable: gastos y transferencias que faltan; presupuestos del
  mes; ordenar categorías y proyección.
- **P-02:** Los descartes se guardan en el navegador y se borran al cerrar sesión, como en la app, así
  que al volver a entrar se ven de nuevo.
- **P-03:** Las propuestas van en la columna lateral, entre lo destacado y el acceso al Asistente; en
  pantalla estrecha, encima del registro.
- **P-04:** Las revisiones de presupuestos y de movimientos se abren en un diálogo sobre «IA».

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

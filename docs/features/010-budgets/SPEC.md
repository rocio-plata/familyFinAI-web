# SPEC: Presupuestos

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

Para las familias que registran sus movimientos y quieren saber si se están pasando: fijar para cada
mes un presupuesto por categoría de gasto y ver cuánto se lleva gastado, cuánto queda y qué se
excedió. Lo mismo que la app (013), en la misma familia y con los mismos datos.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

«Presupuestos» solo muestra su título (001). La web ya gestiona categorías y movimientos y muestra los
totales del mes. El backend ya ofrece listar, crear, cambiar, quitar y copiar presupuestos; las
brechas que encontró la app están resueltas. La moneda de la familia no se puede cambiar si hay
presupuestos del mes en curso o futuros, y «Mi familia» ya lo dice (008).

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

- **RF-01:** La página muestra, para la familia activa y el mes elegido, cada presupuesto con
  categoría, límite, gastado, restante (negativo si se excedió) y una barra de progreso.
- **RF-02:** Crear un presupuesto en el mes elegido para una categoría de gasto activa que no tenga
  uno en ese mes.
- **RF-03:** Cambiar su monto. Solo afecta a ese mes.
- **RF-04:** En un mes sin presupuestos, copiar los del mes inmediatamente anterior.
- **RF-05:** Quitar un presupuesto, con confirmación. No borra la categoría ni sus movimientos.
- **RF-06:** Tres estados: dentro del límite, cerca (desde el 80 %) y excedido, con texto además del
  color.
- **RF-07:** Resumen del mes: total presupuestado, gastado en las categorías con presupuesto y
  restante; aparte, el gasto sin presupuesto y el gasto total del mes. Sin estado.
- **RF-08:** Elegir el mes: cualquiera pasado y hasta 12 después del actual. Se abre en el actual.
- **RF-09:** Propietario e Integrante pueden crear, copiar, cambiar y quitar.
- **RF-10:** Lo gastado se calcula en la web con los movimientos del mes y coincide con
  «Movimientos» e «Inicio».
- **RF-11:** Los meses pasados son de solo consulta.
- **RF-12:** Un bloque «Sin presupuesto» muestra las categorías de gasto sin presupuesto que tengan
  gasto en el mes, con su monto, sin límite, barra ni estado.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

Como en la app:

- Un monto que se repita solo y la copia automática.
- Crear o cambiar presupuestos de meses pasados, o a más de 12 meses.
- Alertas o notificaciones, y un estado sobre el total del mes.
- Presupuestos por etiqueta, medio de pago, persona o de ingresos; periodos no mensuales y traspaso
  del sobrante.
- Mostrar presupuestos en «Inicio» y sugerir montos con IA.

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. Abro «Presupuestos» y veo el mes en curso; cambio de mes con las flechas.
2. Si el mes no tiene presupuestos, copio los del anterior o creo uno.
3. «Nuevo presupuesto»: elijo la categoría, escribo el monto y guardo.
4. En un presupuesto, «Cambiar» abre su monto y «Quitar» pide confirmación.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Un presupuesto es familia, categoría de gasto y mes; como máximo uno. Los meses son independientes.
- Monto obligatorio, mayor que 0, un solo número (sin sumas), en la moneda de la familia y con sus
  decimales.
- Restante = límite − gastado. Excedido si lo gastado supera el límite; gastarlo justo no lo es.
- Gasto total = gastado con presupuesto + gasto sin presupuesto. Lo libre no se resta del restante.
- Orden de las categorías, también en «Sin presupuesto», que incluye las archivadas con gasto.
- Una categoría archivada conserva su presupuesto, marcado «Archivada»; se puede quitar en un mes
  editable, pero no crear otro.
- La copia solo se ofrece en un mes editable y vacío cuyo anterior tiene presupuestos. Es completa o
  nada, omite las categorías archivadas diciendo cuántas y, si el anterior usa otra moneda, no se hace.
- Un mes futuro aparece con lo gastado en 0.
- El mes actual es el del navegador. Los límites de meses los aplica la web, no el backend.
- No se guarda nada en el navegador.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Indicador la primera vez; al actualizar se conserva lo visible. Un cambio a la vez, sin envíos duplicados. |
| Sin datos | Mes editable: explicación, «Nuevo presupuesto» y copiar si corresponde. Mes pasado: no tuvo presupuestos. El gasto del mes se ve igual. Sin categorías disponibles, se dice. |
| Entrada inválida | Monto vacío, 0 o fuera de rango: error en el campo y no se envía. |
| Error o espera excesiva | «Reintentar»; lo escrito se conserva. Si el presupuesto ya no existe o ya había uno, se dice y se actualiza. |
| Sin conexión o conexión interrumpida | No se cambia nada y se avisa. |
| Cancelar o volver atrás | Con cambios sin guardar se confirma el descarte. |
| Cambiar de pestaña y regresar | Se actualiza; se conservan el mes y el formulario. Si el mes pasó a ser pasado, no se guarda y se dice. |
| Recargar la página | Se conserva el mes; lo escrito sin guardar se pierde, con aviso del navegador. |
| Abrir en otra pestaña o desde un enlace directo | Pide sesión y muestra ese mes. Un mes inválido o fuera de rango muestra el actual. |
| Cambio de familia | Se ven solo los de la familia activa, en su mes actual. |
| Otros puntos aplicables de la guía | Teclado y lector de pantalla, 360 px, tema claro y oscuro, nombres y montos largos. |

**Puntos de la guía no aplicables y motivo:** ninguno.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- Mismos datos, reglas y textos equivalentes a los de la app.
- Dinero como entero en la unidad menor. Sin dependencias nuevas sin aprobación.
- No se prevén cambios de backend; uno se aprobaría aparte. El repositorio es público.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Veo categoría, límite, gastado, restante y progreso de cada presupuesto del mes.
- **CA-02 · RF-02:** Creo uno y aparece con lo ya gastado; no se ofrecen categorías de ingreso ni ya presupuestadas.
- **CA-03 · RF-03:** Cambio un monto y se actualizan restante y estado; los demás meses no cambian.
- **CA-04 · RF-04:** Copio el mes anterior; no se ofrece sin anterior o con presupuestos en el mes.
- **CA-05 · RF-05:** Quito uno confirmando; desaparece solo de ese mes y puedo volver a crearlo.
- **CA-06 · RF-06:** Con 79 %, 80 %, 100 % y más, veo dentro, cerca, cerca y excedido, también sin color.
- **CA-07 · RF-07:** El resumen separa lo presupuestado de lo libre y el total coincide con «Movimientos».
- **CA-08 · RF-08:** No paso de 12 meses adelante y los meses pasados se ven.
- **CA-09 · RF-09:** Un Integrante puede hacer las mismas operaciones.
- **CA-10 · RF-10:** Registrar, editar o borrar un gasto cambia lo gastado del mes afectado.
- **CA-11 · RF-11:** Un mes pasado no ofrece crear, copiar, cambiar ni quitar.
- **CA-12 · RF-12:** Una categoría libre con gasto está en «Sin presupuesto» y pasa a la lista al presupuestarla.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Mes con presupuestos con y sin gasto | Según CA-01 |
| CA-02 | Mes en curso con gasto previo y mes futuro | Según CA-02 |
| CA-03 | Cambiar y revisar los vecinos | Según CA-03 |
| CA-04 | Mes vacío con y sin anterior | Según CA-04 |
| CA-05 | Quitar y volver a crear | Según CA-05 |
| CA-06 | Cuatro presupuestos en esos porcentajes | Según CA-06 |
| CA-07 | Categorías con y sin presupuesto | Según CA-07 |
| CA-08 | Flechas y direcciones fuera de rango | Según CA-08 |
| CA-09 | Cuenta con rol Integrante | Según CA-09 |
| CA-10 | Cambios de monto, categoría y fecha | Según CA-10 |
| CA-11 | Abrir un mes pasado | Según CA-11 |
| CA-12 | Gastar en una libre; crear y quitar | Según CA-12 |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna. Aprobada el 2026-12-30 con estas decisiones:

- **P-01:** El mes va en la dirección, como en «Movimientos»: recargar o enlazar lo conserva, y es
  independiente del de las otras secciones.
- **P-02:** En el computador, una fila por presupuesto con «Cambiar» y «Quitar» a la vista, y el
  resumen arriba; crear y cambiar se hacen en un diálogo.
- **P-03:** Las exclusiones de «Fuera de alcance».

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

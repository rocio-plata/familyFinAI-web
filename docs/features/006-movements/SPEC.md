# SPEC: Movimientos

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

Ver, registrar, corregir y eliminar los gastos e ingresos de la familia activa desde la web, igual
que en la app, incluidas las transferencias entre familias. Para cualquier miembro (Propietario o
Integrante), sobre cualquier movimiento de la familia.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

La web no muestra movimientos. La app los gestiona (007) y las transferencias (021); ambas usan el
mismo backend. El backend no permite consultar un movimiento suelto por su identificador.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

**Listado**

- **RF-01:** «Movimientos» muestra los de la familia activa de un mes; al entrar, el mes en curso.
  Se cambia de mes con flechas y se vuelve al actual. No hay meses futuros.
- **RF-02:** Del más reciente al más antiguo, agrupados por día. Cada uno muestra concepto, categoría
  con su icono y color, etiqueta si tiene, quién lo registró y monto, distinguiendo gasto de ingreso
  sin depender solo del color.
- **RF-03:** Resumen del mes (balance, ingresos y gastos), que cuenta todos, y subtotal de cada día,
  que cuenta los visibles.
- **RF-04:** Filtro por todos, gastos o ingresos, que se mantiene al cambiar de mes.

**Alta**

- **RF-05:** «Nuevo movimiento», desde «Movimientos» y desde «Inicio», con tipo (Gasto de entrada),
  monto, concepto, categoría, etiqueta, medio de pago, fecha y observaciones.
- **RF-06:** La categoría se elige entre las activas del tipo, y la etiqueta entre las activas de la
  categoría. Cambiar el tipo quita ambas; cambiar la categoría quita la etiqueta.
- **RF-07:** La fecha viene en hoy, con «Hoy», «Ayer» y otra fecha no futura.
- **RF-08:** El medio de pago es obligatorio. Se propone el último usado en ese navegador para esa
  familia, si sigue activo.
- **RF-09:** El monto admite sumas y restas (`1500+2300-200`), muestra el resultado y guarda ese.

**Detalle, edición y eliminación**

- **RF-10:** Al abrir un movimiento se ven todos sus datos y quién lo registró, con «Editar» y
  «Eliminar».
- **RF-11:** Se edita todo menos el tipo. La categoría, etiqueta o medio archivados que ya tenía se
  conservan mientras no se cambien. Si solo se guarda una parte, se dice cuál y el formulario sigue
  abierto con lo pendiente.
- **RF-12:** Se elimina con confirmación.

**Transferencias entre familias**

- **RF-13:** Con otra familia en la misma moneda, el alta ofrece «Transferencia»: origen y destino
  (una es la activa, con «Invertir»), monto, concepto, fecha y observaciones comunes, y categoría,
  etiqueta y medio de pago de cada familia. Avisa de que cada familia verá el nombre de la otra.
- **RF-14:** Se crean las dos partes o ninguna, sin duplicados al reintentar.
- **RF-15:** En el listado y el detalle se ve como «Transferencia a» o «desde» la otra familia.
- **RF-16:** Quien está en las dos puede editarla (familias y sentido fijos) y eliminarla desde
  cualquiera, y el cambio afecta a ambas. Quien está en una sola la ve sin acciones y con el motivo.
  Si ya nadie está en las dos, cada parte es un movimiento normal.

**Actualización**

- **RF-17:** Los cambios hechos en la app aparecen al volver a la pestaña o recuperar la conexión.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

Acordado:

- Buscar y filtrar por categoría, etiqueta o medio de pago.
- Edición en tabla y exportar.
- Registro con IA (012) y transferencias frecuentes propuestas (014).
- Resumen y gráficos de «Inicio» (007).
- Hacer cambios sin conexión y ver datos sin conexión.

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. Entro en «Movimientos» y veo el mes en curso; puedo cambiar de mes y filtrar por tipo.
2. Pulso «Nuevo movimiento», completo los datos y guardo; aparece en su mes.
3. Abro un movimiento para ver el detalle y lo edito o elimino.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Monto: mayor que cero, en la moneda de la familia; sin decimales en CLP y hasta dos en USD y EUR;
  12 dígitos enteros como máximo. En una expresión, el resultado cumple lo mismo.
- Concepto: obligatorio, de 1 a 100 caracteres. Observaciones: opcionales, hasta 500. Sin espacios
  al principio ni al final.
- Fecha: solo el día, no futura.
- Categoría y medio de pago obligatorios; etiqueta opcional.
- La categoría solo puede cambiarse por otra del mismo tipo.
- Quién lo registró: nombre y «Tú» si fui yo; «Ex-miembro» si ya no está; sin correo.
- El último medio de pago usado se recuerda en el navegador y se borra al cerrar sesión.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Indicador de carga. Un cambio a la vez, sin envíos repetidos. |
| Sin datos | Mes sin movimientos: se dice e invita a registrar uno. |
| Entrada inválida | Error junto al campo, también los del backend. |
| Error o espera excesiva | «Reintentar». Si el movimiento ya no existe, se avisa y se actualiza. |
| Sin conexión o conexión interrumpida | No se cambia nada, se avisa y se conserva lo escrito. |
| Cancelar o volver atrás | Atrás y Escape cierran, con confirmación si hay cambios. |
| Cambiar de pestaña y regresar | Se actualizan los datos y se conserva lo escrito. |
| Recargar la página | Se conservan el mes, el filtro y el detalle abierto; el formulario se cierra. |
| Abrir en otra pestaña o desde un enlace directo | Pide sesión y muestra ese movimiento o mes de la familia activa. |
| Otros puntos aplicables de la guía | Teclado y lector de pantalla, 360 px, tema claro y oscuro, textos largos. Cambiar de familia muestra los suyos. |

**Puntos de la guía no aplicables y motivo:** permisos por rol: cualquier miembro puede todo.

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

- **CA-01 · RF-01:** Veo los del mes en curso y puedo ir a meses anteriores, no a futuros.
- **CA-02 · RF-02:** Los veo por día, del más reciente al más antiguo, con todos sus datos.
- **CA-03 · RF-03:** El resumen y los subtotales cuadran con la app.
- **CA-04 · RF-04:** Filtro por tipo y se mantiene al cambiar de mes.
- **CA-05 · RF-05:** Registro un gasto y un ingreso y aparecen en su mes.
- **CA-06 · RF-06:** Solo se ofrecen categorías y etiquetas activas que correspondan.
- **CA-07 · RF-07:** No puedo elegir una fecha futura.
- **CA-08 · RF-08:** Se me propone el último medio de pago usado.
- **CA-09 · RF-09:** Escribo `1500+2300-200` y se guarda 3600.
- **CA-10 · RF-10:** Veo el detalle y quién lo registró.
- **CA-11 · RF-11:** Edito y se conserva lo archivado que no cambié.
- **CA-12 · RF-12:** Elimino tras confirmar.
- **CA-13 · RF-13:** Puedo transferir entre dos familias de la misma moneda, con el aviso.
- **CA-14 · RF-14:** Un reintento no duplica la transferencia.
- **CA-15 · RF-15:** Cada parte dice a o desde qué familia es.
- **CA-16 · RF-16:** Sin estar en las dos familias no puedo editarla ni eliminarla.
- **CA-17 · RF-17:** Un cambio hecho en la app aparece al volver a la pestaña.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Con una familia con movimientos | Según CA-01 |
| CA-02 | Con una familia con movimientos | Según CA-02 |
| CA-03 | Con una familia con movimientos | Según CA-03 |
| CA-04 | Con una familia con movimientos | Según CA-04 |
| CA-05 | Con una familia con movimientos | Según CA-05 |
| CA-06 | Con una familia con movimientos | Según CA-06 |
| CA-07 | Con una familia con movimientos | Según CA-07 |
| CA-08 | Con una familia con movimientos | Según CA-08 |
| CA-09 | Con una familia con movimientos | Según CA-09 |
| CA-10 | Con una familia con movimientos | Según CA-10 |
| CA-11 | Con una familia con movimientos | Según CA-11 |
| CA-12 | Con una familia con movimientos | Según CA-12 |
| CA-13 | Con una familia con movimientos, y una segunda en la misma moneda | Según CA-13 |
| CA-14 | Con una familia con movimientos, y una segunda en la misma moneda | Según CA-14 |
| CA-15 | Con una familia con movimientos, y una segunda en la misma moneda | Según CA-15 |
| CA-16 | Con una familia con movimientos, y una segunda en la misma moneda | Según CA-16 |
| CA-17 | Con una familia con movimientos | Según CA-17 |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna. Aprobada el 2026-12-30 con estas decisiones:

- **P-01:** Las transferencias entran aquí, como última entrega.
- **P-02:** Se añade al backend la consulta de un movimiento por su identificador.
- **P-03:** En pantalla ancha, el detalle junto a la lista; en el teléfono, en su propia pantalla.
- **P-04:** Las exclusiones de «Fuera de alcance».

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

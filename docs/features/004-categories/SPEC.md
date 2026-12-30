# SPEC: Categorías y etiquetas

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

Los miembros de una familia clasifican sus gastos e ingresos en categorías con etiquetas. Con esta
funcionalidad la web permite consultarlas y, al Propietario, organizarlas, igual que la app. Es la base
para registrar movimientos (funcionalidad 6).

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

La web no muestra categorías. La cabecera ya ofrece la familia activa y el rol (003). La referencia de
comportamiento son `005-categories` y `010-categories-reversible` de la app, y el color de categoría de
`008-dashboard`. El backend ya ofrece todas las operaciones (contrato §3.4.2).

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

- **RF-01:** El menú lateral ofrece «Categorías», con dirección propia, para la familia activa.
 
- **RF-02:** Las categorías se separan en «Gastos» e «Ingresos», con la cantidad de activas. Cada una
  muestra icono, color, nombre y sus etiquetas activas en orden.
- **RF-03:** Debajo, «Categorías archivadas» (plegable) muestra las archivadas con «Archivada en
  <mes año>», o «Archivada» si no hay fecha.
- **RF-04:** Un buscador filtra por nombre de categoría o de etiqueta, activas y archivadas.
- **RF-05:** Al elegir una categoría se ve su detalle junto a la lista en pantallas anchas y en su
  lugar en las estrechas. Cada categoría tiene dirección propia.
- **RF-06:** El Integrante lo ve todo en solo lectura.
- **RF-07:** El Propietario crea una categoría con tipo, nombre e icono y color opcionales.
- **RF-08:** Puede cambiar o quitar nombre, icono y color; el tipo no cambia. El icono se elige entre los
  mismos 62 de la app y el color entre los mismos 16.
- **RF-09:** Puede archivar (con confirmación) y reactivar, que deja la categoría como última de las
  activas.
- **RF-10:** Puede eliminar una sin movimientos; si los tiene se informa y, si está activa, se ofrece
  archivarla.
- **RF-11:** Puede reordenar las activas de cada tipo, arrastrando o con subir y bajar. No mientras haya
  texto en el buscador.
- **RF-12:** En una categoría activa puede añadir, renombrar, reordenar, quitar, archivar y reactivar
  etiquetas, con las mismas reglas que la app; cada cambio se guarda al momento.
- **RF-13:** Los datos se actualizan al volver a la pestaña y al recuperar la conexión. Si el backend
  rechaza por rol, se informa, se actualiza el rol y la pantalla pasa a solo lectura.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

- Uso sin conexión y copia guardada de las categorías (acordado en el roadmap).
- Gasto por categoría y dashboard (funcionalidad 7) y presupuestos (11).
- Reordenar archivadas o mover categorías entre Gastos e Ingresos.

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. Desde el menú se abre «Categorías», en «Gastos».
2. Se busca o se cambia a «Ingresos», y se elige una categoría para ver su detalle.
3. El Propietario crea, edita, archiva, reactiva, elimina u ordena; la lista refleja el cambio.
4. Atrás vuelve del detalle a la lista. Salir de un formulario con cambios pide confirmación.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Nombre de categoría: 1 a 50 caracteres; de etiqueta: 1 a 30; sin espacios sobrantes.
- No se repiten nombres dentro del mismo tipo (cuentan las archivadas) ni etiquetas dentro de una
  categoría; lo decide el backend y se indica junto al campo.
- Sin icono o con uno desconocido se muestra uno genérico; sin color o con uno desconocido, el mismo
  color de respaldo que la app.
- Una categoría archivada se abre en solo lectura; no admite cambios en sus etiquetas.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Indicador de carga. Una sola operación de cambio a la vez, sin envíos repetidos. |
| Sin datos | Mensaje por tipo y por búsqueda sin resultados; al Propietario se le invita a crear. Sin familias, la explicación de la cabecera. |
| Entrada inválida | Errores por campo, también los del backend. |
| Error o espera excesiva | «Reintentar». Si la categoría o etiqueta ya no existe, se avisa y se actualiza. |
| Sin conexión o conexión interrumpida | No se cambia nada, se avisa y se conserva lo escrito. |
| Cancelar o volver atrás | Atrás y Escape cierran formularios, con confirmación si hay cambios. |
| Cambiar de pestaña y regresar | Se actualizan los datos y se conserva lo escrito. |
| Recargar la página | Se conservan la sección, el tipo y la categoría abierta; el formulario se cierra. |
| Abrir en otra pestaña o desde un enlace directo | Pide sesión. Una categoría que no es de la familia activa lleva a la lista con aviso. |
| Otros puntos aplicables de la guía | Teclado y lector de pantalla (icono, color y estado con texto), 360 px, tema claro y oscuro, nombres largos. Cambiar de familia vuelve a la lista. |

**Puntos de la guía no aplicables y motivo:** monedas y fechas introducidas por la persona: no hay.

**Diferencias con la app** (registradas al implementar, 2026-12-29):

- La web ofrece «Archivar» en cada etiqueta activa; la app solo lo ofrece cuando no se puede quitar.
- La confirmación de eliminar una categoría avisa de que también se borran sus presupuestos de todos
  los meses.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- Mismos datos y reglas que la app; no se piden cambios al backend.
- El repositorio es público.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Desde el menú llego a «Categorías» de la familia activa.
- **CA-02 · RF-02:** Veo Gastos e Ingresos con su cantidad, iconos, colores y etiquetas en orden.
- **CA-03 · RF-03:** Las archivadas aparecen aparte con su fecha.
- **CA-04 · RF-04:** Al buscar quedan solo las que coinciden por nombre o etiqueta.
- **CA-05 · RF-05:** Al elegir una veo su detalle; recargar o abrir su dirección la muestra.
- **CA-06 · RF-06:** Como Integrante no veo ninguna acción de cambio.
- **CA-07 · RF-07:** Creo una categoría y aparece al final de su tipo.
- **CA-08 · RF-08:** Cambio nombre, icono y color y se ve en la lista y el detalle.
- **CA-09 · RF-09:** Archivo y reactivo; queda como última de las activas.
- **CA-10 · RF-10:** Elimino una sin movimientos; con movimientos se me ofrece archivar.
- **CA-11 · RF-11:** El nuevo orden se conserva al recargar y se ve en la app.
- **CA-12 · RF-12:** Gestiono etiquetas y los cambios se ven en la app.
- **CA-13 · RF-13:** Un cambio hecho en la app aparece al volver; sin permiso paso a solo lectura.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Con una familia con categorías | Según CA-01 |
| CA-02 | Con una familia con categorías | Según CA-02 |
| CA-03 | Con una familia con categorías | Según CA-03 |
| CA-04 | Con una familia con categorías | Según CA-04 |
| CA-05 | Con una familia con categorías | Según CA-05 |
| CA-06 | Con un Integrante | Según CA-06 |
| CA-07 | Con una familia con categorías | Según CA-07 |
| CA-08 | Con una familia con categorías | Según CA-08 |
| CA-09 | Con una familia con categorías | Según CA-09 |
| CA-10 | Con una familia con categorías | Según CA-10 |
| CA-11 | Con una familia con categorías | Según CA-11 |
| CA-12 | Con una familia con categorías | Según CA-12 |
| CA-13 | Con una familia con categorías | Según CA-13 |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna.

- Resuelto (2026-12-29): «Categorías» es una entrada del menú lateral y el detalle se ve junto a la
  lista en pantallas anchas. SPEC aprobada.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

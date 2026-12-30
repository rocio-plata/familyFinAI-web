# SPEC: Medios de pago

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

Los miembros de una familia indican con qué pagaron cada movimiento. Con esta funcionalidad cualquier
miembro consulta y gestiona en la web los medios de pago de la familia activa, con los mismos datos y
reglas que la app (su SPEC 006).

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

La web tiene sesión, cabecera con familia activa, perfil y categorías (004). No hay ninguna pantalla
de medios de pago. El backend ya permite crear, listar, renombrar, archivar, reactivar y eliminar.
Debe conservarse el comportamiento de la cabecera, el menú, la familia activa y las categorías.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

- **RF-01:** Una entrada «Medios de pago» del menú lateral, con dirección propia, muestra los de la
  familia activa.
- **RF-02:** Se ven los activos con su nombre, en el orden del backend.
- **RF-03:** Debajo, «Medios de pago archivados» (plegable, con su cantidad) muestra los archivados. Si
  no hay, la sección no aparece.
- **RF-04:** Cualquier miembro, Propietario o Integrante, puede hacer todas las acciones.
- **RF-05:** Se puede crear un medio de pago con su nombre.
- **RF-06:** Se puede renombrar un medio activo.
- **RF-07:** Se puede archivar un activo, con confirmación.
- **RF-08:** Se puede reactivar un archivado, sin confirmación; vuelve a su lugar y se avisa.
- **RF-09:** Se puede eliminar, con confirmación. Si tiene movimientos se informa y, si está activo, se
  ofrece archivarlo.
- **RF-10:** Si el medio es el predeterminado de algún miembro, no se archiva ni se elimina y se informa
  de que esa persona debe elegir antes otro.
- **RF-11:** Los datos se actualizan al volver a la pestaña y al recuperar la conexión.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

- Ver o elegir el medio de pago predeterminado: en la app está en «Mi familia» y llegará con la
  gestión de familias (funcionalidad 8).
- Buscar y reordenar medios de pago (la app tampoco lo ofrece).
- Usarlos al registrar movimientos y en reportes (funcionalidades 6 y 11).
- Consultar o cambiar datos sin conexión.

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. En el menú se entra a «Medios de pago» y se ve la lista de la familia activa.
2. Se crea, renombra, archiva o elimina; la lista refleja el cambio o se explica por qué no fue posible.
3. Se despliegan los archivados para reactivarlos o eliminarlos.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Nombre: obligatorio, 1 a 40 caracteres, sin espacios sobrantes.
- No se repiten nombres dentro de la familia, contando los archivados.
- Los medios de pago son de la familia, compartidos por todos sus miembros.
- Archivar deja de ofrecerlo para movimientos nuevos y conserva el historial.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Indicador de carga. Una sola operación de cambio a la vez, sin envíos repetidos. |
| Sin datos | Mensaje que invita a crear el primero. |
| Entrada inválida | Error junto al campo, también los del backend (nombre repetido). |
| Error o espera excesiva | «Reintentar». Si el medio ya no existe, se avisa y se actualiza. |
| Sin conexión o conexión interrumpida | No se cambia nada, se avisa y se conserva lo escrito. |
| Cancelar o volver atrás | Atrás y Escape cierran formularios, con confirmación si hay cambios. |
| Cambiar de pestaña y regresar | Se actualizan los datos y se conserva lo escrito. |
| Recargar la página | Se conserva la sección; el formulario se cierra. |
| Abrir en otra pestaña o desde un enlace directo | Pide sesión y muestra los de la familia activa. |
| Otros puntos aplicables de la guía | Teclado y lector de pantalla, 360 px, tema claro y oscuro, nombres largos. Cambiar de familia muestra los suyos. |

**Puntos de la guía no aplicables y motivo:** monedas y fechas: no hay. Permisos por rol: no hay.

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

- **CA-01 · RF-01:** Desde el menú llego a «Medios de pago» de la familia activa.
- **CA-02 · RF-02:** Veo los activos en el mismo orden que la app.
- **CA-03 · RF-03:** Los archivados aparecen aparte con su cantidad.
- **CA-04 · RF-04:** Como Integrante puedo hacer las mismas acciones que el Propietario.
- **CA-05 · RF-05:** Creo un medio de pago y aparece en la lista.
- **CA-06 · RF-06:** Renombro uno y la lista lo muestra.
- **CA-07 · RF-07:** Archivo uno, tras confirmar, y pasa a archivados.
- **CA-08 · RF-08:** Reactivo uno y vuelve a los activos.
- **CA-09 · RF-09:** Elimino uno sin movimientos; con movimientos se me ofrece archivar.
- **CA-10 · RF-10:** Al archivar o eliminar un predeterminado no cambia nada y se me explica.
- **CA-11 · RF-11:** Un cambio hecho en la app aparece al volver a la pestaña.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Con una familia con medios de pago | Según CA-01 |
| CA-02 | Con una familia con medios de pago | Según CA-02 |
| CA-03 | Con una familia con medios de pago | Según CA-03 |
| CA-04 | Con un Integrante | Según CA-04 |
| CA-05 | Con una familia con medios de pago | Según CA-05 |
| CA-06 | Con una familia con medios de pago | Según CA-06 |
| CA-07 | Con una familia con medios de pago | Según CA-07 |
| CA-08 | Con una familia con medios de pago | Según CA-08 |
| CA-09 | Con una familia con medios de pago | Según CA-09 |
| CA-10 | Con una familia con medios de pago | Según CA-10 |
| CA-11 | Con una familia con medios de pago | Según CA-11 |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna.

- Resuelto (2026-12-29): «Medios de pago» es una entrada del menú lateral, bajo «Categorías», y el medio
  predeterminado queda para la gestión de familias. SPEC aprobada.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

# SPEC: Cambiar el nombre y eliminar una familia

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

Desde la web, igual que en la app (022): el Propietario cambia el nombre de su familia o la elimina con
todo lo que contiene, después de ver los riesgos y escribir su nombre.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

«Mi familia» muestra el nombre sin poder cambiarlo. Quien es el único Propietario no puede salir ni
eliminar la familia. La 008 lo dejó fuera porque el backend no lo ofrecía; lo ofrecerá con la 022 de la app.
Ya existen, y se conservan: el aviso cuando una familia deja de estar en la lista, la regla de no quedarse
sin familias al salir y las transferencias separadas, que se cambian como un movimiento normal.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

Las reglas son las de la 022 de la app (`FamilyFinAIApp/docs/features/022-family-edit-delete/SPEC.md`);
entre paréntesis, su requisito.

- **RF-01:** El Propietario cambia el nombre en «Mi familia». Se ve al momento ahí y en el selector.
  El Integrante no ve la acción (RF-01, RF-02).
- **RF-02:** «Eliminar familia» está al final de «Mi familia», solo para el Propietario y separada del
  resto. Con una sola familia aparece deshabilitada con el motivo (RF-03, RF-11).
- **RF-03:** Primer paso: que no se puede deshacer, cuántos movimientos, presupuestos, categorías y medios
  de pago se eliminan, cuántas personas pierden el acceso y qué pasa con las transferencias (RF-04).
- **RF-04:** Segundo paso: escribir el nombre de la familia. «Eliminar definitivamente» solo se habilita si
  coincide (RF-05).
- **RF-05:** Al terminar se va a «Inicio» con la primera familia y el aviso «Se eliminó «X»» (RF-09).
- **RF-06:** Una transferencia con una familia eliminada muestra su nombre con «(familia eliminada)» y se
  edita o elimina como un movimiento normal (RF-08).
- **RF-07:** Los demás miembros, y las otras pestañas abiertas, ven el aviso de familia perdida que ya
  existe al actualizarse (RF-10).
- **RF-08:** Si el backend rechaza por rol o ya no se pertenece a la familia, se avisa y se actualiza (RF-12).

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

Lo mismo que en la 022 de la app: deshacer o papelera, archivar una familia, pedir la contraseña o la
aprobación de otros Propietarios, imagen o descripción, y eliminar la cuenta. Exportar los datos y eliminar
la única familia serán otra funcionalidad (023 de la app).

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. En «Mi familia» pulso «Cambiar nombre», lo corrijo y guardo.
2. Para eliminarla, pulso «Eliminar familia», leo los riesgos y continúo.
3. Escribo el nombre, pulso «Eliminar definitivamente» y llego a «Inicio» con mi primera familia.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- **Nombre:** las reglas del alta (008): de 1 a 60 caracteres, sin emojis y distinto del de mis otras
  familias. Guardar sin cambios cierra sin pedir nada.
- **Coincidencia al confirmar:** sin contar los espacios del borde; mayúsculas y tildes sí cuentan.
- **Cantidades:** las da el backend al abrir el aviso. Sin ellas no se puede continuar.
- Las cantidades y el nombre escrito no se guardan ni aparecen en la dirección.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Indicador de carga al pedir las cantidades. Un cambio a la vez; mientras se elimina no se puede cerrar. |
| Sin datos | Una familia vacía sigue los mismos pasos; se muestra solo lo que tiene. |
| Entrada inválida | Error junto al campo del nombre. Si la confirmación no coincide, el botón sigue deshabilitado, también con Enter. |
| Error o espera excesiva | Se conserva lo escrito. Si no se sabe si se eliminó, se consulta la lista de familias antes de permitir repetir. |
| Sin conexión o conexión interrumpida | No se cambia nada y se avisa. Un corte al eliminar se trata como en la fila anterior. |
| Cancelar o volver atrás | Atrás y Escape cierran sin eliminar. Un nombre cambiado sin guardar pide confirmar el descarte. |
| Cambiar de pestaña y regresar | Se conserva el paso y lo escrito. |
| Recargar la página | Se queda en «Mi familia» con los diálogos cerrados. |
| Abrir en otra pestaña o desde un enlace directo | Otra pestaña con la familia eliminada pasa a la primera y muestra el aviso. |
| Otros puntos aplicables de la guía | Teclado y lector de pantalla, 360 px, tema claro y oscuro, nombres de 60 caracteres. El peligro se dice con texto, no solo con color. |

**Puntos de la guía no aplicables y motivo:** ninguno.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- Mismas reglas, textos equivalentes y mismos resultados que en la app.
- El backend se despliega antes que la web.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Dado un Propietario, cuando guarda un nombre válido, entonces lo ve en «Mi familia» y en el selector.
- **CA-02 · RF-01:** Dado un nombre vacío, largo, con emojis o repetido, cuando guarda, entonces ve el motivo y no cambia.
- **CA-03 · RF-01, RF-02:** Dado un Integrante, entonces no ve cambiar el nombre ni eliminar.
- **CA-04 · RF-02:** Dada una sola familia, entonces eliminar está deshabilitada con el motivo.
- **CA-05 · RF-03:** Dada una familia con datos, miembros y transferencias, cuando pulsa eliminar, entonces ve las cantidades y los avisos.
- **CA-06 · RF-04:** Dado el segundo paso, cuando el texto no coincide, entonces no se puede eliminar, tampoco con Enter; cuando coincide, sí.
- **CA-07 · RF-03, RF-04:** Dado cualquiera de los pasos, cuando cancela, pulsa Escape o vuelve atrás, entonces no se elimina nada.
- **CA-08 · RF-05:** Dada una eliminación correcta, entonces ve «Inicio» con su primera familia y el aviso, sin el de familia perdida.
- **CA-09 · RF-06:** Dada una transferencia con una familia eliminada, entonces se lee «(familia eliminada)» y se puede editar y eliminar.
- **CA-10 · RF-07:** Dadas dos pestañas, cuando se elimina en una, entonces la otra, al volver a ella, muestra el aviso y otra familia.
- **CA-11 · RF-08:** Dado un Propietario que pasó a Integrante, cuando confirma, entonces se avisa y desaparecen las acciones.
- **CA-12 · RF-05:** Dado un corte al eliminar, cuando se consulta de nuevo, entonces se ve si la familia sigue o ya no está.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Cambiar el nombre | Nombre nuevo en los dos sitios |
| CA-02 | Probar cada caso | Error junto al campo, sin pedido |
| CA-03 | Entrar como Integrante | Sin las dos acciones |
| CA-04 | Cuenta con una familia | Botón deshabilitado y motivo |
| CA-05 | Comparar con los datos | Coinciden |
| CA-06 | Escribir con y sin errores | Un solo pedido, y solo si coincide |
| CA-07 | Cerrar de cada forma | Sin pedido |
| CA-08 | Eliminar | Aviso correcto |
| CA-09 | Abrir la otra familia | Texto y acciones |
| CA-10 | Dos pestañas | Aviso de familia perdida |
| CA-11 | Cambiar el rol desde la app | Nada eliminado |
| CA-12 | Cortar la red al confirmar | Estado real |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna. Se aplican las aprobadas para la app y, para la web, la persona aceptó el 2026-12-31:

- **P-01:** Los dos pasos ocurren en el mismo diálogo, sin dirección propia: recargar o abrir un enlace
  nunca deja a alguien ante la confirmación de eliminar.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

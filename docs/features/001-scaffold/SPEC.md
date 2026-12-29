# SPEC: Andamiaje de la web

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

Las personas que ya usan FamilyFin AI en el móvil necesitan una web para trabajar con los mismos datos
de sus familias desde el computador. Esta funcionalidad entrega solo el esqueleto: identidad visual,
menú de navegación y páginas vacías que las siguientes especificaciones completarán.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

No existe la web. La app Android ofrece las secciones Inicio, Movimientos, Reportes, Presupuestos e
IA, con una cabecera (familia activa, notificaciones y perfil), tema claro y oscuro según el sistema.
La referencia visual es `docs/DESIGN.md`.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

- **RF-01:** Al abrir la web se ve Inicio con la identidad de FamilyFin AI (nombre, icono, colores y
  tipografía de `docs/DESIGN.md`).
- **RF-02:** Un menú lateral ofrece Inicio, Movimientos, Reportes, Presupuestos e IA, en ese orden, e
  indica la sección actual.
- **RF-03:** Cada sección tiene dirección propia: recargar, abrir un enlace directo y usar atrás o
  adelante muestran la sección correspondiente.
- **RF-04:** Cada sección muestra una página provisional con su nombre, sin datos.
- **RF-05:** Una cabecera reserva el lugar del selector de familia, las notificaciones y el perfil, con
  contenido de ejemplo y sin acciones.
- **RF-06:** Una dirección que no existe muestra «Página no encontrada» con un enlace a Inicio.
- **RF-07:** El tema claro u oscuro sigue la preferencia del sistema, como en la app.
- **RF-08:** La web prioriza el computador. En ventanas estrechas (menos de 1024 px) el menú se pliega y se abre con un
  botón. Desde 360 px de ancho no hay contenido cortado ni desplazamiento horizontal.
- **RF-09:** Menú y cabecera se usan con teclado, con foco visible y etiquetas accesibles; un enlace
  permite saltar al contenido.
- **RF-10:** Los textos están en español y preparados para traducción.
- **RF-11:** La web funciona en las versiones actuales de Chrome, Safari, Firefox y Edge.
- **RF-12:** Cada cambio en el repositorio comprueba automáticamente la compilación, los tests y el
  estilo, y muestra si alguno falla.
- **RF-13:** La versión vacía queda publicada en una dirección pública con HTTPS.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

- Inicio de sesión y protección de las páginas (funcionalidad 2).
- Uso del backend y almacenamiento de datos en el navegador.
- Selector de familia, notificaciones y perfil reales (funcionalidades 3, 8 y 9).
- Contenido de las secciones (funcionalidades posteriores).

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. La persona abre la web y ve Inicio con menú lateral y cabecera.
2. Elige otra sección en el menú: cambia la página, la dirección y la opción marcada.
3. Recarga o vuelve atrás y ve la sección que corresponde a la dirección.

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Los datos de la cabecera son ejemplos estáticos y ficticios.
- No se usa el backend ni se guarda nada en el navegador.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | No aplica: no hay operaciones. |
| Sin datos | Cada sección muestra su página provisional. |
| Entrada inválida | Dirección inexistente: «Página no encontrada» (RF-06). |
| Error o espera excesiva | No aplica: no hay operaciones. |
| Sin conexión o conexión interrumpida | No aplica: fuera de alcance del andamiaje. |
| Cancelar o volver atrás | Atrás vuelve a la sección anterior. |
| Cambiar de pestaña y regresar | Se ve lo mismo que antes. |
| Recargar la página | Se mantiene la sección de la dirección. |
| Abrir en otra pestaña o desde un enlace directo | Muestra la sección de la dirección. |
| Otros puntos aplicables de la guía | Accesibilidad (RF-09), idiomas (RF-10), anchos (RF-08) y navegadores (RF-11). |

**Puntos de la guía no aplicables y motivo:** persistencia, conectividad, varias sesiones y privacidad
de datos, porque no hay datos ni sesión.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- React, TypeScript y Vite.
- Sistema visual de `docs/DESIGN.md`.
- Publicación en Render, como sitio estático.
- El repositorio es público: sin secretos ni datos reales.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Dado que abro la web, entonces veo Inicio con nombre, icono, colores y tipografía
  de FamilyFin AI.
- **CA-02 · RF-02, RF-04:** Cuando elijo cada una de las cinco opciones, entonces veo su página
  provisional y la opción queda marcada.
- **CA-03 · RF-03:** Dado que estoy en una sección, cuando recargo, abro su dirección en otra pestaña
  o uso atrás y adelante, entonces veo la sección que indica la dirección.
- **CA-04 · RF-05:** La cabecera aparece en las cinco secciones y sus elementos no ejecutan acciones.
- **CA-05 · RF-06:** Cuando abro una dirección inexistente, entonces veo «Página no encontrada» y
  puedo volver a Inicio.
- **CA-06 · RF-07:** Cuando cambio el tema del sistema, entonces la web cambia a claro u oscuro.
- **CA-07 · RF-08:** Con anchos de 360, 768 y 1280 px no hay contenido cortado, y bajo 1024 px el menú
  se abre y se cierra con su botón.
- **CA-08 · RF-09:** Puedo recorrer y activar el menú solo con teclado, viendo el foco, y saltar al
  contenido.
- **CA-09 · RF-10:** Todos los textos visibles y accesibles están en español y ninguno está fijo
  dentro de las pantallas.
- **CA-10 · RF-11:** En las versiones actuales de Chrome, Safari, Firefox y Edge se cumplen CA-01 a
  CA-08.
- **CA-11 · RF-12:** Cuando subo un cambio, se ejecutan las tres comprobaciones; si una falla, el
  cambio queda marcado como fallido.
- **CA-12 · RF-13:** Dada la dirección pública, cuando abro la raíz o el enlace directo de una
  sección, entonces veo la página correspondiente.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Abrir la raíz | Inicio con la identidad visual |
| CA-02 | Pulsar cada opción del menú | Página y marca correctas |
| CA-03 | Recargar, enlace directo, atrás y adelante | Sección según la dirección |
| CA-04 | Recorrer las secciones y pulsar la cabecera | Visible y sin efecto |
| CA-05 | Abrir una dirección inventada | Página no encontrada con enlace |
| CA-06 | Alternar el tema del sistema | La web sigue el tema |
| CA-07 | Probar los tres anchos | Sin cortes; menú plegable |
| CA-08 | Usar solo teclado | Foco visible y todo accesible |
| CA-09 | Revisar textos y etiquetas | Español y centralizados |
| CA-10 | Repetir las pruebas en los cuatro navegadores | Mismo comportamiento |
| CA-11 | Subir un cambio válido y otro que falle | Correcto y fallido, respectivamente |
| CA-12 | Abrir la dirección pública y un enlace directo | Página correspondiente |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna funcional. La herramienta de integración continua se elige en el PLAN.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

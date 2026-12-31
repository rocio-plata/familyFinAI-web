# SPEC: Registro con IA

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

Para cualquier miembro de una familia que quiere registrar sin rellenar todo el formulario: escribe
lo que pasó («gasté 18500 en la farmacia») o sube la foto de una boleta desde el computador, revisa
el movimiento que propone la IA y lo confirma. **La IA propone y la persona confirma**: nada se
guarda sin «Confirmar». Es lo mismo que la app (015, 017 y la parte de IA de 021), con la misma
cuota y las mismas sugerencias pendientes.

## Situación actual

<!-- Comportamiento actual relevante, limitación que queremos resolver y
comportamientos existentes que deben conservarse. No describas la arquitectura. -->

La sección «IA» solo muestra su título (001). Los movimientos y las transferencias entre familias se
registran a mano (006). El backend ya sugiere a partir de un texto (1 a 500 caracteres) o de una
imagen (JPEG, PNG o WebP, hasta 10 MB), lista las pendientes, las confirma sin duplicar, las
descarta e informa la cuota diaria. El registro a mano no cambia.

## Dentro del alcance

<!-- Requisitos concretos, con identificadores estables para vincularlos a
criterios, decisiones del plan y tareas. -->

**Texto**

- **RF-01:** «IA» muestra, para la familia activa, un campo de texto (1 a 500 caracteres, con
  contador y un ejemplo), «Sugerir», la cuota que queda y cuándo se renueva. Sin cuota, «Sugerir» se
  desactiva con el motivo y se ofrece «Registrar a mano».
- **RF-02:** La sugerencia se revisa en el formulario de movimiento, relleno con tipo, monto,
  concepto, categoría, etiqueta y fecha, con «Sugerido por IA», el texto original y, si la confianza
  es baja, «Revisa los datos: la IA no está segura». Todo se puede corregir.
- **RF-03:** «Confirmar» guarda lo que se ve en el formulario. «Descartar» pide confirmación. Cerrar
  sin ninguna de las dos la deja pendiente.

**Pendientes**

- **RF-04:** «IA» lista las sugerencias pendientes de la persona en esa familia, de texto, de boleta
  y de transferencia, con su monto y cuánto queda para que venzan; cada una se abre o se descarta.

**Boleta**

- **RF-05:** Subir una imagen eligiendo un archivo, arrastrándola o pegándola (P-02). Se ve en vista
  previa y no se envía ni gasta cuota hasta pulsar «Sugerir desde la boleta».
- **RF-06:** Antes de enviarla se reduce y se le quitan los metadatos (ubicación, dispositivo) y el
  nombre original.
- **RF-07:** La revisión es la de RF-02 con un gasto, el comercio como concepto y, mientras siga
  cargada en la página, la imagen (ampliable). Retomada desde pendientes muestra solo el comercio.

**Transferencias entre familias**

- **RF-08:** Un texto que mencione otra familia de la persona («pasé 50 mil a Casa») produce una
  sugerencia de transferencia, que se revisa en el formulario de transferencia, también con el tipo
  corregible. La categoría y etiqueta de la otra familia se rellenan con las de la última
  transferencia igual, si siguen activas. Si la familia no está clara o usa otra moneda, queda sin
  elegir y se explica.

## Fuera de alcance

<!-- Exclusiones acordadas, no deducidas por el agente. Si no hay exclusiones
adicionales, indícalo tras revisarlo con la persona. -->

Acordado:

- Dictado por voz (acordado en el ROADMAP).
- PDF, varios movimientos de un texto o boleta, y varias imágenes para una boleta.
- Recortar o girar la imagen en la web, y guardarla o adjuntarla al movimiento.
- Asistente de consultas y destacados (013) y propuestas, incluidas las transferencias frecuentes
  (014).

## Flujo de usuario

<!-- Cómo se inicia, qué hace el usuario y qué resultado obtiene.
Incluye pantallas afectadas, navegación y alternativas relevantes. -->

1. En «IA» la persona ve su cuota, el campo de texto, la zona para la boleta y las pendientes.
2. Escribe y pulsa «Sugerir», o añade una imagen y pulsa «Sugerir desde la boleta».
3. Se abre la revisión; corrige lo que haga falta y pulsa «Confirmar».
4. Se avisa del guardado, vuelve a «IA» y el movimiento está en «Movimientos».

## Datos y reglas de negocio

<!-- Información que necesita el usuario, campos obligatorios, validaciones,
límites y reglas como duplicados u orden de presentación. Describe significado
y comportamiento, sin diseñar tablas, DTO, DAO ni almacenamiento. -->

- Las sugerencias son de cada persona y familia; vencen a las 24 horas y las vencidas no se ven.
- La cuota (30 al día) la fija el backend y la comparten web y app; una sugerencia descartada ya la
  gastó.
- Medio de pago propuesto: el último usado en ese navegador para esa familia; si no, el
  predeterminado de la persona; si no, queda vacío.
- Lo que la IA no reconoce queda vacío. Una categoría o etiqueta archivada queda vacía; una fecha
  futura pasa a hoy; un monto en una moneda que ya no es la de la familia queda vacío con un aviso.
- Confianza baja: menor que 0,7.
- El texto y la imagen se envían a un servicio externo de IA, junto con la fecha, la moneda y los
  nombres de categorías, etiquetas y, para las transferencias, de las otras familias. Se avisa junto
  al campo y junto a la boleta.

## Comportamiento web y casos alternativos

<!-- Adapta la tabla usando WEB_GUIDELINES.md. Añade escenarios relevantes.
Marca No aplica con su motivo cuando corresponda. No presupongas soporte offline
ni conservación de todo el estado. Expresa resultados, no mecanismos técnicos. -->

| Situación | Comportamiento esperado |
| --- | --- |
| Carga o acción en curso | Indicador; no se puede repetir la acción. La cuota o las pendientes no bloquean el campo. |
| Sin datos | Sin pendientes, una frase que invita a escribir o subir una boleta. |
| Entrada inválida | Texto vacío o largo: «Sugerir» desactivado con el motivo. Texto sin movimiento reconocible o boleta ilegible: aviso, se conserva lo escrito o la imagen. Archivo que no es imagen o que el navegador no puede abrir: aviso y no se envía. |
| Error o espera excesiva | «Reintentar» sin perder el texto ni la imagen. Cuota agotada al enviar: se dice cuándo se renueva. Sugerencia vencida o ya resuelta: se avisa y sale de la lista. |
| Sin conexión o conexión interrumpida | Se avisa y no se envía. Al reintentar una confirmación no se duplica. |
| Cancelar o volver atrás | «Atrás» o cerrar la revisión la deja pendiente; con cambios, pide confirmar. |
| Cambiar de pestaña y regresar | Se actualizan la cuota y las pendientes; se conserva lo escrito y la imagen. |
| Recargar la página | El texto sin enviar y la imagen se pierden; el navegador avisa antes. Una revisión abierta se vuelve a abrir desde la pendiente, sin los cambios. |
| Abrir en otra pestaña o desde un enlace directo | Pide sesión. El enlace a una sugerencia abre su revisión; si ya no existe, se avisa. |
| Cambio de familia | Se descartan el texto y la imagen y se muestran las pendientes de la nueva. |
| Otros puntos aplicables de la guía | Teclado y lector de pantalla (subir la boleta sin arrastrar), 360 px, tema claro y oscuro, resultados anunciados. |

**Puntos de la guía no aplicables y motivo:** ninguno.

## Restricciones del pedido

<!-- Condiciones ya impuestas: compatibilidad, límites de alcance, requisitos
de accesibilidad o rendimiento medibles, o una tecnología expresamente exigida.
Ejemplo: Usar Room puede ser una restricción; el diseño de entidades va en PLAN.md.
No conviertas una preferencia del agente en una restricción. -->

- La IA nunca guarda sin confirmación y la web no contiene claves ni llama a proveedores de IA.
- Las mismas cuentas, sugerencias y cuota que la app; dinero en la unidad menor.
- Repositorio público: las boletas de prueba no llevan datos reales.

## Criterios de aceptación

<!-- Resultados observables que permitan decidir si se cumple cada requisito.
Incluye los casos alternativos acordados. No uses Funciona correctamente.
Repite el formato según sea necesario. -->

- **CA-01 · RF-01:** Veo la cuota y solo puedo enviar de 1 a 500 caracteres; sin cuota se explica.
- **CA-02 · RF-02:** Una frase abre el formulario relleno, con la marca de IA y el texto original.
- **CA-03 · RF-03:** Corrijo y confirmo: se guarda un solo movimiento con lo que se veía.
- **CA-04 · RF-03:** Cierro sin confirmar y queda pendiente; descartar pide confirmación y la quita.
- **CA-05 · RF-04:** Las pendientes hechas en la app se ven y confirman en la web, y al revés.
- **CA-06 · RF-05:** Añado una boleta de las tres formas; no gasta cuota hasta enviarla.
- **CA-07 · RF-06:** Lo enviado no lleva ubicación ni el nombre original y respeta la orientación.
- **CA-08 · RF-07:** Una boleta legible propone un gasto con el comercio y veo la imagen al revisar.
- **CA-09 · RF-08:** «Pasé 50 mil a Casa» propone una transferencia y al confirmar aparece en las
  dos familias.

## Cómo se comprueba el comportamiento

<!-- Una fila por criterio: escenario y resultado que debemos comprobar.
La selección de tests, herramientas, comandos y evidencias se desarrolla en PLAN.md.
No marques los criterios como superados durante la especificación. -->

| Criterio | Condiciones y pasos | Resultado esperado |
| --- | --- | --- |
| CA-01 | Texto vacío, 500 y 501 caracteres; cuota agotada | Botón y motivo |
| CA-02 | Enviar una frase con categorías existentes | Formulario relleno |
| CA-03 | Cambiar monto y categoría; pulsar dos veces | Un movimiento con esos valores |
| CA-04 | Cerrar; después descartar | Pendiente; luego desaparece |
| CA-05 | Crear en la app y abrir en la web, y al revés | La misma sugerencia |
| CA-06 | Elegir, arrastrar y pegar | Vista previa sin gastar cuota |
| CA-07 | Imagen girada y con ubicación | Sin metadatos y derecha |
| CA-08 | Boleta de prueba | Gasto sugerido con imagen a la vista |
| CA-09 | Dos familias con la misma moneda | Dos partes guardadas |

## Decisiones pendientes

<!-- Al resolverlas, actualiza las secciones afectadas. Escribe Ninguna cuando
no queden pendientes funcionales ni restricciones por decidir. -->

Ninguna pendiente. Aprobadas el 2026-12-30, con las exclusiones:

- **P-01:** Tres entregas, cada una utilizable: texto y pendientes; boleta; transferencias.
- **P-02:** La boleta se puede elegir, arrastrar o pegar (Cmd/Ctrl+V); en un teléfono el navegador
  ofrece además la cámara.
- **P-03:** El campo de texto y la boleta están directamente en «IA», sin el «+» de la app.
- **P-04:** En pantalla ancha, la imagen de la boleta se ve al lado del formulario.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el alcance está acordado, los flujos son coherentes, los puntos
web relevantes están cubiertos y cada requisito tiene criterios comprobables.
Resuelve las dudas y los marcadores pendientes. Mantén el diseño técnico en PLAN.md.
-->

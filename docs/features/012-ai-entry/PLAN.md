# PLAN: Registro con IA

**SPEC de referencia:** `docs/features/012-ai-entry/SPEC.md`
**Versión de la spec revisada:** aprobada el 2026-12-30
**Estado:** Aprobado <!-- Borrador | En revisión | Aprobado -->

<!-- PARA LA PERSONA
Copia esta plantilla como PLAN.md junto a la SPEC.md aprobada.
Este documento define la solución técnica. Una vez revisado, el agente puede
derivar TASKS.md con tareas, dependencias y comprobaciones.
-->

<!-- PARA EL AGENTE
- Lee la SPEC.md aprobada, las instrucciones del proyecto y WEB_GUIDELINES.md.
  Si falta un documento necesario o la spec no está aprobada, indícalo antes de avanzar.
- Inspecciona el repositorio. Referencia rutas verificadas y distingue las nuevas propuestas.
- Propón una solución proporcional al alcance y coherente con el proyecto.
  Reutiliza lo existente y justifica nuevas dependencias o cambios de arquitectura.
- Distingue hechos, decisiones confirmadas y propuestas. Consulta las decisiones
  no resueltas; haz pocas preguntas por vez y actualiza el plan con las respuestas.
- Referencia los requisitos y criterios por su ID, sin copiar toda la spec.
- Si una decisión cambia el comportamiento o alcance, vuelve a la spec y solicita
  confirmación. No resuelvas una duda de producto mediante una suposición técnica.
- Conserva estos comentarios. No implementes durante la planificación.
- Solicita aprobación antes de marcar el plan como Aprobado. La autorización
  para implementar debe ser explícita; no se deduce del estado de los documentos.
-->

## Contexto técnico verificado

<!-- Qué existe hoy y cómo participa en la funcionalidad. -->

| Componente o archivo existente | Ruta verificada | Responsabilidad y uso previsto |
| --- | --- | --- |
| Página «IA» provisional | `src/features/ai/AiPage.tsx` | Se sustituye; ruta `/ia` ya registrada |
| Formulario de movimiento | `src/features/movements/MovementFormDialog.tsx`, `formFields.tsx` | Se reutiliza para revisar |
| Formulario de transferencia | `src/features/movements/TransferFormDialog.tsx` | Se reutiliza para revisar |
| Diálogo | `src/shared/ui/FormDialog.tsx` | Gana un hueco lateral para la boleta (P-04) |
| Peticiones | `src/features/auth/api.ts` | Solo envía JSON: hay que admitir `FormData` |
| Último medio usado | `src/features/movements/lastMethod.ts` | Primera opción; después el predeterminado |
| Cabeceras | `render.yaml` (las aplica también `vite preview`) | `default-src 'self'` impide la vista previa `blob:` |

**Convenciones y patrón de referencia:** `useResource` para leer, textos en `src/shared/i18n/es.ts`,
CSS Modules y pruebas con `test-api.ts`, como en 006 y 011.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

La página «IA» lee la cuota y las pendientes, y envía el texto o la imagen. La sugerencia que
responde el backend se revisa en los formularios que ya existen, que reciben un modo «revisión»: con
qué valores empiezan, qué se muestra encima, cómo se descarta y a dónde se guarda (la confirmación de
la sugerencia en vez del alta). Cambiar el tipo en la revisión pasa de un formulario al otro, como en
el alta. La revisión abierta está en la dirección (`/ia?sugerencia=<id>`); como el backend no
consulta una sola, se busca entre las pendientes.

La imagen se prepara en el navegador: se abre respetando su orientación, se reduce a 2048 px de lado
mayor y se vuelve a generar como JPEG, lo que elimina los metadatos. Solo vive en memoria.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

No hay módulos: cambian carpetas de `src/features`.

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `features/ai/AiPage.tsx` | modificar | Cuota, texto, pendientes, boleta y aviso de privacidad | RF-01, RF-04, RF-05 |
| `features/ai/rules.ts` | crear | Valores iniciales de la revisión, vencimiento y confianza | RF-02, RF-04 |
| `features/ai/Review.tsx` | crear | Abre el formulario que toca y confirma o descarta | RF-02, RF-03, RF-07, RF-08 |
| `features/ai/Receipt.tsx`, `prepareImage.ts` | crear | Elegir, arrastrar, pegar, vista previa y preparación | RF-05, RF-06 |
| `MovementFormDialog.tsx`, `TransferFormDialog.tsx` | modificar | Modo revisión, sin cambiar el alta ni la edición | RF-02, RF-08 |
| `FormDialog.tsx` | modificar | Contenido lateral opcional | RF-07 |
| `auth/api.ts` | modificar | Enviar `FormData` sin `Content-Type` | RF-05 |
| `render.yaml` | modificar | Añadir `img-src 'self' blob:` | RF-05 |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

- **Modelos y contratos de entrada y salida:** `GET …/ai-usage`; `GET …/suggestions`;
  `POST …/suggestions/text` (`rawText`, `supportsTransfers` con dos familias o más);
  `POST …/suggestions/receipt` (multipart, campo `file`, `receipt.jpg`);
  `POST …/suggestions/:id/confirm` (todos los valores; con `transfer` si lo es); `DELETE …/:id`.
  Sin cambios de backend.
- **Identificadores, relaciones y restricciones:** sugerencias por persona y familia; las de
  transferencia traen sentido y la otra familia, o el motivo de que falte.
- **Origen de los datos mostrados y transformaciones:** respuestas del backend. La categoría de la
  otra familia sale de la última transferencia igual: se busca en los movimientos de los últimos 12
  meses y se leen sus dos partes.
- **Persistencia, consultas y actualizaciones:** no se guarda nada nuevo en el navegador.
- **Convivencia entre datos locales y remotos:** no aplica; no hay copia local.
- **Compatibilidad y migraciones de datos existentes:** no aplica.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** texto e imagen en la página; la revisión, en la
  dirección, así que «atrás» la cierra. Cambiar de familia reinicia la página.
- **Conservación y restauración del estado:** con texto o imagen sin enviar, el navegador avisa
  antes de recargar o cerrar (también vale al cambiar a otra sección de la web, donde se pierden).
- **Ejecución, concurrencia y cancelación de operaciones:** una sugerencia a la vez; una respuesta
  de otra familia se ignora.
- **Errores, reintentos y prevención de duplicados:** confirmar es idempotente en el backend, así
  que se reintenta sin comprobar antes. Sugerencia vencida, resuelta o inexistente: aviso y se
  recargan las pendientes. Si falla el envío de un texto o imagen, se conservan.
- **Otras consideraciones web aplicables y su solución:** la zona de arrastre es además un botón de
  archivo; resultados en regiones anunciadas; en pantalla estrecha la imagen va encima.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

- Sin librerías nuevas ni cambios de backend.
- La política de seguridad de contenido permite imágenes `blob:` (solo creadas por la propia web).
  Si las cabeceras de Render se configuraron a mano, habrá que cambiarla también allí; se comprueba
  tras publicar.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01 a CA-05 | Componentes con API simulada | jsdom | Resultado de `npm test` |
| CA-02 a CA-04 | Recorrido contra backend local con IA simulada (`fake`) | Memoria | Cuentas de prueba |
| CA-06 a CA-08 | Componentes; la preparación de la imagen, en navegador real | Imagen sintética con metadatos | Playwright |
| CA-09 | Componentes y recorrido local, si el proveedor `fake` produce transferencias; si no, solo simulado y en el sitio publicado | Dos familias | Resultado |

**Comprobaciones de regresión:** alta y edición de movimientos y transferencias; el resto de pruebas.

**Comandos verificados para compilar y ejecutar tests:** `npm run lint`, `npm run build`, `npm test`,
`npx playwright test --project=chrome --project=webkit`.

**Pruebas en navegador:** Chrome y WebKit, 1280 y 360 px, claro y oscuro, con accesibilidad.

**Limitaciones del entorno:** la calidad de la IA real (texto y boleta) solo se comprueba en el sitio
publicado, con boletas sin datos sensibles; el lector de pantalla no se prueba aquí.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

Tres entregas (P-01), cada una con su PR; al publicar cada una se verifica antes de la siguiente.

1. Texto y pendientes: reglas, página, revisión y confirmación.
2. Boleta: peticiones multipart, preparación de la imagen, cabecera y vista lateral.
3. Transferencias: revisión en el formulario de transferencia y categoría de la otra familia.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** tocar formularios en uso (modo revisión aparte y sus pruebas
  actuales sin cambios); un navegador que no abra HEIC avisa y no envía; la búsqueda de la última
  transferencia igual no mira más de 12 meses atrás.
- **Decisiones pendientes:** ninguna; el cambio de la política de contenido se aprobó el 2026-12-30.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

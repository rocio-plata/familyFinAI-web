# TASKS: Registro con IA

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-30)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| **Entrega 1: texto y pendientes** | | | | | |
| T-01 | «IA»: cuota, texto, pedir la sugerencia y lista de pendientes con descarte | — | CA-01, CA-04, CA-05 | Pruebas de reglas y componentes | Hecha |
| T-02 | Revisar en el formulario de movimiento, confirmar, descartar y enlace a la sugerencia | T-01 | CA-02 a CA-05 | Componentes y backend local | Hecha |
| T-03 | Navegador, documentación y PR | T-02 | CA-01 a CA-05 | Playwright, PR y sitio publicado | Hecha |
| **Entrega 2: boleta** | | | | | |
| T-04 | Elegir, arrastrar y pegar; preparar la imagen; enviarla; cabecera de contenido | T-03 | CA-06, CA-07 | Componentes y navegador real | Hecha |
| T-05 | Revisión con la imagen al lado, navegador y PR | T-04 | CA-08 | Componentes, Playwright, PR y sitio publicado | Hecha |
| **Entrega 3: transferencias** | | | | | |
| T-06 | Revisar como transferencia, cambiar de tipo y categoría de la otra familia | T-05 | CA-09 | Componentes y backend local | Hecha |
| T-07 | Navegador, documentación y PR | T-06 | Todos | Playwright, PR y sitio publicado | Hecha |

## Evidencia
- **T-01 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (333) y Playwright en Chrome y
  WebKit (122). Contra un backend local en memoria con IA simulada: sugerir, ver la pendiente y
  descartarla, a 1280 y 360 px. Boletas, transferencias y los fallos, solo con API simulada. Las
  pendientes aún no se abren (T-02).
- **T-02 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (342) y Playwright en Chrome y
  WebKit (122). Contra un backend local en memoria con IA simulada: sugerir, revisar, cerrar con
  «atrás», abrir desde pendientes, confirmar y verlo en «Movimientos», a 1280 y 360 px. Archivados,
  otra moneda, boletas de la app, fallos y descarte desde la revisión, solo con API simulada. Las
  transferencias sugeridas no se abren hasta la T-06. CA-05 con la app real, por verificar.

- **T-03 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (342), Playwright en Chrome y
  WebKit (126, con accesibilidad y 360 px en claro y oscuro) y `npm audit --omit=dev` sin
  vulnerabilidades. Pendiente: verificar en el sitio publicado, con la IA real. El lector de pantalla
  no se probó.
- **T-03 (2026-12-30):** PR 19 mergeado; la usuaria probó la entrega 1 en el sitio publicado y funciona.
- **T-04 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (348) y Playwright en Chrome y
  WebKit (128). En navegador real: una foto con metadatos sale girada, reducida, como `receipt.jpg` y
  sin nada del original (Safari añade su bloque técnico con el tamaño), y la política de contenido
  deja ver la vista previa. Contra un backend local en memoria con IA simulada: subir, ver, sugerir y
  dejar pendiente, a 1280 y 360 px. Arrastrar y pegar, solo en pruebas de componentes. HEIC, sin
  probar.
- **T-05 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (350), Playwright en Chrome y
  WebKit (132, con la revisión y su foto a 360 y 1280 px) y `npm audit --omit=dev` sin
  vulnerabilidades. Contra un backend local en memoria con IA simulada: la foto al lado en ancho y
  encima en estrecho. Pendiente: verificar en el sitio publicado, con la IA real y las cabeceras de
  Render. HEIC y el lector de pantalla no se probaron.
- **T-06 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (355) y Playwright en Chrome y
  WebKit (132). Contra un backend local en memoria con IA simulada y dos familias: «pasé 50000 a
  Casa» propone la transferencia, se confirma y la siguiente igual trae la categoría de «Casa», a
  1280 y 360 px. Familia poco clara y cambio de tipo, solo con API simulada. La categoría anterior se
  busca en los últimos 12 meses. Empezada antes de verificar la entrega 2 en el sitio publicado.
- **T-05 (2026-12-31):** PR 20 mergeado; la usuaria probó la boleta en el sitio publicado y funciona.
- **T-07 (2026-12-31):** `npm run lint`, `npm run build`, `npm test` (355), Playwright en Chrome y
  WebKit (134, con la revisión de una transferencia a 360 px) y `npm audit --omit=dev` sin
  vulnerabilidades. Pendiente: verificar en el sitio publicado, con la IA real.
- **T-07 (2026-12-31):** PR 21 mergeado; la usuaria probó las transferencias en el sitio publicado y funcionan.

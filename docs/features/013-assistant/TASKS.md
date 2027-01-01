# TASKS: Asistente y destacados del mes

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-31)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| **Entrega 1: destacados** | | | | | |
| T-01 | Reglas de los hallazgos | — | CA-01 a CA-04 | Pruebas unitarias con los casos de la app | Hecha |
| T-02 | «Lo destacado del mes» en «IA» | T-01 | CA-01, CA-03, CA-04 | Componentes y backend local | Hecha |
| T-03 | Navegador, documentación y PR | T-02 | CA-01 a CA-04 | Playwright, PR y sitio publicado | Hecha |
| **Entrega 2: Asistente** | | | | | |
| T-04 | Chat: ruta, preguntar, cifras, cuota, ejemplos y errores | T-03 | CA-05, CA-06, CA-08, CA-09 | Componentes y backend local | Hecha |
| T-05 | Contexto, conversación conservada y «Nueva conversación» | T-04 | CA-07, CA-10 | Componentes y backend local | Hecha |
| T-06 | Navegador, documentación y PR | T-05 | Todos | Playwright, PR y sitio publicado | Hecha |

## Evidencia
- **T-01 (2026-12-31):** pruebas portadas de la app (sin la proyección, que es de la 014) vistas
  fallar antes de escribir las reglas. `npm run lint`, `npm run build` y `npm test` (375).
- **T-02 (2026-12-31):** `npm run lint`, `npm run build`, `npm test` (378) y Playwright en Chrome y
  WebKit (134). Contra un backend local en memoria: presupuesto excedido, totales, variaciones y
  mayor gasto, al lado a 1280 px y encima a 360 px; el mayor gasto abre su movimiento. «Cerca» y los
  fallos, solo con datos simulados.
- **T-03 (2026-12-31):** `npm run lint`, `npm run build`, `npm test` (378), Playwright en Chrome y
  WebKit (138, con los destacados a 360 y 1280 px) y `npm audit --omit=dev` sin vulnerabilidades.
  Pendiente: verificar en el sitio publicado. El lector de pantalla no se probó.
- **T-04 (2026-12-31):** `npm run lint`, `npm run build`, `npm test` (385) y Playwright en Chrome y
  WebKit (138). Contra un backend local en memoria con el asistente simulado: un ejemplo, una
  respuesta con sus cifras, una sin datos y la cuota, a 1280 y 360 px. Cuota agotada y servicio
  caído, solo con API simulada. Todavía no se envían los turnos anteriores (T-05). Empezada antes de
  verificar la entrega 1 en el sitio publicado.
- **T-05 (2026-12-31):** `npm run lint`, `npm run build`, `npm test` (391) y Playwright en Chrome y
  WebKit (138). Contra un backend local en memoria: se envían los turnos anteriores y el backend los
  acepta; la conversación sigue al ir a «Movimientos» y volver, y se pierde al recargar. El asistente
  simulado no entiende preguntas encadenadas: que «¿y el mes pasado?» responda sobre el mes pasado
  solo se puede ver en el sitio publicado. Cambio de familia y cierre de sesión, sin prueba propia.
- **T-06 (2026-12-31):** `npm run lint`, `npm run build`, `npm test` (391), Playwright en Chrome y
  WebKit (144, con el chat a 360 y 1280 px, claro y oscuro) y `npm audit --omit=dev` sin
  vulnerabilidades. Pendiente: verificar en el sitio publicado, con el asistente real. El lector de
  pantalla no se probó.
- **T-03 (2026-12-31):** PR 22 mergeado; la usuaria probó los destacados en el sitio publicado y funcionan.
- **T-06 (2026-12-31):** PR 23 mergeado; la usuaria probó el chat en el sitio publicado y funciona.

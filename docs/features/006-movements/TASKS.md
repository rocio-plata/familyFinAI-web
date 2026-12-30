# TASKS: Movimientos

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-30)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| T-01 | Backend: consultar un movimiento por id (`feat/get-financial-item`) | — | CA-10 | Unitarias, integración, e2e y publicación | Hecha |
| T-02 | Montos, fechas, lista del mes, resumen y filtro (`feat/movements`) | — | CA-01 a CA-04 | Reglas y componentes | Hecha |
| T-03 | Alta | T-02 | CA-05 a CA-09 | Componentes y backend local | Hecha |
| T-04 | Detalle, edición y eliminación | T-01, T-03 | CA-10 a CA-12, CA-17 | Componentes y backend local | Hecha |
| T-05 | Navegador, documentación y primer PR | T-04 | CA-01 a CA-12, CA-17 | Playwright, PR y sitio publicado | Hecha |
| T-06 | Transferencias (`feat/transfers`) y segundo PR | T-05 | CA-13 a CA-16 | Componentes, dos familias, PR | Hecha |

## Evidencia

- **T-01 (2026-12-30):** prueba de la ruta escrita antes y luego en verde; unitarias, integración, e2e, build y lint del backend en verde. Falta el PR y la publicación.
- **T-02 (2026-12-30):** pruebas y luego código; 162 de reglas y componentes, 84 de navegador en Chrome y WebKit (lista a 360 px, claro y oscuro), lint y build en verde. Contra un backend local en memoria: mes vacío, resumen con un gasto y un ingreso y mes anterior.
- **T-03 (2026-12-30):** pruebas y luego código; 180 de reglas y componentes, 88 de navegador en Chrome y WebKit (alta a 360 px, claro y oscuro, y foco de vuelta), lint y build en verde. Contra un backend local en memoria: alta desde «Inicio» con sumas, medio propuesto, ingreso de ayer con observaciones. Corregido de paso que asomara contenido bajo los botones de los diálogos.
- **T-04 (2026-12-30):** pruebas y luego código; 188 de reglas y componentes, 92 de navegador en Chrome y WebKit (detalle a 360 y 1280 px), lint y build en verde. Contra un backend local en memoria: recargar el detalle, editar monto, concepto, categoría y observaciones, y eliminar. El PR del backend (T-01) está mergeado. Las transferencias unidas quedan sin acciones hasta la T-06.
- **T-05 (2026-12-30):** guía del proyecto y copia del contrato actualizadas; lint, build, 188 de reglas y componentes, 92 de navegador en Chrome y WebKit y `npm audit --omit=dev` sin vulnerabilidades. Falta la CI, la publicación y comparar las cifras con la app (CA-03 y CA-17).
- **T-06 (2026-12-30):** pruebas y luego código; 198 de reglas y componentes, 96 de navegador en Chrome y WebKit (formulario a 360 px, claro y oscuro), lint y build en verde. Contra un backend local en memoria con dos familias: crear, editar monto y observaciones, y eliminar; en los dos lados se propuso el medio «Transferencia». Falta el PR, la publicación y verlo desde la segunda familia y desde la app.
- **Verificación (2026-12-30):** la usuaria probó los movimientos y las transferencias en el sitio publicado y funciona todo.

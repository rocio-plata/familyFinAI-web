# TASKS: Dashboard

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-30)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| T-01 | Reglas de cálculo: totales, reparto, porcentaje y comparación | — | CA-02, CA-04 a CA-07, CA-09 | Pruebas de reglas | Hecha |
| T-02 | «Inicio»: mes, totales, tipo, gráfico y comparación | T-01 | CA-01 a CA-06 | Pruebas de componentes | Hecha |
| T-03 | Tarjetas por categoría y medio de pago, con alta desde una categoría | T-02 | CA-07 a CA-11 | Pruebas de componentes y backend local | Hecha |
| T-04 | Navegador, documentación y PR | T-03 | Todos | Playwright, PR y sitio publicado | Hecha |

## Evidencia

- **T-01 (2026-12-30):** pruebas y luego código (`features/dashboard/rules.ts`, portado de la app); 209 de reglas y componentes, lint y build en verde.
- **T-02 (2026-12-30):** pruebas y luego código; 216 de reglas y componentes, 106 de navegador en Chrome y WebKit («Inicio» a 360 y 1280 px, claro y oscuro), lint y build en verde. Contra un backend local: dos gastos y un ingreso dan los totales, el porcentaje y el anillo esperados. Una prueba de «Categorías» que parte de «Inicio» necesitó una respuesta simulada más.
- **T-03 (2026-12-30):** pruebas y luego código; 220 de reglas y componentes, 106 de navegador en Chrome y WebKit, lint y build en verde. Contra un backend local: desde «Salud» el formulario abre con esa categoría y al guardar se actualizan totales, gráfico y tarjetas. Una prueba de «Medios de pago» que parte de «Inicio» necesitó una respuesta simulada más.
- **T-04 (2026-12-30):** guía del proyecto y roadmap actualizados; lint, build, 220 de reglas y componentes, 106 de navegador en Chrome y WebKit y `npm audit --omit=dev` sin vulnerabilidades. Falta la CI, la publicación y comparar las cifras con la app.
- **Verificación (2026-12-30):** la usuaria comparó el sitio publicado con la app y todo coincide.

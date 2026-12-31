# TASKS: Presupuestos

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-30)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| T-01 | Consultar el mes: selector, resumen, filas con estado y «Sin presupuesto» | — | CA-01, CA-06 a CA-08, CA-10 a CA-12 | Pruebas de reglas y componentes | Hecha |
| T-02 | Crear, cambiar y quitar | T-01 | CA-02, CA-03, CA-05, CA-09, CA-11 | Pruebas de componentes y backend local | Hecha |
| T-03 | Copiar el mes anterior | T-02 | CA-04 | Pruebas de componentes y backend local | Hecha |
| T-04 | Navegador, documentación y PR | T-03 | Todos | Playwright, dos cuentas, PR y sitio publicado | Hecha |

## Evidencia
- **T-01 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (290) y Playwright en Chrome y
  WebKit (114). Contra un backend local en memoria: dos presupuestos y tres gastos, con los estados
  cerca y excedido, el resumen y «Sin presupuesto», a 1280 y 360 px.
- **T-02 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (296) y Playwright en Chrome y
  WebKit (114). Contra un backend local en memoria: crear, cambiar, quitar y pasar al mes siguiente.
  El rol Integrante, el duplicado, la falta de conexión y el mes pasado, solo con API simulada.
- **T-03 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (301) y Playwright en Chrome y
  WebKit. Contra un backend local en memoria: copiar al mes siguiente con una categoría archivada,
  que se omitió. La otra moneda, la falta de conexión y los rechazos, solo con API simulada.
- **T-04 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (301), Playwright en Chrome y
  WebKit (118, con accesibilidad y 360 px en claro y oscuro) y `npm audit --omit=dev` sin
  vulnerabilidades. Dos cuentas en un backend local: el Integrante creó un presupuesto y la
  Propietaria lo vio. Pendiente: verificar en el sitio publicado. El lector de pantalla no se probó.
- **T-04 (2026-12-30):** PR 17 mergeado; la usuaria probó Presupuestos en el sitio publicado y funciona.

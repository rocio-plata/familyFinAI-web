# TASKS: Reportes

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-30)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| T-01 | Consultar el mes: tipo, agrupación, total y grupos con porcentaje | — | CA-01 a CA-03 | Pruebas de reglas y componentes | Hecha |
| T-02 | Filtros | T-01 | CA-04 | Pruebas de reglas y componentes | Hecha |
| T-03 | Movimientos de un monto y su detalle | T-02 | CA-05 | Pruebas de componentes y backend local | Hecha |
| T-04 | Comparación y gráfico | T-03 | CA-06, CA-07 | Pruebas de reglas, componentes y backend local | Hecha |
| T-05 | Navegador, documentación y PR | T-04 | Todos | Playwright, PR y sitio publicado | Hecha |

## Evidencia
- **T-01 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (309) y Playwright en Chrome y
  WebKit (118). Contra un backend local en memoria: tres gastos, agrupados por categoría y por
  etiqueta, a 1280 y 360 px. Las tarjetas en pantallas estrechas llegan con las columnas de la T-04.
- **T-02 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (315) y Playwright en Chrome y
  WebKit (118). Contra un backend local en memoria: filtrar por dos categorías. Las etiquetas, los
  medios de pago y lo archivado, solo con API simulada.
- **T-03 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (318) y Playwright en Chrome y
  WebKit (118). Contra un backend local en memoria: lista de un grupo, detalle y «atrás» hasta el
  reporte, a 1280 y 360 px. Eliminar desde el detalle, solo con API simulada; editar desde aquí no
  tiene prueba propia (es el mismo detalle de «Movimientos»).
- **T-04 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (324) y Playwright en Chrome y
  WebKit (118). Contra un backend local en memoria: comparación con el mes anterior y gráfico de 6
  meses, a 1280 y 360 px. Elegir otro mes, 12 meses, los fallos y la otra moneda, solo con API
  simulada. `useResource` ya no muestra los datos de una dirección anterior al cambiar de consulta.
- **T-05 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (324), Playwright en Chrome y
  WebKit (122, con accesibilidad y 360 px en claro y oscuro) y `npm audit --omit=dev` sin
  vulnerabilidades. Pendiente: verificar en el sitio publicado. El lector de pantalla no se probó.
- **T-05 (2026-12-30):** PR 18 mergeado; la usuaria probó Reportes en el sitio publicado y funciona.

# TASKS: Bandeja de propuestas

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2027-01-01)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| **Entrega 1: lo que falta por registrar** | | | | | |
| T-01 | Reglas de gastos y transferencias que faltan, y descartes | — | CA-02, CA-03, CA-07 | Pruebas unitarias con los casos de la app | Hecha |
| T-02 | Bandeja en «IA»: tarjetas, descartar y registrar un gasto | T-01 | CA-01, CA-02, CA-07 | Componentes y backend local | Hecha |
| T-03 | Registrar una transferencia frecuente | T-02 | CA-03 | Componentes y backend local | Hecha |
| T-04 | Navegador, documentación y PR | T-03 | CA-01 a CA-03, CA-07 | Playwright, PR y sitio publicado | Hecha |
| **Entrega 2: presupuestos del mes** | | | | | |
| T-05 | Reglas de la propuesta de presupuestos | T-04 | CA-04 | Pruebas unitarias | Hecha |
| T-06 | Revisar y crear, con fallos parciales | T-05 | CA-04, CA-05 | Componentes y backend local | Hecha |
| T-07 | Navegador, documentación y PR | T-06 | CA-04, CA-05 | Playwright, PR y sitio publicado | Hecha |
| **Entrega 3: ordenar categorías y proyección** | | | | | |
| T-08 | Ordenar categorías: reglas y diálogo | T-07 | CA-06 | Unitarias, componentes y backend local | Hecha |
| T-09 | Proyección en «Lo destacado» | T-08 | CA-08 | Unitarias y componentes | Hecha |
| T-10 | Navegador, documentación y PR | T-09 | Todos | Playwright, PR y sitio publicado | En curso |

## Evidencia
- **T-01 (2027-01-01):** casos portados de la app (recurrente, transferencia, concepto y descartes),
  vistos fallar antes de escribir el código. Las reglas de presupuestos y de ordenar categorías llegan
  en T-05 y T-08. `npm run lint`, `npm run build` y `npm test` (410).
- **T-02 (2027-01-01):** `npm run lint`, `npm run build` y `npm test` (416). Contra el backend local,
  con el reloj del navegador en el 12 de diciembre: la tarjeta aparece, al registrar desaparece y a
  360 px no hay desplazamiento lateral.
- **T-03 (2027-01-01):** `npm run lint`, `npm run build` y `npm test` (418). Contra el backend local
  con dos familias y el reloj del navegador en el 12 de diciembre: la tarjeta aparece, al guardar se
  crea también el ingreso en la otra familia y la tarjeta desaparece.
- **T-04 (2027-01-01):** `npm run lint`, `npm run build`, `npm test` (418), Playwright en Chrome y
  WebKit (150) y `npm audit --omit=dev`. Pendiente: verificar en el sitio publicado. El lector de
  pantalla no se probó.
- **T-04 (2027-01-01):** PR 24 mergeado; la usuaria revisó la sección en el sitio publicado y se ve bien.
- **T-05 (2027-01-01):** casos portados de la app, vistos fallar antes de escribir las reglas.
  `npm run lint`, `npm run build` y `npm test` (425).
- **T-06 (2027-01-01):** `npm run lint`, `npm run build` y `npm test` (431). Contra el backend local:
  con gastos de 300.000, 310.000 y 345.000 propone 320.000, se crean los presupuestos, la tarjeta
  desaparece y el diálogo cabe a 360 px.
- **T-07 (2027-01-01):** `npm run lint`, `npm run build`, `npm test` (431), Playwright en Chrome y
  WebKit (156) y `npm audit --omit=dev`. Pendiente: verificar en el sitio publicado. El lector de
  pantalla no se probó.
- **T-07 (2027-01-01):** PR 25 mergeado; la usuaria revisó la propuesta en el sitio publicado y se ve bien.
- **T-08 (2027-01-01):** casos portados de la app, vistos fallar antes de escribir el código.
  `npm run lint`, `npm run build` y `npm test` (442). Contra el backend local: con 9 «Uber» en una
  categoría y 3 en otra propone moverlos, quedan los 12 en la habitual y el diálogo cabe a 360 px.
- **T-09 (2027-01-01):** casos portados de la app, vistos fallar antes de escribir la regla.
  `npm run lint`, `npm run build` y `npm test` (447).
- **T-10 (2027-01-01):** `npm run lint`, `npm run build`, `npm test` (447), Playwright en Chrome y
  WebKit (162) y `npm audit --omit=dev`. Pendiente: verificar en el sitio publicado. El lector de
  pantalla no se probó.

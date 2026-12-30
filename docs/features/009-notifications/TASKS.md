# TASKS: Notificaciones

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-30)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| T-01 | Página «Notificaciones»: lista, aceptar, rechazar y redirección | — | CA-01 a CA-04 | Pruebas de reglas y componentes | Hecha |
| T-02 | Leídas, contador, «Cargar más» y actualización | T-01 | CA-05 a CA-08 | Pruebas de componentes y dos cuentas locales | Hecha |
| T-03 | Navegador, documentación y PR | T-02 | Todos | Playwright, PR y sitio publicado | Hecha |

## Evidencia
- **T-01 y T-02 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (280) y Playwright en
  Chrome y WebKit. Contra un backend local en memoria con dos cuentas: recibir, aceptar, ver la
  respuesta y marcarla como leída. «Cargar más» y las vencidas, solo con API simulada.
- **T-03 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (280), Playwright en Chrome y
  WebKit (114) y `npm audit --omit=dev` sin vulnerabilidades. Pendiente: verificar en el sitio
  publicado tras el merge. El lector de pantalla no se probó.
- **T-03 (2026-12-30):** PR 16 mergeado; la usuaria probó el sitio publicado y todo funciona.

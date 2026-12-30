# TASKS: Gestión de familias

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-30)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| T-01 | Selector: número de miembros, orden, crear familia y sin familias | — | CA-01 a CA-03, CA-13 | Pruebas de componentes | Hecha |
| T-02 | «Mi familia»: miembros, roles, quitar y salir | T-01 | CA-04 a CA-06, CA-12, CA-14 | Pruebas de reglas y componentes | Hecha |
| T-03 | Moneda y medio de pago predeterminado | T-02 | CA-07, CA-08 | Pruebas de componentes y backend local | Hecha |
| T-04 | Navegador, documentación y primer PR | T-03 | CA-01 a CA-08 | Playwright, PR y sitio publicado | Hecha |
| T-05 | Invitaciones enviadas y recibidas | T-04 | CA-09 a CA-11 | Pruebas de componentes y dos cuentas locales | Hecha |
| T-06 | Navegador, documentación y segundo PR | T-05 | Todos | Playwright, PR y sitio publicado | Hecha |

## Evidencia

- **T-01 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (230) y Playwright en Chrome y
  WebKit (110). Contra un backend local en memoria: crear, ordenar y abrir una pestaña nueva en la
  favorita. «Mi familia» queda como página vacía hasta la T-02.
- **T-02 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (242) y Playwright en Chrome y
  WebKit (114). Contra un backend local en memoria con dos cuentas: cambiar un rol, quitar, salir y
  los bloqueos del único Propietario.
- **T-03 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (253) y Playwright en Chrome y
  WebKit (114). Contra un backend local en memoria: cambiar el predeterminado y verlo al recargar,
  cambiar la moneda a USD y ver el bloqueo tras registrar un movimiento.
- **T-04 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (253), Playwright en Chrome y
  WebKit (114) y `npm audit --omit=dev` sin vulnerabilidades. Publicada con el PR 14 y verificada por la
  usuaria en el sitio publicado. El lector de pantalla no se probó.
- **T-05 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (265) y Playwright en Chrome y
  WebKit (114). Contra un backend local en memoria con dos cuentas: invitar, verlo en la campana de la
  otra cuenta, aceptar, cambiar a la familia y revocar otra invitación. El rechazo y las vencidas
  quedan cubiertos por pruebas de componentes.
- **T-06 (2026-12-30):** `npm run lint`, `npm run build`, `npm test` (265), Playwright en Chrome y
  WebKit (114) y `npm audit --omit=dev` sin vulnerabilidades. Publicada con el PR 15 y verificada por
  la usuaria en el sitio publicado. El lector de pantalla no se probó.

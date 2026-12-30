# TASKS: Medios de pago

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-29)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| T-01 | Errores comunes, menú y lista con archivados | — | CA-01 a CA-04 | Componentes y navegador | Hecha |
| T-02 | Crear y renombrar | T-01 | CA-05, CA-06 | Componentes y backend local | Pendiente |
| T-03 | Archivar, reactivar y eliminar | T-02 | CA-07 a CA-10 | Componentes y backend local | Pendiente |
| T-04 | Pruebas de navegador, documentación y publicación | T-03 | Todos (CA-11 incluido) | Playwright, PR y sitio publicado | Pendiente |

## Evidencia

- **T-01 (2026-12-29):** pruebas escritas antes y luego en verde; 133 de reglas y componentes, 76 de navegador en Chrome y WebKit (lista a 360 px, claro y oscuro), lint y build en verde. No probado contra un backend real.

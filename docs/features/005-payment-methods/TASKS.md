# TASKS: Medios de pago

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-29)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| T-01 | Errores comunes, menú y lista con archivados | — | CA-01 a CA-04 | Componentes y navegador | Hecha |
| T-02 | Crear y renombrar | T-01 | CA-05, CA-06 | Componentes y backend local | Hecha |
| T-03 | Archivar, reactivar y eliminar | T-02 | CA-07 a CA-10 | Componentes y backend local | Hecha |
| T-04 | Pruebas de navegador, documentación y publicación | T-03 | Todos (CA-11 incluido) | Playwright, PR y sitio publicado | Hecha |

## Evidencia

- **T-01 (2026-12-29):** pruebas escritas antes y luego en verde; 133 de reglas y componentes, 76 de navegador en Chrome y WebKit (lista a 360 px, claro y oscuro), lint y build en verde. No probado contra un backend real.
- **T-02 (2026-12-29):** pruebas escritas antes y luego en verde; 139 de reglas y componentes, 78 de navegador en Chrome y WebKit (formulario a 360 px y foco de vuelta), lint y build en verde. Contra un backend local en memoria: crear, nombre repetido, renombrar y recargar.
- **T-03 (2026-12-29):** pruebas escritas antes y luego en verde; 148 de reglas y componentes, 80 de navegador en Chrome y WebKit (confirmación a 360 px y foco), lint y build en verde. Contra un backend local en memoria: archivar y eliminar un predeterminado, eliminar uno con movimientos y archivarlo, reactivar y eliminar. A 360 px los botones bajan bajo el nombre.
- **T-04 (2026-12-29):** lint, build, 148 de reglas y componentes, 80 de navegador en Chrome y WebKit y `npm audit --omit=dev` sin vulnerabilidades; guía del proyecto y copia del contrato actualizadas. Falta la CI, la publicación y comparar con la app que un cambio aparece al volver a la pestaña (CA-11).
- **Verificación (2026-12-30):** la usuaria probó la función en el sitio publicado y funciona bien.

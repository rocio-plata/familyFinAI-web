# TASKS: Categorías y etiquetas

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-29)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| T-01 | Menú, lista con iconos y colores, archivadas y búsqueda | — | CA-01 a CA-04 | Reglas y componentes | Hecha |
| T-02 | Detalle, direcciones y recarga | T-01 | CA-05, CA-06 | Componentes y navegador | Hecha |
| T-03 | Crear y editar | T-02 | CA-07, CA-08 | Componentes y backend local | Hecha |
| T-04 | Archivar, reactivar y eliminar | T-03 | CA-09, CA-10, CA-13 | Componentes y backend local | Hecha |
| T-05 | Etiquetas | T-04 | CA-12 | Componentes y backend local | Hecha |
| T-06 | Reordenar categorías y etiquetas | T-05 | CA-11 | Componentes, navegador y backend local | Hecha |
| T-07 | Pruebas de navegador, documentación y publicación | T-06 | Todos | Playwright, PR y sitio publicado | Hecha |

## Evidencia

- **T-01 y T-02 (2026-12-29):** pruebas escritas antes y luego en verde; 92 de reglas y componentes, 56 de navegador en Chrome y WebKit (con las categorías en claro, oscuro y 360 px), lint y build en verde. No probado contra un backend real. Incluido en el commit de la lista y el detalle.
- **T-03 (2026-12-29):** pruebas escritas antes y luego en verde; 100 de reglas y componentes, 60 de navegador en Chrome y WebKit (formulario a 360 px, claro y oscuro, teclado y foco de vuelta), lint y build en verde. Contra un backend local en memoria: crear con icono y color, nombre repetido, editar quitándolos y recargar. No probado con lector de pantalla.
- **T-04 (2026-12-29):** pruebas escritas antes y luego en verde; 108 de reglas y componentes, 62 de navegador en Chrome y WebKit, lint y build en verde. Contra un backend local en memoria: archivar, reactivar (queda al final), eliminar y recargar. El caso «con movimientos» solo está probado con la API simulada.
- **T-05 (2026-12-29):** pruebas escritas antes y luego en verde; 116 de reglas y componentes, 68 de navegador en Chrome y WebKit (etiquetas a 360 px, claro y oscuro), lint y build en verde. Contra un backend local en memoria: añadir, repetida, renombrar, archivar, reactivar, quitar y recargar. El caso «con movimientos» solo está probado con la API simulada. Reordenar etiquetas queda para la T-06.
- **T-06 (2026-12-29):** pruebas escritas antes y luego en verde; 124 de reglas y componentes, 72 de navegador en Chrome y WebKit (arrastre con ratón, teclado, 360 px, claro y oscuro), lint y build en verde. Contra un backend local en memoria: ordenar categorías con botón y arrastre, ordenar etiquetas y recargar. No probado: arrastre con el dedo en un teléfono, lector de pantalla ni la app.
- **T-07 (2026-12-29):** repasada la SPEC; se corrigieron la carga con texto propio y «una sola operación a la vez» en toda la página, y se añadió la prueba de CA-13. 126 pruebas de reglas y componentes, 72 de navegador en Chrome y WebKit, lint y build en verde; `npm audit --omit=dev` sin vulnerabilidades. Pendiente: CI, publicación y comparación con la app (CA-11, CA-12, CA-13).
- **Verificación (2026-12-30):** la usuaria probó la función en el sitio publicado y funciona bien.

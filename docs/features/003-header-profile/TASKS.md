# TASKS: Cabecera, familia activa y perfil

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-29)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Objetivo | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| T-01 | Backend: cerrar todas las sesiones sin falsas alarmas de robo | — | CA-11 | Pruebas unitarias y de integración | Hecha |
| T-02 | Publicar el arreglo del backend | T-01 | CA-11 | PR, CI y `/health` | Hecha |
| T-03 | Web: datos de cabecera, familia activa y selector | T-02 | CA-01 a CA-04, CA-12, CA-13 | Pruebas de componentes | Hecha |
| T-04 | Web: campana, avatar, menú y título de sección | T-03 | CA-03, CA-05, CA-06 | Pruebas de componentes | Hecha |
| T-05 | Web: «Perfil» y cambio de nombre | T-04 | CA-07, CA-08 | Pruebas de componentes | Hecha |
| T-06 | Web: cambio de contraseña | T-05 | CA-09, CA-10, CA-15 | Pruebas y backend local | Hecha |
| T-07 | Web: cerrar en todos los dispositivos y borrado de datos | T-05 | CA-11, CA-14 | Pruebas y backend local | Hecha |
| T-08 | Pruebas de navegador, documentación y publicación | T-06, T-07 | Todos | Playwright, PR y sitio publicado | Hecha |

## Evidencia

- **T-01 (2026-12-29):** fallo reproducido (`POSSIBLE_TOKEN_THEFT` en vez de `INVALID_REFRESH_TOKEN`) y corregido. Unitarios 1390, integración 45, e2e 13, build y lint en verde. Sin commit.
- **T-02 (2026-12-29):** backend PR 195 fusionado y desplegado; `/health` responde 200.
- **T-03 (2026-12-29):** pruebas escritas antes (10 en rojo) y luego en verde; 56 de componentes, 42 de navegador en Chrome y WebKit, lint y build en verde. Capturas a 360 y 1100 px revisadas. Sin commit; Firefox y Edge se comprueban en CI.
- **T-04 (2026-12-29):** pruebas escritas antes (4 en rojo) y luego en verde; 60 de componentes, 44 de navegador en Chrome y WebKit, lint y build en verde. «Perfil» queda con contenido provisional hasta T-05. Sin commit.
- **T-05 (2026-12-29):** pruebas escritas antes y luego en verde; 68 de componentes (tres pasadas), 46 de navegador en Chrome y WebKit, lint y build en verde. «Cambiar contraseña» llega en T-06 y «cerrar en todos» en T-07. Sin commit.
- **T-06 (2026-12-29):** pruebas escritas antes (6 en rojo) y luego en verde; 74 de componentes, 48 de navegador en Chrome y WebKit, lint y build en verde. Contra backend local en memoria (Chrome): contraseña común rechazada, actual incorrecta en su campo, cambio correcto, solo la nueva permite entrar y el sexto intento fallido pide esperar sin cerrar la sesión. Sin commit.
- **T-07 (2026-12-29):** pruebas escritas antes (4 en rojo) y luego en verde; 78 de componentes, 50 de navegador en Chrome y WebKit, lint y build en verde. Contra backend local: tras cerrar en todos, el token antiguo de otro cliente responde `AUTH.INVALID_REFRESH_TOKEN` y la sesión web nueva sigue abierta. Pendiente: comprobarlo con la app en un teléfono. Sin commit.
- **T-08 (2026-12-29):** contrato copiado del backend, `AGENTS.md` y roadmap actualizados; PR abierto. Pendiente: CI (incluye Firefox y Edge), publicación y CA-11 con la app.
- **T-08 (2026-12-29):** PR 7 fusionado con la CI en verde y publicado. La persona comprobó CA-11 con la app: todo funciona según lo esperado. Sin comprobar: lector de pantalla.

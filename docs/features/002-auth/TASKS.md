# TASKS: Autenticación y sesión

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-28)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`. Una tarea solo pasa a `Hecha` con su
validación realizada y la evidencia anotada. Rama del backend: `feat/web-session`; de la web:
`feat/auth`.

| ID | Objetivo | Estado |
| --- | --- | --- |
| T-01 | Backend: borrar una sola credencial | Hecha |
| T-02 | Backend: rutas de sesión web | Hecha |
| T-03 | Backend: publicar y comprobar la app | Hecha |
| T-04 | Web: sesión y cliente HTTP | Hecha |
| T-05 | Web: formularios y rutas protegidas | Hecha |
| T-06 | Web: cierre, pestañas y aviso de arranque | Hecha |
| T-07 | Publicación y pruebas reales | Pendiente |
| T-08 | Cierre | Pendiente |

## T-01: Backend: borrar una sola credencial

- **Alcance:** Operación en el repositorio (memoria y Drizzle) y en `TokenService`, con TDD.
- **Depende de:** —
- **Criterios:** CA-11
- **Validación:** Tests unitarios y de integración.
- **Evidencia:** 2026-12-28, rama `feat/web-session` del backend (sin commit): unitarios 1343/1343 e integración contra PostgreSQL local 41/41, con el borrado de una credencial.

## T-02: Backend: rutas de sesión web

- **Alcance:** `register`, `login`, `refresh` y `logout` bajo `/auth/web`, cookie y cabecera propia; contratos y casos de uso actualizados.
- **Depende de:** T-01
- **Criterios:** CA-08, CA-10, CA-11, CA-15, CA-16
- **Validación:** Los cinco comandos del `AGENTS.md` del backend.
- **Evidencia:** 2026-12-28: `npm test`, `test:integration` (41/41), `test:e2e` (13/13, incluye cerrar en la web sin cerrar la app), `build` y `lint` en verde; `api-contract.md`, `openapi.yaml` y casos de uso actualizados. Sin commit.

## T-03: Backend: publicar y comprobar la app

- **Alcance:** Pull request, despliegue y prueba de acceso con la app. Requiere merge autorizado.
- **Depende de:** T-02
- **Criterios:** CA-16
- **Validación:** Rutas nuevas responden en producción; la app inicia, renueva y cierra sesión.
- **Evidencia:** 2026-12-29: PR 186 del backend mergeado (`c3662c2`) y desplegado. En producción, a través de `/api`: sin cabecera 403; `refresh` sin cookie 401 y borra la cookie; `logout` 204; acceso inventado 401. `/auth/login` y `/auth/refresh` de la app responden como antes. Prueba con la app hecha por la persona usuaria el 2026-12-29: funciona correctamente.

## T-04: Web: sesión y cliente HTTP

- **Alcance:** Estado de sesión, renovación única entre pestañas, errores y espera; proxy de desarrollo.
- **Depende de:** T-02
- **Criterios:** CA-09, CA-10, CA-14
- **Validación:** Tests unitarios.
- **Evidencia:** 2026-12-29, rama `feat/auth` (sin commit): `npm test` 26/26 (15 nuevos de sesión), `lint` y `build` en verde; el proxy de desarrollo llega al backend local (`refresh` sin cookie 401). Al abrir la web no se distingue una sesión expirada de no haber entrado: en ese caso no se muestra mensaje.

## T-05: Web: formularios y rutas protegidas

- **Alcance:** Acceso, registro, validación, casilla y redirección a la sección pedida.
- **Depende de:** T-04
- **Criterios:** CA-01 a CA-07
- **Validación:** Tests de componentes y Playwright.
- **Evidencia:** 2026-12-29, rama `feat/auth` (sin commit): `npm test` 40/40 (CA-01 a CA-07), Playwright 28/28 en Chrome y WebKit con la API simulada, `lint` y `build` en verde. Contra el backend local en Chrome: registro, sección pedida, recarga, correo repetido, clave errónea y acceso; la cookie no se ve desde la página y no se guarda nada en el almacenamiento. Capturas revisadas en claro y a 360 px en oscuro. Corregido un desborde a 360 px en WebKit. Firefox no arranca en este equipo y Edge no se probó: quedan para la CI. El aviso de servidor en reposo (RF-12) ya se muestra; se verifica en T-06.

## T-06: Web: cierre, pestañas y aviso de arranque

- **Alcance:** Menú del avatar con confirmación, sincronización y limpieza.
- **Depende de:** T-05
- **Criterios:** CA-11 a CA-14
- **Validación:** Tests de componentes y Playwright.
- **Evidencia:** 2026-12-29, rama `feat/auth` (sin commit): `npm test` 44/44, Playwright 34/34 en Chrome y WebKit, `lint` y `build` en verde. Contra el backend local en Chrome: tres pestañas con 24 recargas sin perder la sesión, el cierre en una se refleja en las otras y no quedan cookies ni almacenamiento. Se encontró y corrigió que recargar durante una renovación lenta cerraba todas las sesiones (5 de 5; 0 de 5 tras despertar antes el servidor).

## T-07: Publicación y pruebas reales

- **Alcance:** `render.yaml` con `/api/*`, pull request y pruebas en producción con una cuenta de prueba.
- **Depende de:** T-03, T-06
- **Criterios:** CA-08, CA-09, CA-11, CA-14, CA-15, CA-16
- **Validación:** Pruebas manuales anotadas.
- **Evidencia:** —

## T-08: Cierre

- **Alcance:** `AGENTS.md`, `README.md`, `ROADMAP.md`, copia del contrato y evidencias.
- **Depende de:** T-07
- **Criterios:** CA-01 a CA-16
- **Validación:** Tabla de evidencias completa.
- **Evidencia:** —

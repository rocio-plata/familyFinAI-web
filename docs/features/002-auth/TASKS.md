# TASKS: Autenticación y sesión

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-28)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`. Una tarea solo pasa a `Hecha` con su
validación realizada y la evidencia anotada. Rama del backend: `feat/web-session`; de la web:
`feat/auth`.

| ID | Objetivo | Estado |
| --- | --- | --- |
| T-01 | Backend: borrar una sola credencial | Pendiente |
| T-02 | Backend: rutas de sesión web | Pendiente |
| T-03 | Backend: publicar y comprobar la app | Pendiente |
| T-04 | Web: sesión y cliente HTTP | Pendiente |
| T-05 | Web: formularios y rutas protegidas | Pendiente |
| T-06 | Web: cierre, pestañas y aviso de arranque | Pendiente |
| T-07 | Publicación y pruebas reales | Pendiente |
| T-08 | Cierre | Pendiente |

## T-01: Backend: borrar una sola credencial

- **Alcance:** Operación en el repositorio (memoria y Drizzle) y en `TokenService`, con TDD.
- **Depende de:** —
- **Criterios:** CA-11
- **Validación:** Tests unitarios y de integración.
- **Evidencia:** —

## T-02: Backend: rutas de sesión web

- **Alcance:** `register`, `login`, `refresh` y `logout` bajo `/auth/web`, cookie y cabecera propia; contratos y casos de uso actualizados.
- **Depende de:** T-01
- **Criterios:** CA-08, CA-10, CA-11, CA-15, CA-16
- **Validación:** Los cinco comandos del `AGENTS.md` del backend.
- **Evidencia:** —

## T-03: Backend: publicar y comprobar la app

- **Alcance:** Pull request, despliegue y prueba de acceso con la app. Requiere merge autorizado.
- **Depende de:** T-02
- **Criterios:** CA-16
- **Validación:** Rutas nuevas responden en producción; la app inicia, renueva y cierra sesión.
- **Evidencia:** —

## T-04: Web: sesión y cliente HTTP

- **Alcance:** Estado de sesión, renovación única entre pestañas, errores y espera; proxy de desarrollo.
- **Depende de:** T-02
- **Criterios:** CA-09, CA-10, CA-14
- **Validación:** Tests unitarios.
- **Evidencia:** —

## T-05: Web: formularios y rutas protegidas

- **Alcance:** Acceso, registro, validación, casilla y redirección a la sección pedida.
- **Depende de:** T-04
- **Criterios:** CA-01 a CA-07
- **Validación:** Tests de componentes y Playwright.
- **Evidencia:** —

## T-06: Web: cierre, pestañas y aviso de arranque

- **Alcance:** Menú del avatar con confirmación, sincronización y limpieza.
- **Depende de:** T-05
- **Criterios:** CA-11 a CA-14
- **Validación:** Tests de componentes y Playwright.
- **Evidencia:** —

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

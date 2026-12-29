# TASKS: Andamiaje de la web

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-28)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`. Una tarea solo pasa a `Hecha` con su
validación realizada y la evidencia anotada.

| ID | Objetivo | Estado |
| --- | --- | --- |
| T-01 | Proyecto y herramientas | Pendiente |
| T-02 | Identidad visual y textos | Pendiente |
| T-03 | Layout, menú, cabecera y rutas | Pendiente |
| T-04 | Menú plegable y accesibilidad | Pendiente |
| T-05 | Pruebas en navegadores | Pendiente |
| T-06 | Integración continua | Pendiente |
| T-07 | Publicación en Render | Pendiente |
| T-08 | Cierre | Pendiente |

## T-01: Proyecto y herramientas

- **Alcance:** `package.json`, TypeScript, Vite, Biome, Vitest, `.node-version` y `.gitignore`; comandos anotados en `AGENTS.md`.
- **Depende de:** —
- **Criterios:** Base de RF-12
- **Validación:** `npm run build`, `npm run lint` y `npm test` terminan sin errores.
- **Evidencia:** —

## T-02: Identidad visual y textos

- **Alcance:** Colores claros y oscuros de la app, tipografía Inter, icono y diccionario de textos.
- **Depende de:** T-01
- **Criterios:** CA-01, CA-06, CA-09
- **Validación:** Revisión en navegador con ambos temas; test del título e icono.
- **Evidencia:** —

## T-03: Layout, menú, cabecera y rutas

- **Alcance:** Cinco páginas provisionales, «Página no encontrada» y título por sección.
- **Depende de:** T-02
- **Criterios:** CA-02, CA-03, CA-04, CA-05
- **Validación:** Tests de componentes y recorrido en navegador.
- **Evidencia:** —

## T-04: Menú plegable y accesibilidad

- **Alcance:** Panel bajo 1024 px, teclado, foco, salto al contenido.
- **Depende de:** T-03
- **Criterios:** CA-07, CA-08
- **Validación:** Tests de componentes y repaso a 360, 768 y 1280 px.
- **Evidencia:** —

## T-05: Pruebas en navegadores

- **Alcance:** Playwright en Chromium, Firefox, WebKit y Edge, con axe; repaso manual en Safari.
- **Depende de:** T-04
- **Criterios:** CA-01 a CA-08, CA-10
- **Validación:** `npm run test:e2e` en verde y resultado del repaso en Safari.
- **Evidencia:** —

## T-06: Integración continua

- **Alcance:** GitHub Actions con compilación, tests y lint.
- **Depende de:** T-05
- **Criterios:** CA-11
- **Validación:** Ejecución correcta y otra fallida a propósito. Requiere push autorizado.
- **Evidencia:** —

## T-07: Publicación en Render

- **Alcance:** `render.yaml`, conexión desde la cuenta de la persona y comprobación.
- **Depende de:** T-06
- **Criterios:** CA-12
- **Validación:** Abrir la dirección pública y un enlace directo.
- **Evidencia:** —

## T-08: Cierre

- **Alcance:** `AGENTS.md`, `README.md`, `ROADMAP.md` y evidencias.
- **Depende de:** T-07
- **Criterios:** CA-01 a CA-12
- **Validación:** Tabla de evidencias completa; lo no verificado queda indicado.
- **Evidencia:** —

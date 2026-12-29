# TASKS: Andamiaje de la web

**SPEC:** `SPEC.md` (aprobada) · **PLAN:** `PLAN.md` (aprobado el 2026-12-28)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`. Una tarea solo pasa a `Hecha` con su
validación realizada y la evidencia anotada.

| ID | Objetivo | Estado |
| --- | --- | --- |
| T-01 | Proyecto y herramientas | Hecha |
| T-02 | Identidad visual y textos | Hecha |
| T-03 | Layout, menú, cabecera y rutas | Hecha |
| T-04 | Menú plegable y accesibilidad | Hecha |
| T-05 | Pruebas en navegadores | Hecha |
| T-06 | Integración continua | Hecha |
| T-07 | Publicación en Render | Hecha |
| T-08 | Cierre | Hecha |

## T-01: Proyecto y herramientas

- **Alcance:** `package.json`, TypeScript, Vite, Biome, Vitest, `.node-version` y `.gitignore`; comandos anotados en `AGENTS.md`.
- **Depende de:** —
- **Criterios:** Base de RF-12
- **Validación:** `npm run build`, `npm run lint` y `npm test` terminan sin errores.
- **Evidencia:** 2026-12-28: `npm run lint`, `npm run build` y `npm test` sin errores.

## T-02: Identidad visual y textos

- **Alcance:** Colores claros y oscuros de la app, tipografía Inter, icono y diccionario de textos.
- **Depende de:** T-01
- **Criterios:** CA-01, CA-06, CA-09
- **Validación:** Revisión en navegador con ambos temas; test del título e icono.
- **Evidencia:** 2026-12-28: CA-01 y CA-06 en verde en Chrome; capturas en claro y oscuro revisadas. Textos en `es.ts`.

## T-03: Layout, menú, cabecera y rutas

- **Alcance:** Cinco páginas provisionales, «Página no encontrada» y título por sección.
- **Depende de:** T-02
- **Criterios:** CA-02, CA-03, CA-04, CA-05
- **Validación:** Tests de componentes y recorrido en navegador.
- **Evidencia:** 2026-12-28: 11 tests de componentes en verde; CA-03 y CA-05 en Chrome.

## T-04: Menú plegable y accesibilidad

- **Alcance:** Panel bajo 1024 px, teclado, foco, salto al contenido.
- **Depende de:** T-03
- **Criterios:** CA-07, CA-08
- **Validación:** Tests de componentes y repaso a 360, 768 y 1280 px.
- **Evidencia:** 2026-12-28: CA-07 y CA-08 (teclado y axe) en Chrome. El panel tapaba el botón de la cabecera: se añadió un botón de cierre dentro del menú.

## T-05: Pruebas en navegadores

- **Alcance:** Playwright en Chromium, Firefox, WebKit y Edge, con axe; repaso manual en Safari.
- **Depende de:** T-04
- **Criterios:** CA-01 a CA-08, CA-10
- **Validación:** `npm run test:e2e` en verde y resultado del repaso en Safari.
- **Evidencia:** 2026-12-28: Chrome 10/10 y WebKit 10/10. Firefox de Playwright (162.0.1) no arranca en macOS 27.2.1 («Could not find profile folder» sin ventana; también falla con ventana): se probará en CI sobre Linux (T-06). Edge no está instalado: se probará en CI. 2026-12-28: la persona informa que hizo el repaso manual en Safari, sin incidencias comunicadas. CI en Linux (commit `ee577a0`): Chrome, Edge, Firefox y WebKit en verde, https://github.com/rocio-plata/familyFinAI-web/actions/runs/52431846736.

## T-06: Integración continua

- **Alcance:** GitHub Actions con compilación, tests y lint.
- **Depende de:** T-05
- **Criterios:** CA-11
- **Validación:** Ejecución correcta y otra fallida a propósito. Requiere push autorizado.
- **Evidencia:** 2026-12-28: ejecución correcta, https://github.com/rocio-plata/familyFinAI-web/actions/runs/52431846736. Ejecución fallida a propósito (rama temporal `ci/prueba-fallo`, ya borrada): `npm test` en rojo y los pasos siguientes omitidos, https://github.com/rocio-plata/familyFinAI-web/actions/runs/52432247941.

## T-07: Publicación en Render

- **Alcance:** `render.yaml`, conexión desde la cuenta de la persona y comprobación.
- **Depende de:** T-06
- **Criterios:** CA-12
- **Validación:** Abrir la dirección pública y un enlace directo.
- **Evidencia:** 2026-12-28: publicado desde `main` (`8bb11b2`, CI en verde: https://github.com/rocio-plata/familyFinAI-web/actions/runs/52433289856) en https://familyfinai-web.onrender.com. La raíz, los cinco enlaces directos y una dirección inexistente responden 200; en Chrome y WebKit cada una muestra su página, también al recargar, sin errores de consola.

## T-08: Cierre

- **Alcance:** `AGENTS.md`, `README.md`, `ROADMAP.md` y evidencias.
- **Depende de:** T-07
- **Criterios:** CA-01 a CA-12
- **Validación:** Tabla de evidencias completa; lo no verificado queda indicado.
- **Evidencia:** 2026-12-28: tabla siguiente; `README.md` y `ROADMAP.md` actualizados.

## Evidencia por criterio

| Criterio | Resultado | Evidencia |
| --- | --- | --- |
| CA-01 | Cumplido | Playwright en los cuatro navegadores y revisión de capturas (T-02) |
| CA-02 | Cumplido | Tests de componentes (T-03) |
| CA-03 | Cumplido | Playwright (T-05) y web publicada (T-07) |
| CA-04 | Cumplido | Tests de componentes (T-03) |
| CA-05 | Cumplido | Tests de componentes, Playwright y web publicada |
| CA-06 | Cumplido | Playwright en los cuatro navegadores |
| CA-07 | Cumplido | Playwright a 360, 768 y 1280 px |
| CA-08 | Cumplido | Playwright: teclado y axe |
| CA-09 | Cumplido | Tests contra el diccionario y revisión del código |
| CA-10 | Cumplido | CI en Chrome, Edge, Firefox y WebKit; repaso en Safari informado por la persona |
| CA-11 | Cumplido | Ejecuciones correcta y fallida (T-06) |
| CA-12 | Cumplido | Web publicada (T-07) |

**Sin verificar:** lector de pantalla; que Render retenga una publicación cuando la CI falla en `main`.
Los datos de la cabecera («Propietario», «Familia Ejemplo») son ejemplos y no están en el diccionario.

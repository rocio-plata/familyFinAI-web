# PLAN: Andamiaje de la web

**SPEC de referencia:** `docs/features/001-scaffold/SPEC.md`
**Versión de la spec revisada:** aprobada el 2026-12-28 (sin commit todavía)
**Estado:** Aprobado <!-- Borrador | En revisión | Aprobado -->

<!-- PARA LA PERSONA
Copia esta plantilla como PLAN.md junto a la SPEC.md aprobada.
Este documento define la solución técnica. Una vez revisado, el agente puede
derivar TASKS.md con tareas, dependencias y comprobaciones.
-->

<!-- PARA EL AGENTE
- Lee la SPEC.md aprobada, las instrucciones del proyecto y WEB_GUIDELINES.md.
  Si falta un documento necesario o la spec no está aprobada, indícalo antes de avanzar.
- Inspecciona el repositorio. Referencia rutas verificadas y distingue las nuevas propuestas.
- Propón una solución proporcional al alcance y coherente con el proyecto.
  Reutiliza lo existente y justifica nuevas dependencias o cambios de arquitectura.
- Distingue hechos, decisiones confirmadas y propuestas. Consulta las decisiones
  no resueltas; haz pocas preguntas por vez y actualiza el plan con las respuestas.
- Referencia los requisitos y criterios por su ID, sin copiar toda la spec.
- Si una decisión cambia el comportamiento o alcance, vuelve a la spec y solicita
  confirmación. No resuelvas una duda de producto mediante una suposición técnica.
- Conserva estos comentarios. No implementes durante la planificación.
- Solicita aprobación antes de marcar el plan como Aprobado. La autorización
  para implementar debe ser explícita; no se deduce del estado de los documentos.
-->

## Contexto técnico verificado

<!-- Qué existe hoy y cómo participa en la funcionalidad. -->

El repositorio solo tiene documentación: no hay código. Se revisaron la app, el backend y la
documentación de Render.

| Componente o archivo existente | Ruta verificada | Responsabilidad y uso previsto |
| --- | --- | --- |
| Sistema de diseño | `docs/DESIGN.md` | Tipografía, formas, espaciado y colores de categoría |
| Colores claros y oscuros de la app | `FamilyFinAIApp/app/src/main/java/com/rocioplata/familyfinaiapp/ui/theme/Color.kt` y `Theme.kt` | Origen de los colores de la web |
| Icono | `FamilyFinAIApp/docs/ui/snapshots/familyfin-ai-icon.svg` y `-dark.svg` | Se copian como icono de la web |
| Lint y formato del backend | `familyFinAI-backend/biome.json` | Referencia para la configuración de Biome |

**Convenciones y patrón de referencia:** `docs/DESIGN.md` y `Color.kt` no coinciden en todo (por
ejemplo, el fondo claro es `#F7F8FA` en el texto del diseño y `#EEFCFA` en la app). Por paridad,
**la web usa los colores de la app**.

## Solución propuesta

<!-- Explica el enfoque y sus motivos. Describe las responsabilidades y el
recorrido de datos y eventos hasta la interfaz. Usa un diagrama si aporta claridad. -->

Una aplicación de una sola página con React, TypeScript y Vite, publicada como sitio estático.

- **Estructura por funcionalidad:** `src/app` (arranque, rutas y disposición), `src/features/<nombre>`
  y `src/shared` (tema, textos y componentes comunes).
- **Rutas:** React Router, con un layout común (menú, cabecera y contenido): `/`, `/movimientos`,
  `/reportes`, `/presupuestos`, `/ia` y una ruta comodín para «Página no encontrada».
- **Estilos:** CSS Modules y variables CSS. El tema oscuro se aplica con `prefers-color-scheme`, sin
  código.
- **Menú plegable:** fijo desde 1024 px; por debajo, un panel que se abre con un botón, se cierra al
  elegir sección o con Escape y devuelve el foco al botón.
- **Textos:** un único diccionario tipado en español, sin librería de traducción.
- **Iconos y fuente:** SVG propios (Material Symbols, como la app) e Inter servida desde la web, sin
  llamadas a terceros.

## Módulos y componentes afectados

<!-- Si el proyecto está modularizado, identifica los módulos afectados, sus
responsabilidades y la dirección de sus dependencias. Respeta los límites
existentes y justifica cualquier módulo o dependencia nueva. Si no está
modularizado, describe las carpetas o componentes afectados sin introducir
modularización fuera del alcance; marca la tabla de módulos como No aplica. -->

<!-- Distingue lo que se reutiliza, modifica o crea. Las rutas nuevas son propuestas.
Señala impacto sobre modelos, contratos o componentes compartidos. -->

| Módulo | Existe / nuevo | Responsabilidad y cambios | Dependencias afectadas |
| --- | --- | --- | --- |
| No aplica | | Proyecto sin modularizar: un solo paquete | |

| Componente o ruta | Acción | Cambio y responsabilidad | Requisito relacionado |
| --- | --- | --- | --- |
| `package.json`, `tsconfig.json`, `vite.config.ts`, `biome.json`, `.node-version`, `.gitignore` | Crear | Proyecto, herramientas y versión de Node | RF-12 |
| `index.html`, `public/` | Crear | Idioma, título e icono claro y oscuro | RF-01 |
| `src/app/` | Crear | Arranque, rutas y layout | RF-02, RF-03, RF-06 |
| `src/app/Sidebar.tsx`, `Header.tsx` | Crear | Menú y cabecera de ejemplo, teclado y salto al contenido | RF-02, RF-05, RF-08, RF-09 |
| `src/features/*/…Page.tsx` | Crear | Cinco páginas provisionales y la de no encontrada | RF-04, RF-06 |
| `src/shared/theme/` | Crear | Colores, tipografía y espaciado | RF-01, RF-07 |
| `src/shared/i18n/es.ts` | Crear | Textos | RF-10 |
| `tests/e2e/`, `playwright.config.ts` | Crear | Pruebas en navegadores | RF-11 |
| `.github/workflows/ci.yml` | Crear | Comprobaciones automáticas | RF-12 |
| `render.yaml` | Crear | Sitio estático y reescritura de rutas | RF-13 |
| `AGENTS.md`, `README.md` | Modificar / crear | Comandos y arquitectura | — |

## Datos y contratos

<!-- Completa solo lo aplicable. Si un punto no aplica, indica el motivo. -->

No aplica: el andamiaje no usa el backend ni guarda datos. La cabecera muestra datos ficticios
fijos, separados de los textos traducibles.

## Estado, operaciones y errores

<!-- Cómo se implementan los comportamientos aprobados en la spec.
Referencia RF/CA y aplica las consideraciones relevantes de WEB_GUIDELINES.md. -->

- **Gestión del estado de interfaz y navegación:** la sección actual sale de la URL; el único estado
  local es si el menú plegable está abierto.
- **Conservación y restauración del estado:** la URL basta (CA-03); no se guarda nada.
- **Ejecución, concurrencia y cancelación de operaciones:** no aplica, no hay operaciones.
- **Errores, reintentos y prevención de duplicados:** solo la ruta inexistente (CA-05).
- **Otras consideraciones web aplicables y su solución:** HTML semántico (`nav`, `header`, `main`),
  `aria-current` en la sección actual, foco visible y título de la pestaña por sección.

## Dependencias y configuración

<!-- Librerías, servicios, permisos o configuración afectados. Verifica compatibilidad
con el proyecto y justifica las incorporaciones. No agregues dependencias por defecto. -->

Última versión publicada en npm al redactar el plan; se fijan en el `package-lock.json`.

| Dependencia | Versión | Para qué |
| --- | --- | --- |
| `react`, `react-dom` | 19.3.1 | Interfaz |
| `react-router` | 8.5.5 | Rutas |
| `@fontsource-variable/inter` | 6.0.1 | Fuente |
| `vite`, `@vitejs/plugin-react` | 8.4.6, 6.4.0 | Desarrollo y compilación |
| `typescript` | 7.1.2 | Tipos (el backend ya usa la 7) |
| `@biomejs/biome` | 2.6.12 | Lint y formato, como el backend |
| `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event` | 5.1.2, 31.3.0, 16.3.3, 14.6.15 | Tests de componentes |
| `@playwright/test`, `@axe-core/playwright` | 1.66.1, 4.14.1 | Navegadores y accesibilidad |

Se añadirán además las dependencias pares que pidan (`@testing-library/dom` y los tipos de React).

- **Node 22.23.4**, fijado en `.node-version`: es el instalado y cumple los mínimos de
  `react-router` y `jsdom`. Sin fijarlo, Render usaría Node 26.
- **CI:** GitHub Actions, en cada push y pull request.
- **Render:** `render.yaml` con `runtime: static`, `staticPublishPath: ./dist`, reescritura de `/*` a
  `/index.html` y `autoDeployTrigger: checksPass`, para publicar solo si la CI pasa.
- TanStack Query y los tipos generados desde OpenAPI se incorporan cuando haya backend.

## Estrategia de validación

<!-- Una fila por criterio de la spec. Selecciona el método capaz de demostrarlo:
test unitario, integración, UI o prueba manual. No todos requieren todos los métodos.
Identifica tests existentes y separa los nuevos propuestos. Incluye regresiones relevantes.
Una captura aislada no demuestra persistencia ni ausencia de peticiones de red. -->

<!-- Esta sección planifica la validación. Durante la implementación, registra
en TASKS.md o en el informe de validación acordado los resultados y evidencias
reales. Distingue pruebas ejecutadas, fallidas, no ejecutadas y bloqueadas.
Compilar o tener tests en verde no sustituye revisar los criterios de la spec. -->

Todos los tests son nuevos.

| Criterio | Método y test existente o propuesto | Entorno y datos necesarios | Evidencia prevista |
| --- | --- | --- | --- |
| CA-01 | Playwright: nombre, icono, fuente y colores en `/`; revisión visual | Local y CI | Resultado de los tests |
| CA-02 | Test de componentes y Playwright: las cinco opciones y `aria-current` | Local y CI | Resultado de los tests |
| CA-03 | Playwright: recarga, enlace directo, atrás y adelante | Local y CI | Resultado de los tests |
| CA-04 | Test de componentes: cabecera en las cinco secciones, sin acciones | Local y CI | Resultado de los tests |
| CA-05 | Test de componentes y Playwright: ruta inventada | Local y CI | Resultado de los tests |
| CA-06 | Playwright emulando tema claro y oscuro | Local y CI | Resultado de los tests |
| CA-07 | Playwright a 360, 768 y 1280 px: sin desplazamiento horizontal y menú plegable | Local y CI | Resultado de los tests |
| CA-08 | Playwright solo con teclado y axe | Local y CI | Resultado de los tests |
| CA-09 | Tests contra el diccionario y revisión de que no hay textos fijos en componentes | Local y CI | Resultado de los tests |
| CA-10 | Playwright en Chromium, Firefox, WebKit y Edge; repaso manual en Safari | Local y CI | Resultado de los tests |
| CA-11 | Ejecución real en GitHub, con un cambio correcto y otro que falla | GitHub | Enlace a la ejecución |
| CA-12 | Abrir la dirección de Render y un enlace directo | Render | Dirección y comprobación manual |

**Comprobaciones de regresión:** no aplica, no hay código previo.

**Comandos verificados para compilar y ejecutar tests:** ninguno todavía. Propuestos:
`npm run dev`, `npm run build`, `npm test`, `npm run test:e2e` y `npm run lint`.

**Pruebas en navegador:** Chrome, Safari, Firefox y Edge a 360, 768 y 1280 px.

**Limitaciones del entorno:** WebKit de Playwright no es Safari, por eso se repasa a mano. CA-11 y
CA-12 requieren subir a GitHub y conectar Render.

## Orden de implementación

<!-- Etapas y dependencias principales. El desglose ejecutable se escribe en TASKS.md.
Incluye puntos de comprobación para avanzar con cambios pequeños. -->

1. Proyecto y herramientas; compila, pasa lint y un test.
2. Tema, fuente, icono y textos.
3. Layout, menú, cabecera, rutas y páginas provisionales, con sus tests.
4. Menú plegable, teclado y accesibilidad.
5. Pruebas en navegadores.
6. CI en GitHub.
7. Publicación en Render y comprobación final.

**Trabajo en git:** un primer commit en `main` con la documentación y la implementación en la rama
`feat/scaffold`, con pull request. Cada commit, push y merge se consulta antes. La conexión de
Render con el repositorio la hace la persona desde su cuenta.

## Riesgos y decisiones pendientes

<!-- Riesgos concretos de esta solución y cómo se resolverán, sin listas genéricas.
Escribe Ninguna en las decisiones pendientes cuando estén resueltas. -->

- **Riesgos y medidas acordadas:** la documentación de Render no confirma que una reescritura hacia
  el backend respete `POST` y cookies. No afecta a esta funcionalidad; se probará antes de la SPEC de
  autenticación. Con Node 26 por defecto en Render, se fija la versión en `.node-version`.
- **Decisiones pendientes:** ninguna fuera de la aprobación de este plan.

<!-- ANTES DE SOLICITAR APROBACIÓN
Comprueba que el plan cubre los requisitos, respeta las exclusiones, reutiliza
componentes verificados y permite demostrar todos los criterios de aceptación.
Resuelve dudas y marcadores pendientes. Si la spec cambió, revisa su impacto.
Tras aprobar el plan, deriva TASKS.md con IDs, dependencias, referencias a RF/CA
y comprobaciones. No marques una tarea terminada sin realizar su validación;
si está bloqueada, registra el motivo.
-->

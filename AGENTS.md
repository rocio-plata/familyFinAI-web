# AGENTS.md - familyFinAI-web

## Alcance y prioridad

Estas instrucciones aplican a todo el repositorio. Las indicaciones explícitas del usuario tienen
prioridad sobre este documento.

Antes de planificar, revisar o cambiar código, leer íntegramente `docs/GENERIC_RULES.md` y
`docs/WEB_GUIDELINES.md`, además de la especificación o plan asociado si existe. No inventar
requisitos; consultar cuando una decisión afecte el comportamiento observable, el alcance o la
persistencia.

## Proyecto

- Web de FamilyFin AI: una réplica completa de la app Android (`FamilyFinAIApp`) para usar en el
  computador. Mismos usuarios, mismas familias, mismos datos y mismas cifras.
- Consume el mismo backend que la app (`familyFinAI-backend`). No tiene base de datos propia.
- **Stack acordado:** React, TypeScript y Vite. El resto de librerías y herramientas se decide en el
  PLAN de cada funcionalidad.
- **Publicación:** Render, como sitio estático (el backend ya está en Render).
- Node 22 (`.node-version`).

## Metodología (SDD)

- Documentos por funcionalidad en `docs/features/<NNN-nombre>/`: `SPEC.md`, `PLAN.md`, `TASKS.md`.
- Secuencia: SPEC → aprobación explícita → PLAN → aprobación → TASKS → implementación. El agente no
  cambia por sí solo el estado de aprobación ni escribe código antes de tenerlo aprobado.
- Usar `docs/SPEC_TEMPLATE.md` y `docs/PLAN_TEMPLATE.md`, conservando estructura y comentarios.
- `TASKS.md` contiene tareas pequeñas y verificables, con dependencias, criterios que resuelven,
  método de validación y evidencia.
- Mantener `docs/ROADMAP.md` al día cuando una funcionalidad cambie de estado.

## Paridad con la app

- Antes de especificar una funcionalidad, leer su SPEC y la sección correspondiente del
  `AGENTS.md` de la app: son la referencia de comportamiento.
- Las reglas de cálculo que la app resuelve en el dispositivo (dashboard, presupuestos, reportes,
  destacados y propuestas) deben dar las mismas cifras. Portar también sus casos de prueba.
- Una diferencia de comportamiento con la app debe quedar registrada en la SPEC.

## Reglas del dominio y seguridad

- Contrato del backend: `docs/backend/api-contract.md` y `docs/backend/openapi.yaml` (copias del
  repositorio del backend; actualizarlas cuando cambie el contrato).
- El dinero es un entero en la unidad menor de su moneda (`{ amount, currency }`); nunca se calcula
  con decimales de coma flotante.
- La semana empieza el lunes en todos los calendarios.
- El backend rota el refresh token y **revoca todas las sesiones** del usuario si se reutiliza uno:
  nunca se lanzan dos renovaciones a la vez, tampoco entre pestañas.
- Lo que propone la IA nunca se guarda sin confirmación. La web no contiene claves de IA.
- **El repositorio es público:** nada de secretos, credenciales ni datos personales reales en
  código, documentos, fixtures o capturas.

## Arquitectura actual

- `src/app/`: arranque, rutas (`App.tsx`), disposición (`Layout`, `Header`, `Sidebar`) y la lista de
  secciones (`sections.tsx`), que define el orden del menú.
- `src/features/<nombre>/`: una carpeta por funcionalidad. Hoy, `auth`, `account`, `categories`,
  `payment-methods`, `movements`, `dashboard`, `family`, `notifications`, `budgets`, `reports`, `ai` y páginas provisionales.
- `features/categories`: categorías y etiquetas de la familia activa (`/categorias/:categoryId?`, con
  `?tipo=ingresos`). Las reglas de `rules.ts` (orden, búsqueda, color de respaldo) son las de la app.
  Tras cada cambio se vuelve a pedir la lista; el orden se muestra antes de guardarlo y se deshace si
  falla. Una sola operación de cambio a la vez en la página. Los errores de dominio se comparan por el
  final del código (`errors.ts`), porque el prefijo del backend y el del contrato no coinciden.
  `SortableList` ordena arrastrando desde el asa o con subir y bajar. Las claves de icono y color son
  las de la app: un icono nuevo se añade en los dos sitios de `icons.ts`.
- `features/payment-methods`: medios de pago de la familia activa (`/medios-de-pago`), para cualquier
  miembro. Un solo pedido trae activos y archivados, en el orden del backend. El predeterminado de
  cada persona se elige en «Mi familia»; el backend impide archivar o eliminar el de alguien. Los errores
  de dominio se comparan por el final del código, como en categorías.
- `features/movements`: movimientos de la familia activa (`/movimientos/:itemId?`, con `?mes=AAAA-MM`
  y `?tipo=`). Montos enteros en la unidad menor; las reglas del campo de monto (`money.ts`) y de
  fechas (`rules.ts`) son las de la app. El resumen y el filtro se calculan en la web. El mismo
  formulario sirve para el alta (desde «Movimientos» e «Inicio») y la edición, que envía solo lo
  modificado: primero los datos y después la categoría. Tras un alta sin respuesta, el reintento
  comprueba antes si se guardó. En el navegador solo queda el id del último medio de pago usado
  (`lastMethod.ts`), que se borra al salir. Las transferencias entre familias
  (`TransferFormDialog`) se ofrecen como un tipo más en el alta si hay dos familias: una sola
  llamada crea, cambia o borra las dos partes, el id lo genera el formulario y se repite en cada
  reintento, y los campos comunes con el movimiento están en `formFields.tsx`.
- `features/dashboard`: el resumen de «Inicio» (`/?mes=AAAA-MM&tipo=ingresos`), calculado en la web
  con los movimientos del mes y del anterior; no usa los reportes del backend. `rules.ts` son las
  reglas de la app (totales, porcentaje, comparación y tarjetas) y deben dar las mismas cifras. El
  gráfico es un SVG propio. Desde una categoría se abre `NewMovement` con ella ya elegida.
- `features/family`: «Mi familia» (`/familia`) y el alta de familias, que se abre desde el selector o
  desde el aviso sin familias. La familia activa y su lista siguen en `FamiliesContext` (`add`,
  `reorder`, `rename`, `leave`, `remove`). Miembros, roles, quitar, salir, moneda (solo Propietario) y el medio de pago
  predeterminado propio, e invitaciones enviadas (solo Propietario).
  Una invitación vencida sigue pendiente en el backend y se distingue por su fecha. No se envían correos.
  Los correos solo los ve un Propietario y no se guardan. Si el backend rechaza
  por rol o ya no se pertenece, se avisa y se vuelve a pedir todo. El Propietario cambia el nombre
  (`RenameFamilyDialog`) y elimina la familia, salvo que sea la única (`DeleteFamilyDialog`: qué se
  pierde y, después, escribir su nombre tal cual). Si la eliminación queda sin respuesta, la lista de
  familias dice si se hizo; `deleting` y `remove` de `FamiliesContext` deciden que el aviso sea «Se
  eliminó» y no el de familia perdida. Una transferencia con una familia eliminada
  (`counterpartFamilyDeleted`) se nombra con `counterpartName`.
- `features/budgets`: «Presupuestos» (`/presupuestos?mes=AAAA-MM`). `rules.ts` son las reglas de
  la app (filas, estados, «Sin presupuesto», resumen y meses): lo gastado se calcula en la web con
  los movimientos del mes. Solo se cambian el mes actual y los 12 siguientes; el backend no lo
  impide, así que la web lo comprueba al mostrar y otra vez al guardar, quitar y copiar.
- `features/reports`: «Reportes» (`/reportes`), con toda la selección en la dirección (`mes`,
  `tipo`, `agrupar`, `categoria`, `etiqueta`, `medio`, `comparar`, `meses`; `ver` e `item` abren los
  movimientos de un monto y su detalle). Se calcula en la web con las reglas de la app (`rules.ts`),
  no con los reportes del backend: el mes, el comparado y un rango para el gráfico. Las filas y el
  detalle son los de «Movimientos».
- `features/ai`: «IA» (`/ia`): cuota, texto para sugerir y sugerencias pendientes. La revisión usa
  el formulario de «Movimientos» con su modo `review` (confirma la sugerencia en lugar de crear) y
  está en la dirección (`?sugerencia=<id>`). La boleta se prepara en el navegador
  (`prepareImage.ts`: orientada, reducida, sin metadatos), solo vive en memoria y se ve al lado de
  la revisión; por eso la política de contenido permite `img-src blob:`. Con dos familias, un texto
  puede proponer una transferencia, que se revisa en su formulario; la categoría de la otra familia
  se propone desde la última igual (`latestCounterpart.ts`, 12 meses). «Lo destacado del mes»
  (`MonthHighlights.tsx`) se calcula en el navegador (`highlights.ts`, reglas de la app reutilizando
  las de «Inicio» y «Presupuestos»), sin IA ni cuota.
- `features/assistant`: el chat del Asistente (`/ia/asistente`), solo de consulta. La conversación
  vive en memoria (`ConversationProvider`, por encima de las rutas): sigue al cambiar de sección y se
  pierde al recargar, salir o cambiar de familia. Con cada pregunta van las anteriores que quepan en
  los límites del backend (`history.ts`).
- `features/proposals`: la bandeja «Propuestas» de «IA», calculada en el navegador con las reglas de la
  app (`rules.ts`). Descartar guarda en `localStorage` solo la huella de la clave y el día
  (`dismissed.ts`, 183 días, se borra al salir). «Registrar» abre los formularios de movimiento
  (`proposal`) o de transferencia (`copyOf`) con los datos del último; lo archivado queda vacío.
  «Revisar y crear» (`BudgetPlanDialog`) crea los presupuestos uno a uno: un duplicado se omite, sin
  conexión se detiene y reintentar solo envía lo que falta. «Mover» (`RecategorizeDialog`) hace lo
  mismo con la categoría de cada movimiento. La proyección de un presupuesto está en
  `features/ai/highlights.ts`.
- `features/notifications`: «Notificaciones» (`/notificaciones`, desde la campana; `/invitaciones`
  lleva a ella): invitaciones recibidas y respuestas a las enviadas. `useNotifications` pide la
  primera tanda, la repite al volver y conserva lo ya cargado. Una respuesta se marca leída al
  pulsarla; una invitación pendiente sigue sin leer hasta resolverse. El número de la campana es el
  de `AccountContext`. Nada se guarda en el navegador.
- El `RouterProvider` es el de `react-router/dom`: al crear una familia se navega con `flushSync`
  antes de cambiar la activa, para que la sección anterior no reescriba la dirección.
- `shared/errors.ts`: código de un fallo y texto genérico o sin conexión.
- `features/account`: familia activa, selector, campana y «Perfil». `useResource` pide un dato y lo
  vuelve a pedir al regresar a la pestaña o recuperar la conexión; `update` aplica un cambio propio sin
  que una respuesta anterior lo pise. Los datos viven en memoria, dentro de `app/SignedInLayout`, y se
  descartan al salir o cambiar de cuenta. En el navegador solo se guarda, por pestaña, el identificador
  de la familia activa (`activeFamilyStorage`), que se borra al terminar la sesión.
- Enrutador de datos de `react-router`: permite que atrás cierre el selector o pida confirmar el
  descarte. En los tests, `src/test-render.tsx`. Para interceptar atrás usar `useBackHandler`
  (`shared/ui/back`), no `useBlocker`: se activa tarde y el enrutador solo admite uno.
- Formularios en diálogo con `shared/ui/FormDialog` y `TextField`; los desplegables, con `useDismiss`.
  Safari no enfoca un botón al pulsarlo: enfocarlo antes de abrir un diálogo para que el foco vuelva.
- `src/shared/`: tema (`theme/theme.css`, colores de la app), textos (`i18n/es.ts`, sin textos fijos
  en componentes) y componentes comunes (`ui/`).
- Estilos con CSS Modules y variables CSS. El menú se pliega por debajo de 1024 px.

## Sesión y acceso a la API

- La API se llama en el mismo origen (`/api/…`): Render la reescribe al backend (`render.yaml`) y en
  desarrollo lo hace el proxy de Vite. No hay CORS.
- `features/auth/session.ts` es la única fuente de la sesión. El acceso vive solo en memoria; la
  credencial de larga duración está en una cookie `httpOnly` que gestionan las rutas `/auth/web/*`.
  Nada de la sesión se guarda en el almacenamiento del navegador.
- Las peticiones con sesión van por `session.request`, que renueva una vez ante un 401 del acceso.
  No llamar a `fetch` directamente.
- Las renovaciones van de una en una entre pestañas (Web Locks) y entrar o salir se avisa por
  `BroadcastChannel`. Antes de renovar se despierta el servidor con `GET /api/health`: **no quitarlo**,
  una renovación cortada por una recarga hace que el backend cierre todas las sesiones.
- Al añadir datos de la persona en memoria o en disco, borrarlos al terminar la sesión.
- Tests: la API se simula (`src/test-api.ts` y `tests/e2e/api-mock.ts`); la CI no tiene backend.

## Validación

```bash
npm run lint
npm run build
npm test
npm run test:e2e
```

`npm run test:e2e` usa el Chrome y el Edge instalados; Firefox y WebKit se instalan con
`npx playwright install firefox webkit`. Para un solo navegador: `npm run test:e2e -- --project=chrome`.

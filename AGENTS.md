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
- Todavía no hay código: el andamiaje lo define `docs/features/001-scaffold/`.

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

## Validación

Los comandos de compilación, tests y lint se definirán en el PLAN 001 y se registrarán aquí.

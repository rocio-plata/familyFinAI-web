# FamilyFin AI — Web

Web de FamilyFin AI, para gestionar desde el computador las finanzas de las mismas familias que usan
la app Android. Consume el mismo backend.

- **Publicada en:** https://familyfinai-web.onrender.com
- **Estado:** andamiaje (navegación y páginas provisionales). El orden de trabajo está en
  [`docs/ROADMAP.md`](docs/ROADMAP.md).
- **Stack:** React, TypeScript y Vite.

## Desarrollo

Requiere Node 22 (ver `.node-version`).

```bash
npm ci
npm run dev
```

Comprobaciones: `npm run lint`, `npm run build`, `npm test` y `npm run test:e2e` (usa Chrome y Edge
instalados; Firefox y WebKit se instalan con `npx playwright install firefox webkit`).

## Metodología

Cada funcionalidad sigue SPEC → PLAN → TASKS, en `docs/features/`. Las reglas del proyecto están en
[`AGENTS.md`](AGENTS.md).

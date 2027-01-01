# FamilyFin AI — Web

Web de FamilyFin AI, para gestionar desde el computador las finanzas de las mismas familias que usan
la app Android. Consume el mismo backend.

- **Publicada en:** https://familyfinai-web.onrender.com
- **Estado:** cuenta y sesión, categorías, medios de pago, movimientos, resumen de «Inicio», gestión
  de familias, notificaciones, presupuestos, reportes y registro con IA a partir de texto o de una boleta, también de transferencias entre familias, lo destacado del mes un asistente para preguntar por las finanzas y propuestas para registrar lo que falta este mes, crear sus presupuestos u ordenar categorías. El orden de trabajo está en
  [`docs/ROADMAP.md`](docs/ROADMAP.md).
- **Stack:** React, TypeScript y Vite.

## Desarrollo

Requiere Node 22 (ver `.node-version`).

```bash
npm ci
npm run dev
```

La web llama a la API en `/api`; en desarrollo se reenvía a `http://localhost:3000` (el backend, con
`npm run dev` en su repositorio). Otro destino: `API_PROXY_TARGET`.

Comprobaciones: `npm run lint`, `npm run build`, `npm test` y `npm run test:e2e` (usa Chrome y Edge
instalados; Firefox y WebKit se instalan con `npx playwright install firefox webkit`).

## Metodología

Cada funcionalidad sigue SPEC → PLAN → TASKS, en `docs/features/`. Las reglas del proyecto están en
[`AGENTS.md`](AGENTS.md).

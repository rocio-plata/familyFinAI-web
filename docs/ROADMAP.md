# Roadmap de implementación

Orden de construcción de la web. Es la guía para decidir qué funcionalidad se especifica a
continuación; no reemplaza a la SPEC, el PLAN ni las TASKS de cada una.

## Cómo usar este documento

- Cada funcionalidad sigue el flujo SDD de `AGENTS.md`.
- El número de su carpeta `docs/features/<NNN-nombre>/` es el de la columna «Orden».
- Estados: `Pendiente` · `Spec` · `Plan` · `Tareas` · `En curso` · `Hecha`. Indican el documento más
  avanzado aprobado; un borrador sin aprobar sigue en `Pendiente`.

## Estado general

| Orden | Funcionalidad | Carpeta | En la app | Estado | Notas |
| :--: | --- | --- | --- | --- | --- |
| 1 | Andamiaje de la web | `001-scaffold` | 001, 004 | En curso | T-01 a T-04 hechas; faltan navegadores, CI y publicación |
| 2 | Autenticación y sesión | `auth` | 003 | Pendiente | Requiere decidir cambios del backend (ver abajo) |
| 3 | Cabecera, familia activa y perfil | `header-profile` | 002, 011 | Pendiente | |
| 4 | Categorías y etiquetas | `categories` | 005, 010 | Pendiente | |
| 5 | Medios de pago | `payment-methods` | 006 | Pendiente | |
| 6 | Movimientos | `movements` | 007, 021 | Pendiente | Incluye transferencias entre familias; no hay consulta de un movimiento por id |
| 7 | Dashboard | `dashboard` | 008 | Pendiente | Cierra la primera versión utilizable |
| 8 | Gestión de familias | `family-management` | 009 | Pendiente | |
| 9 | Notificaciones | `notifications` | 012 | Pendiente | |
| 10 | Presupuestos | `budgets` | 013 | Pendiente | |
| 11 | Reportes | `reports` | 014 | Pendiente | |
| 12 | Registro con IA por texto y recibo | `ai-entry` | 015, 017, 021 | Pendiente | El recibo se sube desde el computador |
| 13 | Asistente y destacados del mes | `assistant` | 018 | Pendiente | |
| 14 | Bandeja de propuestas | `proposals` | 019, 021 | Pendiente | |

## Diferencias acordadas con la app

- **Dictado por voz** (016): fuera al principio, por el soporte desigual de los navegadores.
- **Cambiar de mes deslizando** (020): es un gesto móvil; la web usa flechas y teclado.
- **Uso sin conexión:** fuera al principio.

Posibles mejoras propias de la web, para después: tabla con edición rápida, exportar a CSV y atajos.

## Cambios del backend por decidir

Propuestas, sin aprobar ni implementar; se cierran en la SPEC o el PLAN de cada funcionalidad.

| Tema | Situación actual | Propuesta | Afecta a |
| --- | --- | --- | :--: |
| Acceso desde el navegador | El backend no configura CORS | Web y API bajo el mismo dominio con un proxy, o habilitar CORS | 1, 2 |
| Refresh token | Se entrega en el JSON y dura 30 días | Cookie `httpOnly`; access token solo en memoria | 2 |
| Cerrar sesión | Revoca todas las sesiones del usuario | Decidir si la web necesita un cierre solo local | 2 |
| Detalle de movimiento | No hay `GET …/items/:itemId` | Añadirlo para recargar o enlazar un detalle | 6 |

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
| 1 | Andamiaje de la web | `001-scaffold` | 001, 004 | Hecha | Publicada en https://familyfinai-web.onrender.com |
| 2 | Autenticación y sesión | `002-auth` | 003 | Hecha | Cierra sesión solo en el navegador, a diferencia de la app |
| 3 | Cabecera, familia activa y perfil | `003-header-profile` | 002, 011 | Hecha | «Cerrar sesión» en la web es solo del navegador; aparte, «en todos los dispositivos» |
| 4 | Categorías y etiquetas | `004-categories` | 005, 010 | Hecha | Publicada y verificada por la usuaria |
| 5 | Medios de pago | `005-payment-methods` | 006 | Hecha | Publicada y verificada por la usuaria |
| 6 | Movimientos | `006-movements` | 007, 021 | Hecha | Publicada y verificada por la usuaria, con transferencias |
| 7 | Dashboard | `007-dashboard` | 008 | Hecha | Publicada y verificada por la usuaria; primera versión utilizable |
| 8 | Gestión de familias | `008-family-management` | 009 | Hecha | Publicada y verificada por la usuaria |
| 9 | Notificaciones | `009-notifications` | 012 | Hecha | Publicada y verificada por la usuaria |
| 10 | Presupuestos | `010-budgets` | 013 | Hecha | Publicada y verificada por la usuaria |
| 11 | Reportes | `011-reports` | 014 | Hecha | Publicada y verificada por la usuaria |
| 12 | Registro con IA por texto y recibo | `012-ai-entry` | 015, 017, 021 | Hecha | Publicada y verificada por la usuaria; el recibo se sube desde el computador |
| 13 | Asistente y destacados del mes | `013-assistant` | 018 | Hecha | Publicada y verificada por la usuaria |
| 14 | Bandeja de propuestas | `014-proposals` | 019, 021 | En curso | |
| 15 | Cambiar el nombre y eliminar una familia | `015-family-edit-delete` | 022 | Tareas | Se hace a la vez que en la app, sin esperar a la 14 |
| 16 | Exportar datos y eliminar la única familia | `family-export` | 023 | Pendiente | |

## Diferencias acordadas con la app

- **Dictado por voz** (016): fuera al principio, por el soporte desigual de los navegadores.
- **Cambiar de mes deslizando** (020): es un gesto móvil; la web usa flechas y teclado.
- **Uso sin conexión:** fuera al principio.

Posibles mejoras propias de la web, para después: tabla con edición rápida, exportar a CSV y atajos.

## Cambios del backend por decidir

Propuestas, sin aprobar ni implementar; se cierran en la SPEC o el PLAN de cada funcionalidad. Las del
acceso, la cookie de sesión y el cierre por navegador se hicieron en `002-auth`.

| Tema | Situación actual | Propuesta | Afecta a |
| --- | --- | --- | :--: |
| Detalle de movimiento | No hay `GET …/items/:itemId` | Añadirlo para recargar o enlazar un detalle | 6 |

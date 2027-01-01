# TASKS: Cambiar el nombre y eliminar una familia

**SPEC:** `SPEC.md` (Aprobada) · **PLAN:** `PLAN.md` (Aprobado)

Estados: `Pendiente` · `En curso` · `Bloqueada` · `Hecha`.

| ID | Tarea | Depende de | Criterios | Validación | Estado |
| --- | --- | --- | --- | --- | --- |
| T-01 | Contrato y «(familia eliminada)» en las transferencias | Backend (T-07 de la 022 de la app) | CA-09 | Componentes | Hecha |
| T-02 | Cambiar el nombre | T-01 | CA-01, CA-02, CA-03 | Componentes | Hecha |
| T-03 | Eliminar: riesgos, confirmación y aviso | T-02 | CA-03 a CA-08, CA-10 a CA-12 | Componentes | Hecha |
| T-04 | Navegador, backend local, documentación y PR | T-03 | Todos | Playwright, backend local y PR | En curso |

## Evidencia

- **T-01 (2027-01-01):** contrato copiado de `main` del backend. `counterpartName` y el aviso del detalle; prueba en
  `transfers.test.tsx`.
- **T-02 (2027-01-01):** `RenameFamilyDialog`; pruebas de nombre válido, inválido, sin cambios, descarte e Integrante.
- **T-03 (2027-01-01):** `DeleteFamilyDialog`, `submitDisabled` en `FormDialog` y aviso en `FamilyNotices`. Pruebas en
  `delete-family.test.tsx`: cantidades, botón y Enter, cerrar en cada paso, éxito, rechazo por rol, nombre cambiado por
  otra persona y corte con la familia presente, ausente y sin poder comprobarlo.
- **T-04 (2027-01-01):** 467 pruebas de componentes, `lint` y `build` en verde. Playwright: 170 de 170 en Chrome y Safari
  (WebKit). **Sin ejecutar en local:** Firefox no arranca en este equipo y Edge no está instalado; quedan para la CI.
  Con el backend local y dos cuentas de prueba: CA-01, CA-03 a CA-06, CA-08, CA-09 (editar y eliminar el movimiento
  que queda) y CA-10 (otra pestaña y otra persona); en la base no quedan la familia, sus movimientos ni sus categorías.
  Falta el pull request. El lector de pantalla lo prueba la persona.

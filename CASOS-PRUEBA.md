# Casos de prueba — Portal Banco Andino

Playwright descubre **26 pruebas en 6 archivos**. La lista completa y los nombres ejecutables se obtienen con `npx playwright test --list`.

## UI y accesibilidad

| Caso | Objetivo | Automatización | Estado observado |
|---|---|---|---|
| UI-01 | Iniciar sesión con cliente válido y llegar a Transferencias | `tests-lugo/ui/login.spec.ts` | Ejecuciones antiguas reportaron login aprobado; la variable de clave entonces cargada tenía 6 caracteres, así que validar `.env` antes de considerar concluyente esa evidencia. |
| UI-02 | Rechazar credenciales inválidas y mostrar un mensaje | `tests-lugo/ui/login.spec.ts`, `tests-lugo/ui/accessibility.spec.ts` | El caso de alerta pasó en la ejecución de accesibilidad. |
| UI-03 | Crear transferencia inmediata y verificar estado | `tests-lugo/ui/transferencias.spec.ts` | Incluido en la suite completa; el anexo no individualiza su resultado. Requiere datos semilla conocidos. |
| RN-11 | Etiquetas visibles asociadas a campos de login y transferencia | `tests-lugo/ui/accessibility.spec.ts` | Falló: `getByLabel('Monto')` no encuentra el campo asociado a una etiqueta. |

## API: autenticación y movimientos

| Regla | Cobertura automatizada | Estado observado |
|---|---|---|
| RN-09 | Rechaza token faltante/inválido; nuevo login invalida la sesión anterior; cliente no accede a movimientos de otra cuenta. | 3 aprobadas en la ejecución aislada de `auth.spec.ts`. |
| RN-10 | Filtros inclusivos, ventana máxima de 90 días, orden descendente y fecha inválida. | Falló en la suite completa del 2026-12-02: la consulta del día devolvió cero movimientos y se esperaba al menos uno. |

Archivos: `tests-lugo/api/auth.spec.ts` y `tests-lugo/api/movimientos.spec.ts`.

## API: transferencias

| Regla | Casos automatizados |
|---|---|
| RN-01 | Rechaza monto bajo, alto, decimal, no numérico o nulo; acepta mínimo y máximo válidos. |
| RN-02 | Valida concepto obligatorio y longitudes de 3 y 40 caracteres. |
| RN-03 | Valida titularidad de origen, cuenta destino existente y cuentas distintas. |
| RN-04 | Ejecuta montos de hasta $3.000.000; deja montos mayores pendientes. |
| RN-05 | Cliente no aprueba; supervisor aprueba pendiente; segunda aprobación y creación por supervisor se rechazan. |
| RN-06 | Impide superar $10.000.000 transferidos desde una cuenta en el día. |
| RN-07 | Calcula GMF según exención/tope y registra el movimiento separado. |
| RN-08 | Saldo insuficiente no debe modificar saldos ni movimientos. |

Archivo: `tests-lugo/api/transferencias.spec.ts`.

### Discrepancias observadas

- Suite completa del 2026-12-02: RN-01 rechazó $1.000 con HTTP 400 (esperado 201) y para monto no numérico devolvió `SOLICITUD_INVALIDA` (esperado `MONTO_INVALIDO`).
- RN-03: la validación de titularidad recibió HTTP 500 (esperado 422).
- RN-04: una transferencia de hasta $3.000.000 recibió HTTP 422 (esperado 201).
- RN-05: el intento por CLIENTE recibió HTTP 422 (esperado 403); la primera aprobación por supervisor también recibió HTTP 422 (esperado 200), por lo que la prueba no llegó a confirmar el comportamiento de una segunda aprobación.
- RN-11: `getByLabel('Monto')` no encontró el campo asociado a una etiqueta visible.
- Ejecución anterior: se observó respuesta HTTP 200 al intentar aprobar como CLIENTE; este resultado difiere del 422 de la última suite y debe repetirse desde un estado conocido.
- RN-07: una ejecución anterior observó GMF de $2.000 para $500.000 desde una cuenta exenta; se esperaba $276 según el acumulado semilla.
- RN-06 no quedó confirmado: las cuentas pudieron haber cambiado por pruebas previas. Debe repetirse con semillas restauradas.

La suite completa más reciente reportó 17 aprobadas, 8 fallidas y 1 omitida (43,4 s). No se confirmó que partiera de datos semilla limpios; los resultados son observaciones, no una confirmación de causa raíz.

## k6

El smoke k6 más reciente (`npm run k6`, perfil predeterminado) pasó: 2/2 checks, una solicitud HTTP, 0 % de errores y p95 de 4,72 ms. Solo verifica disponibilidad básica.

La ejecución de carga anterior usó 10 VUs durante 5 minutos: 440.649 solicitudes, p95 de 17,72 ms y 100 % de errores. Cero respuestas pasaron el check de estado 201/202. **Resultado: fallido.** No se conservaron códigos HTTP por respuesta; no es posible afirmar la causa a partir del resumen.

La prueba k6 crea operaciones con efectos reales. Para nuevas ejecuciones, usar un token vigente, carga controlada y datos descartables; guardar JSON de resumen y métricas.

## Evidencia reproducible

```powershell
npx playwright test --list
npm run test:api
npm run test:ui
npx playwright test
npx playwright show-report
npm run allure
```

Consulta el estado de cada ejecución, códigos de salida y limitaciones en [runtime-validation-report.md](./runtime-validation-report.md).

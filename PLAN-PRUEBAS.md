# Plan de pruebas — Portal Banco Andino

## Objetivo

Validar el comportamiento de la aplicación contra la especificación funcional RN-01–RN-11, cubriendo API, flujos de navegador y carga. Las pruebas detectan discrepancias; no sustituyen correcciones en el sistema bajo prueba.

## Estrategia

- **API:** Playwright Test y `APIRequestContext` para reglas de transferencias, autenticación, permisos y movimientos.
- **Navegador:** Playwright con Chromium para login, transferencia y accesibilidad.
- **Carga:** k6 para solicitudes de transferencia con token Bearer.
- **Reporte/observabilidad:** Playwright HTML y Allure; Grafana con InfluxDB local para visualizar métricas de k6.
- **Estado:** los datos viven en memoria y cada usuario tiene una única sesión activa. Playwright está configurado con un worker para evitar concurrencia entre pruebas.

## Requisitos

- Aplicación accesible en `http://localhost:8080` y respuesta `{"status":"ok"}` en `/api/health`.
- Node.js, dependencias npm instaladas y Chromium disponible para Playwright.
- `.env` local con `BASE_URL`, `CLIENTE_USER`, `CLIENTE_PASSWORD`, `SUPERVISOR_USER` y `SUPERVISOR_PASSWORD`. No registrar valores de secretos.
- k6 disponible en `PATH` para pruebas de carga.
- Datos semilla limpios para las pruebas que crean transferencias. El reinicio de `sbp` restaura las semillas, pero requiere autorización porque descarta el estado en memoria.

## Cobertura

| Área | Reglas/casos | Archivo |
|---|---|---|
| Sesión y permisos | RN-09, token faltante/inválido, sesión reemplazada, acceso a cuenta ajena | `tests-lugo/api/auth.spec.ts` |
| Movimientos | RN-10, límites de fecha, orden, fecha inválida | `tests-lugo/api/movimientos.spec.ts` |
| Transferencias | RN-01–RN-08, monto/concepto, cuentas, aprobación, límites, GMF, saldo | `tests-lugo/api/transferencias.spec.ts` |
| Accesibilidad | RN-11, etiquetas y mensaje de error | `tests-lugo/ui/accessibility.spec.ts` |
| Flujos de usuario | Login válido/inválido y transferencia inmediata | `tests-lugo/ui/login.spec.ts`, `tests-lugo/ui/transferencias.spec.ts` |

Playwright reconoce **26 pruebas en 6 archivos**. La suite contiene efectos laterales: transferencias válidas cambian saldos, movimientos y límites diarios.

## Ejecución

```powershell
npx playwright test --list
npm run test:api
npm run test:ui
npx playwright test
```

Reporte Playwright:

```powershell
npx playwright show-report
```

Reporte Allure después de una ejecución con resultados:

```powershell
npm run allure
```

Prueba k6 desde PowerShell, con un token recién emitido y solo en datos descartables:

```powershell
$env:TOKEN = Read-Host "Token vigente obtenido con POST /api/login"
npm run k6 -- --summary-export ".\performance\k6\summary.json" --out "json=.\performance\k6\metrics.json"
Remove-Item Env:TOKEN
```

## Criterios de aceptación

- Una prueba pasa solo si el resultado observado coincide con la especificación, no solo si la aplicación respondió.
- Cada comando se evalúa por su código de salida; cualquier código distinto de 0 significa que ese nivel falla.
- Las pruebas de monto, aprobación, GMF y límite diario deben repetirse en estado semilla conocido.
- La suite completa requiere cero fallos inesperados; defectos confirmados del producto deben reportarse, no ocultarse ni convertirse en aprobaciones.
- k6 requiere códigos esperados en checks y todos los umbrales configurados aprobados. Una latencia baja no compensa solicitudes fallidas.

## Estado y límites de la validación

- Disponibilidad observada: `/api/health` respondió `ok`; Node.js y Docker están disponibles.
- Descubrimiento: 26 tests en 6 archivos, salida 0.
- Suite Playwright completa, evidencia del 2026-12-02: 17 aprobadas, 8 fallidas y 1 omitida en 43,4 s; el anexo no conserva el código de salida ni confirma que los datos estuvieran en estado semilla.
- Fallos recientes: RN-10 devolvió cero movimientos del día; RN-01 falló en monto no numérico y monto mínimo; RN-03 recibió HTTP 500; RN-04/RN-05 recibieron HTTP 422 donde se esperaban otros estados; RN-11 no encontró etiqueta accesible `Monto`.
- API de autenticación: 3 aprobadas en una ejecución aislada anterior, salida 0.
- k6 smoke, evidencia del 2026-12-02: 2/2 checks, 0 % de errores HTTP y p95 4,72 ms; todos los umbrales reportados pasaron. Es una comprobación básica de `/api/health`, no una prueba de carga.
- k6 anterior de 10 VUs/5 minutos: 100 % de errores y p95 17,72 ms; no se conservaron códigos HTTP.
- ZAP Baseline pendiente: ZAP Desktop pidió elevación durante la instalación y la imagen Docker no inició por archivos esenciales vacíos; no se generó reporte ni se efectuó evaluación de seguridad.
- No se reinició el contenedor; restaurar semillas requiere autorización porque borra el estado en memoria.

Ver el registro detallado en [runtime-validation-report.md](./runtime-validation-report.md) y las decisiones en [DECISIONES.md](./DECISIONES.md).

# Banco Andino — Automatización QA

Proyecto de pruebas de interfaz, API y carga para el Portal de Transferencias Banco Andino.

## Herramientas

- **Playwright:** pruebas UI con Chromium y pruebas API.
- **Allure:** reporte navegable de ejecuciones Playwright.
- **k6:** carga sobre el endpoint de transferencias.
- **OWASP ZAP:** escaneo de seguridad web pasivo con Baseline Scan.
- **Grafana + InfluxDB:** stack local para enviar y visualizar métricas de k6.

## Requisitos

- Node.js y dependencias npm instaladas.
- Aplicación disponible en `http://localhost:8080`.
- Variables de entorno definidas localmente en `.env`: `BASE_URL`, `CLIENTE_USER`, `CLIENTE_PASSWORD`, `SUPERVISOR_USER`, `SUPERVISOR_PASSWORD`.
- k6 instalado y disponible en `PATH` (`k6 version`).
- CLI Allure disponible (`allure --version`) para visualizar los resultados.



## Ejecutar Playwright

Desde PowerShell, en la raíz del proyecto:

```powershell
npx playwright test --list
npx playwright test
```

Scripts de ejecución por nivel:

```powershell
npm run test:api
npm run test:ui
```

Archivos de pruebas:

- `tests-lugo/api/auth.spec.ts`: token, sesión y permisos.
- `tests-lugo/api/movimientos.spec.ts`: fechas, filtros y orden de movimientos.
- `tests-lugo/api/transferencias.spec.ts`: reglas RN-01–RN-08.
- `tests-lugo/ui/login.spec.ts`: login válido e inválido.
- `tests-lugo/ui/transferencias.spec.ts`: transferencia desde la interfaz.
- `tests-lugo/ui/accessibility.spec.ts`: etiquetas y mensajes accesibles, RN-11.

La suite reconoce **26 pruebas en 6 archivos**. La aplicación conserva los datos en memoria; los tests de transferencias modifican saldos y registros. No ejecutes una suite completa con estado contaminado si necesitas resultados repetibles.

## Reportes y evidencia

Reporte HTML de Playwright:

```powershell
npx playwright show-report
```

Reporte Allure, después de ejecutar pruebas:

```powershell
npm run allure
```

El comando equivale a `allure serve allure-results`; sirve el reporte temporalmente. Si el CLI no está disponible, instálalo/configúralo en el entorno local antes de ejecutarlo.

## Ejecutar k6

`npm run k6` usa `performance/k6/nonfunctional.js`: smoke, carga, estrés, pico, resistencia, capacidad o latencia. El perfil smoke consulta `/api/health` sin modificar datos:

```powershell
$env:TEST_TYPE = "smoke"
npm run k6
Remove-Item Env:TEST_TYPE
```

Los demás perfiles hacen una consulta autenticada de solo lectura a `/api/transferencias`. Selecciona un perfil, define un token vigente de `POST /api/login` sin `Bearer`, y ejecuta:

```powershell
$env:TEST_TYPE = "load"
$env:TOKEN = Read-Host "Token vigente obtenido con POST /api/login"
npm run k6 -- --summary-export ".\performance\k6\summary-load.json" --out "json=.\performance\k6\metrics-load.json"
Remove-Item Env:TOKEN
Remove-Item Env:TEST_TYPE
```

Perfiles disponibles: `smoke`, `load`, `stress`, `spike`, `soak`, `capacity` y `latency`. Los perfiles autenticados duran menos de 15 minutos y requieren token recién emitido. Para conservar evidencia, cambia el sufijo `load` de los archivos JSON por el perfil ejecutado.

El script anterior `performance/k6/transferencias-load.js` sigue haciendo POST y alterando saldos; se ejecuta explícitamente con `npm run k6:transferencias` y solo debe usarse con datos descartables.

## Ver gráficas de k6 en Grafana

El stack local usa Docker Compose, Grafana e InfluxDB. Los puertos se publican solo en `localhost`.

Inicia los servicios:

```powershell
npm run grafana:up
```

Abre `http://localhost:3000` e inicia sesión con `admin` / `admin`; Grafana pedirá cambiar la contraseña inicial. El dashboard **k6 - Rendimiento Banco Andino** aparece en la carpeta **Rendimiento**.

Ejecuta el smoke test y envía sus métricas a Grafana:

```powershell
npm run k6:grafana
```

Para seleccionar otro perfil usa `TEST_TYPE` y, si el perfil lo requiere, un token vigente en `TOKEN`. El dashboard muestra latencia p95, solicitudes por segundo, tasa de errores, checks aprobados, usuarios virtuales y respuestas por código HTTP. El smoke consulta únicamente `/api/health`; no modifica datos.

Ejemplo de carga de solo lectura con token:

```powershell
$env:TEST_TYPE = "load"
$env:TOKEN = Read-Host "Token vigente de /api/login, sin la palabra Bearer"
npm run k6:grafana
Remove-Item Env:TOKEN
Remove-Item Env:TEST_TYPE
```

k6 2.4 muestra una advertencia de que su salida nativa a InfluxDB se retirará en k6 v3; funciona con la versión instalada. Al actualizar a k6 v3 habrá que migrar el exportador, por ejemplo a OpenTelemetry.

Detén Grafana e InfluxDB sin borrar métricas:

```powershell
npm run grafana:down
```

Los datos se guardan en volúmenes Docker persistentes. Para borrar esos volúmenes y sus métricas guardadas, ejecuta `docker compose -f compose.grafana.yml down -v`.

## Escaneo de seguridad con OWASP ZAP

El script automatiza un **Baseline Scan pasivo** contra el portal local: spider breve y reglas pasivas, sin active scan ni credenciales.

```powershell
.\scripts\zap-baseline.ps1
```

Genera `zap-baseline.html` y `zap-baseline.json` en la raíz del proyecto. Requiere que Docker Desktop esté operativo y que el portal responda `ok` en `/api/health`. Los reportes están excluidos de Git.

El escaneo no cubre endpoints autenticados porque no está configurado el login JSON/Bearer del sistema. Alcance, límites y registro del intento están en [docs/security/zap-baseline.md](./docs/security/zap-baseline.md).

## Resultados y limitaciones conocidos

- `npx playwright test --list`: 26 pruebas encontradas; código de salida 0.
- Suite Playwright completa, evidencia del 2026-12-02: 17 aprobadas, 8 fallidas y 1 omitida en 43,4 s; no se confirmó estado semilla limpio ni se conservó el código de salida.
- Fallos recientes observados: RN-01 (monto mínimo/código para no numérico), RN-03 (HTTP 500), RN-04 y RN-05 (HTTP 422 inesperados), RN-10 (sin movimientos del día) y RN-11 (etiqueta accesible `Monto` ausente).
- API de autenticación: 3 pruebas aprobadas en una ejecución aislada anterior; la suite completa todavía contiene fallos.
- k6 smoke, evidencia del 2026-12-02: 2/2 checks, 0 % de errores HTTP y p95 4,72 ms; todos los umbrales reportados pasaron. Solo verifica `/api/health`, no es una prueba de carga.
- k6 de carga anterior (10 VUs, 5 minutos): 440.649 solicitudes; p95 17,72 ms y 100 % fallidas. No se conservaron códigos HTTP.
- ZAP Baseline no se ejecutó: el instalador de escritorio requirió elevación y la imagen Docker no pudo iniciar. No se generaron informes ni hay hallazgos de ZAP.
- Grafana e InfluxDB están configurados para ejecución local; las métricas se visualizan al ejecutar `npm run k6:grafana`.

La aplicación en memoria vuelve a las semillas al reiniciar el contenedor `sbp`. Ese reinicio elimina los cambios en memoria; no hacerlo sin autorización.

Consulta el plan, los casos, decisiones y evidencia detallada:

- [Comandos de ejecución manual](./COMANDOS-EJECUCION.md)
- [Plan de pruebas](./PLAN-PRUEBAS.md)
- [Casos de prueba](./CASOS-PRUEBA.md)
- [Defectos observados](./DEFECTOS.md)
- [Decisiones](./DECISIONES.md)
- [Informe de validación](./runtime-validation-report.md)

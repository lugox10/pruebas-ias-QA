# Comandos de ejecución manual

Ejecuta estos comandos desde PowerShell en la carpeta del proyecto.

```powershell
Set-Location C:\Prueba-QA-SDET-Lugo
```

## Comprobar la aplicación

```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

Debe responder con `status: ok`.

## Playwright

Listar las pruebas:

```powershell
npx playwright test --list
```

Ejecutar toda la suite o solo API/UI:

```powershell
npx playwright test
npm run test:api
npm run test:ui
```

Abrir el reporte HTML de la última ejecución:

```powershell
npx playwright show-report
```

## Allure

Primero ejecutar Playwright para generar los resultados; luego abrir Allure:

```powershell
npx playwright test

npx allure-commandline serve allure-results
```

`npm run allure` requiere que el comando `allure` esté instalado y disponible en `PATH`.

## k6

El script `performance/k6/nonfunctional.js` permite seleccionar perfiles con `TEST_TYPE`. Por defecto ejecuta un smoke test sin autenticación que consulta `/api/health`.

Smoke test:

```powershell
$env:TEST_TYPE = "smoke"
npm run k6
Remove-Item Env:TEST_TYPE
```

Los perfiles `load`, `stress`, `spike`, `soak`, `capacity` y `latency` consultan `GET /api/transferencias`, sin crear transferencias. Necesitan un token vigente de `POST /api/login`, sin el prefijo `Bearer`. Genera uno justo antes de ejecutar; la sesión dura 15 minutos.

```powershell

npm run k6
$env:TEST_TYPE = "load"
$env:TOKEN = Read-Host "Token vigente de /api/login, sin la palabra Bearer"
npm run k6 -- --summary-export ".\performance\k6\summary-load.json" --out "json=.\performance\k6\metrics-load.json"
Remove-Item Env:TOKEN
Remove-Item Env:TEST_TYPE
```

Valores válidos de `TEST_TYPE`: `smoke`, `load`, `stress`, `spike`, `soak`, `capacity`, `latency`. Ejecuta un perfil a la vez; para guardar evidencia, cambia el sufijo del nombre de los JSON al perfil correspondiente. Los umbrales son p95 <800 ms, fallos HTTP <1 % y checks >99 %.

Los perfiles tienen máximos conservadores: stress/spike/capacity hasta 10 VUs, soak 2 VUs por 10 minutos. No inicies otro login con el mismo usuario durante el perfil: RN-09 invalida la sesión anterior.

El script antiguo que crea transferencias permanece disponible, pero modifica saldos y límites. Úsalo solo en datos descartables:

```powershell
$env:TOKEN = Read-Host "Token vigente de /api/login, sin la palabra Bearer"
npm run k6:transferencias
Remove-Item Env:TOKEN
```

## Grafana para visualizar métricas k6

Iniciar Grafana e InfluxDB:

```powershell
npm run grafana:up
```

Abrir `http://localhost:3000`, iniciar sesión con `admin` / `admin` y cambiar la contraseña inicial. El dashboard **k6 - Rendimiento Banco Andino** estará en la carpeta **Rendimiento**.

Enviar métricas del perfil smoke:

```powershell
npm run k6:grafana
```

Para enviar un perfil autenticado como `load`:

```powershell
$env:TEST_TYPE = "load"
$env:TOKEN = Read-Host "Token vigente de /api/login, sin la palabra Bearer"
npm run k6:grafana
Remove-Item Env:TOKEN
Remove-Item Env:TEST_TYPE
```

Los perfiles autenticados requieren un token vigente en `TOKEN`. Los datos permanecen en volúmenes Docker; `npm run grafana:down` detiene los servicios sin borrarlos. Los puertos de Grafana e InfluxDB están limitados a `localhost`.

k6 2.4 puede mostrar una advertencia de obsolescencia del output InfluxDB; el envío funciona en esta versión. Al actualizar a k6 v3 habrá que migrar el exportador.

## OWASP ZAP Baseline

`zap.bat` no se reconoce porque la instalación de escritorio no está en el `PATH`. Para el reporte básico pasivo, usa el script `zap-baseline.py` de la imagen oficial de ZAP desde Docker. No ejecuta un active scan.

```powershell
$workspace = (Get-Location).Path

docker run --rm -t `
  -v "${workspace}:/zap/wrk/:rw" `
  ghcr.io/zaproxy/zaproxy:stable `
  zap-baseline.py `
  -t http://host.docker.internal:8080/ `
  -m 1 `
  -T 5 `
  -r /zap/wrk/zap-baseline.html `
  -J /zap/wrk/zap-baseline.json
```

Los reportes quedan en la raíz: `zap-baseline.html` y `zap-baseline.json`. `host.docker.internal` permite que el contenedor ZAP llegue al servidor en Windows; dentro del contenedor, `localhost` apuntaría al propio contenedor.

La opción `-v` comparte solamente la carpeta del proyecto para que los reportes sobrevivan al cierre del contenedor; **no monta el daemon de Docker**. Requiere que Docker Desktop y su almacenamiento estén operativos. En el intento del 2026-12-02 el contenedor no inició: Docker no encontró el usuario `zap`, y los lanzadores de la imagen aparecieron vacíos. No se produjo un reporte.

También se intentó instalar ZAP Desktop con `winget install --id ZAP.ZAP -e`. La dependencia Temurin JRE 17 se instaló, pero el instalador de ZAP 2.17.1 terminó con código 1 al solicitar elevación; `winget list --id ZAP.ZAP` confirmó que ZAP no quedó instalado. No se realizó un escaneo ni se generaron informes. Reintentar cuando Docker esté reparado o ZAP pueda instalarse con los permisos requeridos.

El baseline spideriza la aplicación y ejecuta reglas pasivas. No autentica el escaneo ni cubre rutas protegidas. Ejecutarlo solo contra esta aplicación local de pruebas.


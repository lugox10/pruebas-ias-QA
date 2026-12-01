# Banco Andino — Automatización QA

Proyecto de pruebas de interfaz y carga para el Portal de Transferencias Banco Andino.

## Herramientas

- **Playwright:** pruebas UI con Chromium.
- **Allure:** reporte navegable de ejecuciones Playwright.
- **k6:** carga sobre el endpoint de transferencias.
- **Grafana:** visualización propuesta para métricas k6; aún requiere configurar un datasource y un dashboard.

## Requisitos

- Node.js y dependencias npm instaladas.
- Aplicación disponible en `http://localhost:8080`.
- Variables de entorno definidas en `.env`: `BASE_URL`, `CLIENTE_USER` y `CLIENTE_PASSWORD`.
- k6 instalado y disponible en el `PATH` (`k6 version`).
- Para Allure, tener instalado su CLI (`allure --version`).

La configuración de Playwright carga `.env` desde `playwright.config.ts`. Si una clave incluye `#`, escríbela entre comillas en `.env`. No compartas ni publiques el archivo con credenciales.

## Ejecutar las pruebas Playwright

Desde la raíz del proyecto, ejecutar la suite:

```powershell
npx playwright test
```

Los casos están en `tests-lugo/ui/`:

- `login.spec.ts`: ingreso válido e intento con credenciales inválidas.
- `transferencias.spec.ts`: creación de una transferencia inmediata.

Para ejecutar solo los casos de login:

```powershell
npx playwright test tests-lugo/ui/login.spec.ts
```

Para ejecutar solo la transferencia:

```powershell
npx playwright test tests-lugo/ui/transferencias.spec.ts
```

### Última ejecución reportada

- Suite completa: 2 aprobadas en 11,3 s.
- Archivo de login: 2 aprobadas en 7,6 s (son los mismos casos repetidos).
- La salida de la suite completa mostró 2 pruebas en total; el caso de transferencia UI no queda confirmado por esa evidencia.

## Ver evidencia de Playwright

Playwright guarda el reporte HTML y, cuando hay fallos, la evidencia configurada (captura, video y trace).

```powershell
npx playwright show-report
```

El reporter de Allure genera resultados en `allure-results`. Después de ejecutar Playwright, abrir el reporte Allure con:

```powershell
allure serve allure-results
```

También está definido el script:

```powershell
npm run allure
```

`allure serve` genera y sirve el reporte temporalmente. Si el comando `allure` no existe, instala/configura el CLI de Allure antes de usarlo.

## Ejecutar la prueba de carga k6

El escenario de `performance/k6/transferencias-load.js` envía transferencias a `http://localhost:8080/api/transferencias`, con 10 usuarios virtuales durante 5 minutos. Requiere un token obtenido con `POST /api/login`; asignarlo a `TOKEN` **sin el prefijo `Bearer`**.

En PowerShell, desde la raíz:

```powershell
$env:TOKEN = Read-Host "Token vigente obtenido con POST /api/login"
npm run k6
Remove-Item Env:TOKEN
```

Para guardar un resumen y las métricas crudas como evidencia:

```powershell
$env:TOKEN = Read-Host "Token vigente obtenido con POST /api/login"
npm run k6 -- --summary-export ".\performance\k6\summary.json" --out "json=.\performance\k6\metrics.json"
Remove-Item Env:TOKEN
```

No agregues `Bearer` al valor de `TOKEN`: el script añade ese prefijo. El token dura 15 minutos y un nuevo login invalida el token anterior; genera uno nuevo inmediatamente antes de la ejecución.

La salida de consola y `summary.json` contienen el resumen de la ejecución; `metrics.json` contiene las métricas emitidas por k6, incluidos tags útiles para diagnosticar códigos de respuesta. Los umbrales configurados son `p(95)<800 ms` y menos del 1 % de solicitudes fallidas.

### Resultado k6 reportado

La ejecución de 5 minutos con 10 VUs registró 440.649 solicitudes (aprox. 1.468,54/s). El p95 fue 17,72 ms y cumplió su umbral; sin embargo, el 100 % de las solicitudes falló y ningún check aceptó el estado `201` o `202`. **La prueba falló** por el umbral de errores. Esa ejecución no guardó el JSON de métricas ni informó los códigos HTTP; no se puede atribuir una causa exacta con la salida disponible.

La comprobación de entorno reportó que la clave cargada no incluía `#`. Verifica qué variable llega realmente a Playwright; no publiques la clave ni el token en logs, Markdown o Git.

> **Precaución:** k6 crea transferencias reales en la aplicación y puede modificar saldos y límites diarios. Ejecuta el escenario solo contra datos de prueba que puedas descartar. Grafana no está conectado todavía; estos archivos no crean un dashboard automáticamente.

## Documentación

- [Decisiones del proyecto](./DECISIONES.md)
- [Plan de pruebas](./PLAN-PRUEBAS.md)
- [Casos de prueba](./CASOS-PRUEBA.md)
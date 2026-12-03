# Informe de validación de ejecución — Banco Andino

**Actualizado:** 2026-12-03  
**Objetivo:** `C:\Prueba-QA-SDET-Lugo` contra `http://localhost:8080`

## Resumen

| Nivel | Estado | Código de salida | Evidencia |
|---|---|---:|---|
| Disponibilidad | PASS | No registrado | `GET /api/health` respondió `{"status":"ok"}` durante la comprobación previa a ZAP. |
| Suite Playwright completa | FAIL | No conservado | 26 tests: 17 aprobadas, 8 fallidas y 1 omitida; duración 43,4 s. |
| k6 smoke | PASS | No registrado | 2/2 checks; 1 solicitud HTTP, 0 % fallidas y p95 de 4,72 ms. Todos los umbrales reportados pasaron. |
| Grafana + InfluxDB | PASS | 0 | Contenedores activos, dashboard provisionado y mediciones k6 confirmadas en InfluxDB. |
| ZAP Baseline | BLOCKED | 125 (Docker) | Docker no pudo iniciar la imagen. La instalación de ZAP Desktop también falló al requerir elevación. No hubo escaneo ni reportes. |

**Resultado general: FAIL / requiere investigación y reejecución.** La ejecución completa sí se realizó, pero no se confirmó que partiera de datos semilla limpios. El smoke de k6 pasó; no equivale a una prueba de carga.

## Entorno

```text
docker: AVAILABLE — Docker Server 29.9.2
node: AVAILABLE — v26.13.1
playwright: AVAILABLE — pruebas Chromium ejecutadas correctamente
infra-tier: aplicación externa con estado en memoria; sin gestión de infraestructura por la suite
browser-tier: PRIMARY (Playwright)
```

## Evidencia de ejecución

### Descubrimiento

```text
Comando: npx playwright test --list
Resultado: 26 tests en 6 archivos
Código de salida: 0
```

### Suite Playwright completa — evidencia recibida el 2026-12-02

```text
Comando: npx playwright test
Resultado: 17 aprobadas, 8 fallidas, 1 omitida
Duración: 43,4 s
Código de salida: no conservado en el anexo
```

Fallos observados:

- RN-10: la consulta de movimientos del día devolvió una lista vacía; la prueba esperaba al menos un movimiento.
- RN-01: para monto no numérico se recibió `SOLICITUD_INVALIDA`, se esperaba `MONTO_INVALIDO`.
- RN-01: el mínimo de $1.000 recibió HTTP 400 `MONTO_INVALIDO`; se esperaba HTTP 201.
- RN-03: la validación de titularidad recibió HTTP 500; se esperaba HTTP 422.
- RN-04: una transferencia hasta $3.000.000 recibió HTTP 422; se esperaba HTTP 201.
- RN-05: el intento de aprobación por CLIENTE recibió HTTP 422; se esperaba HTTP 403.
- RN-05: la primera aprobación por supervisor recibió HTTP 422; se esperaba HTTP 200. La prueba no confirmó la segunda aprobación.
- RN-11: `getByLabel('Monto')` no encontró el campo asociado a una etiqueta visible.

El anexo no identifica el caso omitido ni conserva el código numérico de salida. Los resultados son observaciones de la aplicación bajo prueba; la causa requiere análisis y repetición controlada.

### API de autenticación

```text
Comando: npx playwright test tests-lugo/api/auth.spec.ts
Resultado: 3 aprobadas, 0 fallidas
Código de salida: 0
```

Se verificaron token faltante/inválido, invalidación de sesión al iniciar sesión de nuevo y acceso denegado a movimientos de una cuenta ajena.

### Accesibilidad UI — ejecución aislada anterior

```text
Comando: npx playwright test tests-lugo/ui/accessibility.spec.ts
Resultado: 1 aprobada, 1 fallida
Código de salida: 1
Fallo: getByLabel('Monto') no encontró el campo
```

El caso de alerta para credenciales inválidas pasó. El incumplimiento de la etiqueta requiere corregirse en la aplicación bajo prueba; el alcance de este proyecto es la automatización y documentación.

### Ejecución API anterior

La primera ejecución API compartida por el usuario reportó 13 casos, con 4 aprobados y 9 fallidos. No se registró el código numérico de salida en la evidencia conservada. Los fallos incluyeron:

- Monto de $1.000 rechazado aunque RN-01 lo incluye.
- Aprobación de una transferencia por CLIENTE aceptada con HTTP 200 aunque RN-05 exige 403.
- Cálculo GMF observado distinto al esperado para una cuenta exenta.
- La prueba de RN-06 no quedó confirmada por efectos de ejecuciones previas sobre los datos.

Esta ejecución no equivale a la suite actual de 21 casos API.

### k6 anterior

```text
10 VUs durante 5 minutos
440.649 solicitudes
p95 = 17,72 ms (umbral <800 ms aprobado)
http_req_failed = 100 % (umbral <1 % incumplido)
checks 201/202 = 0/440.649
Código numérico de salida: no conservado; la salida indicó umbral excedido
```

El reporte original no capturó los códigos HTTP de las respuestas. La causa no está confirmada. El script hace transferencias con efectos reales; evitar repetir la carga alta en datos que no sean descartables.

### k6 smoke — evidencia recibida el 2026-12-02

`npm run k6` ejecutó el perfil predeterminado `smoke` contra `/api/health`: 2/2 checks pasaron, una solicitud HTTP, 0 % de solicitudes fallidas y p95 de 4,72 ms. Los umbrales mostrados (`checks >99 %`, `p95 <800 ms`, `http_req_failed <1 %`) pasaron. Esto no sustituye ni revoca el resultado fallido de la carga anterior de transferencias.

### Grafana e InfluxDB — 2026-12-03

Se inició el stack local con `npm run grafana:up`. Grafana respondió en `http://localhost:3000/api/health`; InfluxDB respondió y creó la base `k6`. Se ejecutó `npm run k6:grafana` cuatro veces con el perfil smoke existente: cada ejecución pasó los 2 checks y recibió HTTP 200 de `/api/health`. La consulta `SHOW MEASUREMENTS` confirmó las mediciones de k6 y la API de Grafana encontró el dashboard `k6-performance`, con seis paneles.

Las consultas de latencia p95, solicitudes/segundo, errores, checks, VUs y código HTTP devolvieron series; el smoke dejó muestras de baja tasa, no una prueba representativa de carga. El dashboard se abrió en el navegador y mostró los paneles. k6 2.4 advierte que su output InfluxDB se retirará en k6 v3; el envío actual sí funciona. No se modificó el código de pruebas ni se ejecutó ZAP.

### OWASP ZAP — intento bloqueado

`winget install --id ZAP.ZAP -e` descargó y verificó ZAP 2.17.1, pero el instalador terminó con código 1 al solicitar elevación; `winget list --id ZAP.ZAP` no encontró ZAP instalado. La dependencia Temurin JRE 17 sí se instaló.

El intento con Docker tampoco inició: error al resolver el usuario `zap`; la inspección encontró vacíos `/etc/passwd`, `/zap/zap-baseline.py` y `/zap/zap.sh`. Ejecutar con UID numérico dio `exec format error`. Tras volver a descargar la imagen se observó el mismo digest y el mismo problema. No se generaron `zap-baseline.html` ni `zap-baseline.json`, y **no se realizó una evaluación de seguridad**.

## Datos y limitaciones

- La aplicación respondió en `/api/health`; no se inició un proceso nuevo.
- Las semillas del backend son volátiles. Ejecuciones API anteriores cambiaron datos; `docker restart sbp` los restaura, pero elimina el estado en memoria. **No se reinició** porque requiere autorización explícita.
- La clave reportada previamente por `.env` tenía 6 caracteres y no incluía `#`, a pesar de que la semilla documentada indica `Andino#2026`. No se exponen valores secretos.
- No se confirmó que la ejecución completa del 2026-12-02 comenzara con semillas limpias. Para obtener resultados repetibles, restaurar los datos solo con autorización, verificar variables localmente y repetir `npx playwright test`, guardando el código de salida.

## Cobertura disponible

| Área | Archivos | Estado |
|---|---|---|
| API de sesión/permisos, RN-09 | `tests-lugo/api/auth.spec.ts` | 3 aprobadas en ejecución aislada |
| API de movimientos, RN-10 | `tests-lugo/api/movimientos.spec.ts` | Falló en la ejecución completa: lista del día vacía |
| API transferencias, RN-01–RN-08 | `tests-lugo/api/transferencias.spec.ts` | Fallos observados en RN-01, RN-03, RN-04 y RN-05; requiere repetición controlada |
| UI login/transferencia | `tests-lugo/ui/login.spec.ts`, `tests-lugo/ui/transferencias.spec.ts` | Incluida en la suite completa; el anexo no individualiza resultados por archivo |
| Accesibilidad, RN-11 | `tests-lugo/ui/accessibility.spec.ts` | Falla asociación del campo `Monto` |

## Veredicto

```text
environment:
  docker: AVAILABLE — Server 29.9.2
  node: AVAILABLE — v26.13.1
  playwright: AVAILABLE — ejecución de Chromium observada
  infra-tier: aplicación externa en memoria — no se reinició
  browser-tier: PRIMARY (Playwright)
startup: PASS — aplicación ya activa, GET /api/health → status ok
integration: FAIL — suite completa: 17 passed, 8 failed, 1 skipped; estado semilla no confirmado
e2e: FAIL — falla de etiqueta accesible `Monto`; incluido en las 8 pruebas fallidas
load: PASS — perfil k6 smoke; no representa prueba de carga
security: BLOCKED — ZAP no inició; sin evaluación ni reporte
observability: PASS — Grafana e InfluxDB activos; dashboard provisionado y métricas k6 recibidas
overall: FAIL — fallos observados en Playwright y ZAP Baseline pendiente
```

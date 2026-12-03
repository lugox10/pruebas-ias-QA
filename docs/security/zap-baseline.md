# OWASP ZAP Baseline — Portal Banco Andino

## Alcance seguro

La automatización usa el escaneo **Baseline** de ZAP contra la aplicación local. Incluye spidering breve y reglas pasivas; no ejecuta el escaneo activo de ataques. Se limita deliberadamente a `http://localhost:8080/`.

El spider envía solicitudes HTTP de lectura. Ejecutarlo únicamente contra el entorno de pruebas Banco Andino, con la aplicación disponible y datos sintéticos. No apuntar el script a sistemas ajenos ni cambiar su URL fija. No se envían credenciales ni tokens.

## Prerrequisitos

- Portal activo y `GET http://localhost:8080/api/health` devolviendo `{"status":"ok"}`.
- Docker Desktop con el daemon Linux disponible.
- Acceso a `ghcr.io/zaproxy/zaproxy:stable` para descargar la imagen oficial de ZAP.

## Ejecutar en Windows / PowerShell

Desde la raíz del proyecto:

```powershell
.\scripts\zap-baseline.ps1
```

El escaneo limita el spider a un minuto y la espera de análisis pasivo a cinco minutos. Los reportes se generan en la raíz del proyecto: `zap-baseline.html` y `zap-baseline.json`. Están excluidos de Git; revisa/sanitiza los reportes antes de compartirlos.

Los códigos de salida de ZAP y sus mensajes se deben conservar como evidencia. Una advertencia no equivale automáticamente a vulnerabilidad confirmada: revisar manualmente el hallazgo, la URL, evidencia y falsos positivos antes de abrir un defecto.

## Límites

- El escaneo no se autentica. El backend usa `POST /api/login`, bearer tokens, sesión única por usuario y expiración; por ello las rutas protegidas pueden quedar fuera o responder 401.
- No prueba el flujo autenticado de transferencias ni intenta eludir controles de acceso.
- No es un escaneo activo ni sustituye pruebas manuales, revisión de código ni validación de hallazgos.
- Grafana y k6 no forman parte del escaneo ZAP.

## Registro de intento en este entorno

**2026-12-02:** La aplicación respondió `{"status":"ok"}` y Docker Server informó versión `29.9.2`. Se intentó ejecutar el script contra `http://host.docker.internal:8080/`, usando la imagen oficial `ghcr.io/zaproxy/zaproxy:stable`.

El contenedor no inició: Docker informó que no encuentra el usuario `zap`. La inspección mostró que `/etc/passwd`, `/zap/zap-baseline.py` y `/zap/zap.sh` tienen tamaño cero; ejecutar con UID numérico tampoco funcionó (`exec format error`). Se volvió a descargar la imagen, pero el mismo digest presentó el mismo problema. El intento terminó con código 125 antes de iniciar el escaneo.

Como alternativa, se ejecutó `winget install --id ZAP.ZAP -e`. Temurin JRE 17 se instaló, pero el instalador de ZAP 2.17.1 terminó con código 1 al solicitar elevación. `winget list --id ZAP.ZAP` no encontró ZAP instalado.

**No se generaron `zap-baseline.html` ni `zap-baseline.json`; no se realizó una evaluación de seguridad ni hay hallazgos que reportar.** No se ejecutó active scan. Se requiere reparar/verificar el almacenamiento de Docker o instalar ZAP con los permisos requeridos y repetir el baseline.

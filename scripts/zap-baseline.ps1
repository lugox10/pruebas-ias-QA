$ErrorActionPreference = 'Stop'

$target = 'http://host.docker.internal:8080/'
$healthUrl = 'http://localhost:8080/api/health'
$repositoryRoot = Split-Path -Parent $PSScriptRoot

try {
    $health = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 5
} catch {
    throw "La aplicación no está disponible en $healthUrl. Iníciala antes de ejecutar ZAP."
}

if ($health.status -ne 'ok') {
    throw "La comprobación de salud no devolvió status=ok en $healthUrl."
}

$dockerInfo = & docker info --format '{{.ServerVersion}}' 2>&1
if ($LASTEXITCODE -ne 0) {
    throw "Docker no está disponible: $dockerInfo"
}

& docker run --rm -t `
    -v "${repositoryRoot}:/zap/wrk/:rw" `
    ghcr.io/zaproxy/zaproxy:stable `
    zap-baseline.py `
    -t $target `
    -m 1 `
    -T 5 `
    -r /zap/wrk/zap-baseline.html `
    -J /zap/wrk/zap-baseline.json

$zapExitCode = $LASTEXITCODE
if ($zapExitCode -ne 0) {
    Write-Error "ZAP Baseline terminó con código $zapExitCode. Revisa la salida; no se garantiza que los reportes se hayan generado."
    exit $zapExitCode
}

Write-Host "ZAP Baseline terminó correctamente. Reportes: $repositoryRoot\zap-baseline.html y $repositoryRoot\zap-baseline.json"

# Defectos encontrados

## Evidencia de la suite completa — 2026-12-02

La ejecución reportó 17 pruebas aprobadas, 8 fallidas y 1 omitida. No se confirmó que los datos estuvieran en estado semilla limpio ni se conservó el código de salida. Los resultados siguientes son observaciones registradas por prueba; no establecen causa raíz.

### BUG-01 — Rechazo del monto mínimo

RN-01: el monto de $1.000 recibió HTTP 400 con `MONTO_INVALIDO`; la prueba esperaba HTTP 201.

### BUG-02 — Código incorrecto para monto no numérico

RN-01: para un monto no numérico se recibió `SOLICITUD_INVALIDA`; la prueba esperaba `MONTO_INVALIDO`.

### BUG-03 — Error interno al validar titularidad

RN-03: la validación de titularidad recibió HTTP 500; la prueba esperaba HTTP 422.

### BUG-04 — Resultado de aprobación por CLIENTE inconsistente

RN-05: la suite del 2026-12-02 recibió HTTP 422 al intentar aprobar como CLIENTE; esperaba HTTP 403. Una ejecución anterior reportó HTTP 200 para otro intento de aprobación por CLIENTE. Los resultados difieren y requieren repetición controlada antes de confirmar el comportamiento.

### BUG-05 — Aprobación por supervisor no completada

RN-05: la primera aprobación por supervisor recibió HTTP 422; se esperaba HTTP 200. La prueba falló antes de intentar una segunda aprobación, por lo que la evidencia actual no confirma que una transferencia aprobada pueda aprobarse de nuevo.

### BUG-06 — GMF distinto al esperado

Ejecución anterior: para una transferencia de $500.000 desde una cuenta exenta se observó GMF de $2.000; se esperaba $276 según el acumulado semilla. Repetir con datos iniciales verificados.

### BUG-07 — Error de puntero nulo reportado anteriormente

Una evidencia anterior mostró `runtime error: invalid memory address or nil pointer dereference`. No se conservó en el anexo actual la ruta ni el caso que lo produjo; pendiente de reproducción.

### BUG-08 — Transferencia dentro del límite inmediato rechazada

RN-04: una transferencia de hasta $3.000.000 recibió HTTP 422; la prueba esperaba HTTP 201.

### BUG-09 — Consulta de movimientos del día vacía

RN-10: la consulta del día devolvió cero movimientos cuando la prueba esperaba al menos uno. La ejecución no confirma por sí sola si la causa fue el backend o el estado previo de los datos.

### BUG-10 — Campo Monto sin etiqueta accesible

RN-11: `getByLabel('Monto')` no encontró el campo de transferencia asociado a una etiqueta visible.

## OWASP ZAP

ZAP Baseline no llegó a iniciar por fallos de instalación/imagen Docker. **No se realizó un escaneo, no hay hallazgos ZAP confirmados y no se generaron informes HTML/JSON.** El detalle del intento está en [docs/security/zap-baseline.md](./docs/security/zap-baseline.md).

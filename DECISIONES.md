# Decisiones del proyecto de pruebas — Banco Andino

## Contexto

El objetivo es validar el Portal de Transferencias con el tiempo disponible, entregando pruebas funcionales y evidencia que sea fácil de consultar.

## Herramientas seleccionadas

| Herramienta | Decisión y propósito | Estado |
|---|---|---|
| Playwright | Automatizar flujos de usuario en el navegador usando los controles visibles de la aplicación. | Implementados tres casos UI; la evidencia compartida registra dos pruebas aprobadas en la ejecución de la suite. |
| k6 | Generar carga sobre la API y ejercitar el envío de transferencias sin depender del navegador. | Script ejecutado; la tasa de solicitudes fallidas incumplió el umbral. |
| Allure | Presentar los resultados de Playwright en un reporte navegable con pasos y evidencia. | Reporter configurado en Playwright; requiere tener disponible el CLI de Allure para abrir el reporte. |
| Grafana | Facilitar la visualización de métricas temporales de k6 en dashboards. | Considerado, pero la conexión de Grafana a un datasource no quedó implementada por límite de tiempo. |

## Alcance priorizado

Por tiempo se priorizaron tres pruebas UI: dos positivas y una negativa.

1. **Positiva:** un cliente válido inicia sesión y accede a Transferencias.
2. **Negativa:** el portal rechaza credenciales inválidas y muestra un mensaje accesible.
3. **Positiva:** un cliente crea una transferencia inmediata y verifica el estado `COMPLETADA`.

La prueba de carga de k6 apunta al endpoint de creación de transferencias. El escenario actual está configurado con 10 usuarios virtuales durante 5 minutos.

## Parámetros de carga y criterios configurados

- Percentil 95 de duración de solicitudes: menor a 800 ms.
- Tasa de solicitudes HTTP fallidas: menor al 1 %.
- Cada iteración envía una transferencia de $1.000 COP.
- Duración nominal del escenario: 5 minutos, más el tiempo de autenticación y preparación del reporte.

Estos son los parámetros del script; no representan por sí solos un resultado aprobado. El resultado medido debe tomarse de la salida de k6 y de los archivos de evidencia generados al ejecutar la prueba.

## Resultados reportados

### Playwright

- `npx playwright test`: 2 pruebas aprobadas en 11,3 s.
- `npx playwright test tests-lugo/ui/login.spec.ts`: 2 pruebas aprobadas en 7,6 s.
- La segunda ejecución repite los dos casos de login; no se deben sumar como cuatro casos únicos.
- La salida compartida de la suite completa indica que se ejecutaron dos pruebas. No permite confirmar que el caso de transferencia UI se haya ejecutado.
- La comprobación de entorno mostró que la clave cargada tenía 6 caracteres y no contenía `#`, lo que no coincide con el valor esperado en los datos semilla. Aunque Playwright reportó los dos casos de login como aprobados, hay que corregir/verificar la variable efectiva antes de considerar concluyente el login válido.

### k6

- Duración: 5 minutos; máximo de 10 usuarios virtuales.
- Solicitudes: 440.649 (aprox. 1.468,54 solicitudes/s).
- Latencia p95: 17,72 ms; **cumplió** el umbral `<800 ms`.
- Solicitudes HTTP fallidas: 100 %; **incumplió** el umbral `<1 %`.
- Checks de estado `201` o `202`: 0 de 440.649 aprobados.
- **Veredicto:** FALLÓ por `http_req_failed`; el tiempo de respuesta no fue el problema observado.
- No se capturó distribución de códigos HTTP ni salida JSON en esa ejecución; por tanto, la causa concreta (por ejemplo, sesión inválida o rechazo de negocio) no puede determinarse solo con este resumen.

## Consideraciones y riesgos

- Las transferencias de k6 modifican el estado en memoria de la aplicación. Una carga sostenida puede alcanzar el límite diario, reducir el saldo o producir rechazos; ejecutar solo contra un entorno de prueba con datos descartables.
- El contenedor restaura los datos semilla al reiniciarse. El reinicio no se automatiza porque borra los cambios en memoria.
- El token de sesión dura 15 minutos y cada nuevo login invalida la sesión anterior; obtener un token vigente inmediatamente antes de cada prueba de carga.
- Grafana requiere una fuente de métricas configurada (por ejemplo, Prometheus o InfluxDB) y un dashboard. El archivo JSON de salida de k6 sirve como evidencia, pero no se conecta a Grafana automáticamente.
- Las credenciales y el token se suministran localmente mediante `.env` y variables de entorno; no se incluyen en este documento.

## Próximos pasos

1. Conectar k6 a Prometheus o InfluxDB y configurar Grafana con un dashboard de latencia, tasa de errores y solicitudes por segundo.
2. Guardar y revisar los resultados de k6 de cada ejecución.
3. Ampliar gradualmente la cobertura de reglas de negocio y autorización.
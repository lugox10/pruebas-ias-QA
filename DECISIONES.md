# Decisiones del proyecto de pruebas — Banco Andino

## Contexto y alcance

El proyecto automatiza pruebas del Portal de Transferencias contra la especificación funcional RN-01–RN-11. Se usan Playwright para API y navegador, k6 para carga, Allure para reportes de Playwright y Grafana como visualización considerada. Las pruebas se ejecutan contra la aplicación externa en `http://localhost:8080`; no se modifica su código.

La suite descubierta contiene **26 pruebas en 6 archivos**: 21 de API y 5 de UI. El alcance se amplió desde los tres casos UI iniciales para cubrir reglas de negocio, sesión, movimientos y accesibilidad.

## Herramientas seleccionadas

| Herramienta | Decisión | Estado |
|---|---|---|
| Playwright | Pruebas API con `request` y pruebas de navegador Chromium. Un worker reduce interferencia por estado en memoria y sesión única. | 26 casos reconocidos; última suite completa: 17 aprobadas, 8 fallidas y 1 omitida. |
| k6 | Smoke de disponibilidad y perfiles de consulta autenticada; el script legado de transferencias altera datos. | Smoke del 2026-12-02 pasó sus umbrales (2/2 checks, p95 4,72 ms). Carga anterior de transferencias falló con 100 % de errores. |
| Allure | Reporte navegable de ejecuciones Playwright. | `allure-playwright` está instalado/configurado; `allure serve allure-results` abre el reporte cuando existan resultados. |
| Grafana + InfluxDB 1.8 | Stack local en Docker Compose; InfluxDB recibe las métricas k6 y Grafana provisiona el datasource y dashboard. Puertos limitados a loopback. | Verificado con el perfil smoke; `npm run k6:grafana` publica métricas. |

## Patrón de automatización

Se implementó el patrón Page Object Model (POM) para desacoplar la lógica de interacción de la lógica de validación.

Beneficios:

- Reutilización de componentes.
- Menor impacto ante cambios de UI.
- Mejor mantenibilidad.
- Mayor legibilidad de los casos automatizados.

## Arquitectura del proyecto

El proyecto se estructuró utilizando:

- Playwright
- TypeScript
- Page Object Model (POM)
- Variables de entorno (.env)
- Allure Reporting
- k6 para pruebas no funcionales

Estructura:

pages/
tests-lugo/
├── api/
├── ui/
performance/
├── k6/
```

## Cobertura automatizada

- **RN-01–RN-08:** límites del monto, concepto, titularidad/cuentas, ejecución y aprobación, límite diario, GMF, saldo y atomicidad.
- **RN-09:** ausencia/token inválido, invalidación de sesión y acceso a recursos ajenos.
- **RN-10:** filtros de movimientos, fechas inclusivas, ventana de 90 días y orden.
- **RN-11:** etiquetas de campos y presentación accesible de errores.
- **Flujos UI:** login válido/inválido y transferencia inmediata.

El detalle está en [CASOS-PRUEBA.md](./CASOS-PRUEBA.md).

## Evidencia y resultados conocidos

- `npx playwright test --list`: **26 pruebas reconocidas**, código de salida 0.
- `npx playwright test` (evidencia del 2026-12-02): **17 aprobadas, 8 fallidas y 1 omitida**, 43,4 s. No se conservó el código de salida ni se confirmó estado semilla limpio.
- Fallos del último recorrido: RN-10 devolvió cero movimientos del día; RN-01 recibió `SOLICITUD_INVALIDA` para monto no numérico y rechazó $1.000 con HTTP 400; RN-03 devolvió HTTP 500 en validación de titularidad; RN-04 devolvió HTTP 422 para una transferencia esperada como inmediata; RN-05 devolvió HTTP 422 tanto para intento de aprobación por CLIENTE como para la primera aprobación por supervisor; RN-11 no encontró la etiqueta accesible `Monto`.
- `npx playwright test tests-lugo/api/auth.spec.ts`: **3 aprobadas** en una ejecución aislada anterior, código de salida 0.
- Una ejecución API anterior, antes de los últimos ajustes, informó **4 aprobadas y 9 fallidas**. Encontró discrepancias en monto mínimo ($1.000), aprobación de una transferencia por CLIENTE y cálculo GMF de cuenta exenta.
- El smoke k6 del 2026-12-02 completó 1 solicitud a `/api/health`, con 2/2 checks aprobados, 0 % de fallos HTTP y p95 de 4,72 ms; todos los umbrales reportados pasaron. No equivale a carga.
- Solo `npm run k6:grafana` envía las series al datasource local; `npm run k6` conserva su ejecución sin exportador.
- El 2026-12-03 Grafana reconoció y mostró seis paneles; InfluxDB recibió métricas de cuatro ejecuciones smoke. Para validar cargas representativas, usar un perfil autenticado con token vigente.
- Una ejecución k6 anterior de 10 VUs/5 minutos tuvo 440.649 solicitudes, p95 de 17,72 ms y 100 % de fallos. El umbral de latencia pasó y el de errores falló; no se guardaron códigos HTTP.
- La clave cargada previamente por `.env` se reportó con 6 caracteres y sin `#`, aunque el valor semilla especificado es `Andino#2026`. No se registran secretos aquí.

Estos datos no son una aprobación de toda la suite. La aplicación conserva transferencias en memoria y la corrida API anterior modificó esos datos; por ello falta repetir la ejecución completa con semillas limpias.

## Estado de RN-01–RN-11

| Reglas | Estado basado en evidencia disponible |
|---|---|
| RN-01 | Fallaron validación de monto no numérico y aceptación del mínimo en la última suite. |
| RN-03–RN-05 | La última suite observó HTTP 500/422 donde se esperaban 422/201/403/200, respectivamente. Repetir desde estado conocido antes de concluir causa. |
| RN-07 | Discrepancia GMF observada en una ejecución API anterior; la suite más reciente no registró un fallo RN-07. |
| RN-10 | La prueba del día falló porque la lista de movimientos recibida estaba vacía. |
| RN-11 | Incumplimiento observado: etiqueta accesible “Monto” no encontrada. |
| RN-02, RN-06, RN-08 | Casos automatizados; sin fallo concluyente en la evidencia nueva. |
| RN-09 | Tres pruebas API aprobadas en la ejecución aislada reportada. |

## Decisiones operativas y riesgos




- Grafana e InfluxDB se ejecutan localmente con Docker Compose y guardan datos en volúmenes persistentes; el dashboard se aprovisiona desde los archivos del repositorio.
- ZAP Baseline sigue bloqueado: `winget` descargó el instalador, pero ZAP solicitó elevación y no quedó instalado; la imagen Docker presentó lanzadores vacíos y el contenedor no inició. No hay escaneo ni hallazgos ZAP.
- `.env`, claves y tokens deben permanecer locales y excluidos de Git.

- Implementé una solución de automatización utilizando Playwright y TypeScript bajo el patrón Page Object Model. Cubrí las reglas de negocio RN-01 a RN-11 mediante pruebas API y UI. Integré generación de evidencias con Allure y validaciones no funcionales con k6. Durante la ejecución identifiqué ocho hallazgos funcionales relacionados con validaciones de monto, aprobaciones, movimientos y accesibilidad. Grafana con InfluxDB recibe las métricas del perfil k6 cuando se ejecuta `npm run k6:grafana`.


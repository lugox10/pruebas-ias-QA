# Plan de pruebas — Portal Banco Andino

## Objetivo

Validar con Playwright los flujos prioritarios de autenticación y, como prueba adicional, la creación de una transferencia inmediata.

## Alcance priorizado

1. Ingreso exitoso de un cliente con credenciales válidas.
2. Rechazo de credenciales inválidas con mensaje visible.
3. **Adicional:** creación de una transferencia menor o igual a $3.000.000 y confirmación de estado `COMPLETADA`.

## Herramientas y entorno

- Playwright Test con Chromium.
- Aplicación disponible en `BASE_URL` (por defecto, `http://localhost:8080`).
- Variables de acceso cargadas desde `.env` por `playwright.config.ts`. No registrar claves en reportes ni en la salida de consola.
- Datos semilla del servicio para `cliente3` y la cuenta de destino `4990000001`.

## Ejecución

Ejecutar los dos casos prioritarios:

```powershell
npx playwright test tests-lugo/ui/login.spec.ts
```

Ejecutar la transferencia adicional:

```powershell
npx playwright test tests-lugo/ui/transferencias.spec.ts
```

Ejecutar todos los casos:

```powershell
npx playwright test
```

## Criterios de aprobación

- Todos los casos ejecutados terminan en verde, sin errores ni omisiones inesperadas.
- El login válido muestra el formulario de nueva transferencia.
- El login inválido muestra el error y mantiene al usuario en la pantalla de ingreso.
- La prueba adicional muestra la transferencia como `COMPLETADA`.

## Evidencia disponible

- Playwright: 2 pruebas aprobadas en 11,3 s para la suite; la ejecución específica de login reportó 2 aprobadas en 7,6 s. Es la misma pareja de casos repetida.
- El resumen de la suite mostró 2 pruebas, por lo que no confirma la ejecución del caso de transferencia UI.
- k6: 440.649 solicitudes durante 5 minutos y 10 VUs; p95 17,72 ms aprobado, pero tasa de errores 100 % y 0/440.649 checks aprobados. Resultado de carga: **fallido**.
- La ejecución k6 no guardó el detalle JSON ni mostró códigos HTTP. Se requiere una nueva ejecución con `--out json=...` para diagnosticar los fallos.
- La validación del entorno indicó que la clave cargada no contenía `#`; verificar la variable efectiva antes de usar el resultado de login como evidencia concluyente.

## Consideraciones

- La aplicación mantiene los datos en memoria. La prueba de transferencia crea un registro y modifica saldos; reiniciar el contenedor restaura los datos semilla.
- No reiniciar el contenedor automáticamente durante la ejecución para evitar perder datos ajenos a la prueba.
- Las claves se mantienen en `.env`; no deben copiarse a la documentación ni compartirse en reportes.
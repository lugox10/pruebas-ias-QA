# Casos de prueba — Portal Banco Andino

## TC-UI-01 — Ingreso válido de cliente

- **Prioridad:** Alta
- **Tipo:** Positivo, UI
- **Datos:** `CLIENTE_USER` y `CLIENTE_PASSWORD` desde `.env`.
- **Precondición:** Aplicación disponible y cliente semilla activo.
- **Pasos:**
  1. Abrir la ruta `/`.
  2. Ingresar el usuario y la clave válidos.
  3. Seleccionar **Ingresar**.
- **Resultado esperado:** Se muestra el encabezado **Nueva transferencia**.
- **Automatización:** `tests-lugo/ui/login.spec.ts`

## TC-UI-02 — Rechazo de credenciales inválidas

- **Prioridad:** Alta
- **Tipo:** Negativo, UI
- **Datos:** Usuario y clave deliberadamente inválidos.
- **Precondición:** Aplicación disponible.
- **Pasos:**
  1. Abrir la ruta `/`.
  2. Ingresar credenciales inválidas.
  3. Seleccionar **Ingresar**.
- **Resultado esperado:** Se muestra el mensaje **Usuario o clave incorrectos.** y permanece visible la pantalla **Ingreso**.
- **Automatización:** `tests-lugo/ui/login.spec.ts`

## TC-UI-03 — Transferencia inmediata (adicional)

- **Prioridad:** Media
- **Tipo:** Positivo, UI
- **Datos:** Cliente válido, destino `4990000001`, monto `$3.000`, concepto `QA-LUGO`.
- **Precondición:** Aplicación disponible, datos semilla cargados y cliente autenticado.
- **Pasos:**
  1. Iniciar sesión como cliente.
  2. Crear una transferencia de `$3.000` a la cuenta de destino.
  3. Confirmar la operación.
- **Resultado esperado:** La transferencia aparece con estado `COMPLETADA`.
- **Automatización:** `tests-lugo/ui/transferencias.spec.ts`
- **Nota:** Este caso altera los datos en memoria; reiniciar el contenedor restaura el estado semilla.

## Resultados de ejecución

### Playwright

- **TC-UI-01 y TC-UI-02:** la ejecución de `login.spec.ts` reportó 2 aprobados en 7,6 s.
- La ejecución de `npx playwright test` reportó 2 aprobados en 11,3 s. No confirma el caso TC-UI-03, ya que el resumen indica dos pruebas en total.
- La variable de clave comprobada en el entorno no contenía `#`; confirmar el valor efectivo antes de tomar TC-UI-01 como evidencia concluyente.

### k6 — carga de transferencias

- 10 VUs durante 5 minutos; 440.649 solicitudes.
- p95: 17,72 ms (**umbral aprobado**).
- Solicitudes fallidas: 100 % (**umbral incumplido**).
- Check de respuesta `201` o `202`: 0/440.649 aprobado.
- **Resultado: FALLIDO.** La ejecución no guardó salida JSON ni códigos HTTP por respuesta; la causa queda pendiente de diagnóstico.

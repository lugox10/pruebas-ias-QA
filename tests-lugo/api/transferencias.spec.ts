import { expect, test } from '@playwright/test';
import {
    authHeaders,
    createTransfer,
    expectBusinessError,
    loginClient,
    loginSupervisor
} from './helpers';

const DESTINATION = '4990000001';

test.describe('RN-01 a RN-08 API de transferencias', () => {
    const invalidAmounts: Array<{ label: string; amount: number | string | null }> = [
        { label: 'menor al mínimo', amount: 999 },
        { label: 'mayor al máximo', amount: 5_000_001 },
        { label: 'decimal', amount: 1_000.5 },
        { label: 'no numérico', amount: 'no-numerico' },
        { label: 'nulo', amount: null }
    ];

    for (const { label, amount } of invalidAmounts) {
        test(`RN-01 rechaza monto ${label}`, async ({ request }) => {
            const client = await loginClient(request);
            await expectBusinessError(
                await createTransfer(request, client.token, {
                    cuentaOrigen: '4010000031',
                    cuentaDestino: DESTINATION,
                    monto: amount,
                    concepto: 'QA monto'
                }),
                400,
                'MONTO_INVALIDO'
            );
        });
    }

    test('RN-01 acepta el monto mínimo permitido', async ({ request }) => {
        const client = await loginClient(request, 1);

        const minimumResponse = await createTransfer(request, client.token, {
            cuentaOrigen: '4010000011',
            cuentaDestino: DESTINATION,
            monto: 1_000,
            concepto: 'Min'
        });
        const minimumPayload = await minimumResponse.json();
        expect(
            minimumResponse.status(),
            `Respuesta del monto mínimo: ${JSON.stringify(minimumPayload)}`
        ).toBe(201);
        expect(minimumPayload).toMatchObject({
            monto: 1_000,
            estado: 'COMPLETADA'
        });
    });

    test('RN-01 acepta el monto máximo y lo deja pendiente de aprobación', async ({ request }) => {
        const client = await loginClient(request, 1);
        const maximumResponse = await createTransfer(request, client.token, {
            cuentaOrigen: '4010000011',
            cuentaDestino: DESTINATION,
            monto: 5_000_000,
            concepto: 'Maximo permitido'
        });
        expect(maximumResponse.status()).toBe(202);
        expect(await maximumResponse.json()).toMatchObject({
            monto: 5_000_000,
            estado: 'PENDIENTE_APROBACION'
        });
    });

    test('RN-02 exige conceptos de 3 a 40 caracteres y acepta ambos límites', async ({ request }) => {
        const client = await loginClient(request, 3);

        for (const concept of ['', 'AB', 'X'.repeat(41)]) {
            await expectBusinessError(
                await createTransfer(request, client.token, {
                    cuentaOrigen: '4010000031',
                    cuentaDestino: DESTINATION,
                    monto: 2_000,
                    concepto: concept
                }),
                400,
                'CONCEPTO_INVALIDO'
            );
        }

        for (const concept of ['ABC', 'X'.repeat(40)]) {
            const response = await createTransfer(request, client.token, {
                cuentaOrigen: '4010000031',
                cuentaDestino: DESTINATION,
                monto: 2_000,
                concepto: concept
            });
            expect(response.status()).toBe(201);
            expect((await response.json()).estado).toBe('COMPLETADA');
        }
    });

    test('RN-03 valida titularidad de origen, existencia y diferencia de destino', async ({ request }) => {
        const client = await loginClient(request, 3);

        await expectBusinessError(
            await createTransfer(request, client.token, {
                cuentaOrigen: '4010000021',
                cuentaDestino: DESTINATION,
                monto: 2_000,
                concepto: 'QA titularidad'
            }),
            422,
            'CUENTA_ORIGEN_INVALIDA'
        );

        await expectBusinessError(
            await createTransfer(request, client.token, {
                cuentaOrigen: '4010000031',
                cuentaDestino: '4999999999',
                monto: 2_000,
                concepto: 'QA destino'
            }),
            422,
            'CUENTA_DESTINO_INEXISTENTE'
        );

        await expectBusinessError(
            await createTransfer(request, client.token, {
                cuentaOrigen: '4010000031',
                cuentaDestino: '4010000031',
                monto: 2_000,
                concepto: 'QA cuenta igual'
            }),
            422,
            'MISMA_CUENTA'
        );
    });

    test('RN-04 ejecuta hasta $3.000.000 y deja montos mayores pendientes', async ({ request }) => {
        const client = await loginClient(request, 2);

        const thresholdResponse = await createTransfer(request, client.token, {
            cuentaOrigen: '4010000021',
            cuentaDestino: DESTINATION,
            monto: 3_000_000,
            concepto: 'Umbral RN04'
        });
        expect(thresholdResponse.status()).toBe(201);
        expect((await thresholdResponse.json()).estado).toBe('COMPLETADA');

        const pendingResponse = await createTransfer(request, client.token, {
            cuentaOrigen: '4010000021',
            cuentaDestino: DESTINATION,
            monto: 3_000_001,
            concepto: 'Pendiente RN04'
        });
        expect(pendingResponse.status()).toBe(202);
        expect((await pendingResponse.json()).estado).toBe('PENDIENTE_APROBACION');
    });

    test('RN-05 rechaza que un cliente apruebe una transferencia pendiente', async ({ request }) => {
        const client = await loginClient(request, 5);
        const differentClient = await loginClient(request, 1);
        const supervisor = await loginSupervisor(request);

        const pendingResponse = await createTransfer(request, client.token, {
            cuentaOrigen: '4010000051',
            cuentaDestino: DESTINATION,
            monto: 3_000_001,
            concepto: 'Aprobacion QA'
        });
        expect(pendingResponse.status()).toBe(202);
        const pending = await pendingResponse.json();
        expect(pending.estado).toBe('PENDIENTE_APROBACION');

        const differentClientTransfers = await request.get('/api/transferencias', {
            headers: authHeaders(differentClient.token)
        });
        expect(differentClientTransfers.status()).toBe(200);
        const differentClientTransferData = await differentClientTransfers.json() as Array<{
            id: number;
        }>;
        expect(differentClientTransferData.some(
            (transfer) => transfer.id === pending.id
        )).toBe(false);

        const supervisorTransfers = await request.get(
            '/api/transferencias?estado=PENDIENTE_APROBACION',
            { headers: authHeaders(supervisor.token) }
        );
        expect(supervisorTransfers.status()).toBe(200);
        const supervisorTransferData = await supervisorTransfers.json() as Array<{
            id: number;
        }>;
        expect(supervisorTransferData.some(
            (transfer) => transfer.id === pending.id
        )).toBe(true);

        await expectBusinessError(
            await request.post(`/api/transferencias/${pending.id}/aprobar`, {
                headers: authHeaders(client.token)
            }),
            403,
            'OPERACION_NO_PERMITIDA'
        );

    });

    test('RN-05 el supervisor aprueba pendientes y una segunda aprobación se rechaza', async ({ request }) => {
        const client = await loginClient(request, 1);
        const supervisor = await loginSupervisor(request);
        const pendingResponse = await createTransfer(request, client.token, {
            cuentaOrigen: '4020000012',
            cuentaDestino: DESTINATION,
            monto: 3_000_001,
            concepto: 'Aprobacion QA'
        });
        expect(pendingResponse.status()).toBe(202);
        const pending = await pendingResponse.json();

        const clientTransfersResponse = await request.get('/api/transferencias', {
            headers: authHeaders(client.token)
        });
        expect(clientTransfersResponse.status()).toBe(200);
        expect(JSON.stringify(await clientTransfersResponse.json())).toContain(
            String(pending.id)
        );

        const supervisorTransfersResponse = await request.get(
            '/api/transferencias?estado=PENDIENTE_APROBACION',
            { headers: authHeaders(supervisor.token) }
        );
        expect(supervisorTransfersResponse.status()).toBe(200);
        expect(JSON.stringify(await supervisorTransfersResponse.json())).toContain(
            String(pending.id)
        );

        const approvedResponse = await request.post(
            `/api/transferencias/${pending.id}/aprobar`,
            { headers: authHeaders(supervisor.token) }
        );
        expect(approvedResponse.status()).toBe(200);
        expect(await approvedResponse.json()).toMatchObject({
            estado: 'COMPLETADA',
            aprobadaPor: expect.any(String)
        });

        await expectBusinessError(
            await request.post(`/api/transferencias/${pending.id}/aprobar`, {
                headers: authHeaders(supervisor.token)
            }),
            409,
            'ESTADO_INVALIDO'
        );
    });

    test('RN-05 el supervisor no puede crear transferencias', async ({ request }) => {
        const supervisor = await loginSupervisor(request);
        await expectBusinessError(
            await createTransfer(request, supervisor.token, {
                cuentaOrigen: '4010000051',
                cuentaDestino: DESTINATION,
                monto: 2_000,
                concepto: 'No permitido'
            }),
            403,
            'OPERACION_NO_PERMITIDA'
        );
    });

    test('RN-06 bloquea el débito que excede el límite diario de $10.000.000', async ({ request }) => {
        const client = await loginClient(request, 6);
        const supervisor = await loginSupervisor(request);
        const source = '4010000061';
        const accountResponse = await request.get(
            `/api/cuentas/${source}/movimientos`,
            { headers: authHeaders(client.token) }
        );
        expect(accountResponse.status()).toBe(200);
        const initialAccount = await accountResponse.json();
        test.skip(
            initialAccount.cuenta.saldo !== 20_000_000 ||
                initialAccount.cuenta.exentoUsadoMes !== 4_000_000,
            'RN-06 requiere el estado semilla inicial; reinicia el contenedor de prueba antes de ejecutar.'
        );

        for (let index = 0; index < 2; index += 1) {
            const pendingResponse = await createTransfer(request, client.token, {
                cuentaOrigen: source,
                cuentaDestino: DESTINATION,
                monto: 5_000_000,
                concepto: `Limite QA ${index + 1}`
            });
            expect(pendingResponse.status()).toBe(202);
            const pending = await pendingResponse.json();

            const approval = await request.post(
                `/api/transferencias/${pending.id}/aprobar`,
                { headers: authHeaders(supervisor.token) }
            );
            expect(approval.status()).toBe(200);
            expect((await approval.json()).estado).toBe('COMPLETADA');
        }

        await expectBusinessError(
            await createTransfer(request, client.token, {
                cuentaOrigen: source,
                cuentaDestino: DESTINATION,
                monto: 2_000,
                concepto: 'Excede limite'
            }),
            422,
            'LIMITE_DIARIO_EXCEDIDO'
        );
    });

    test('RN-07 calcula GMF al cruzar el tope exento y registra el movimiento', async ({ request }) => {
        const client = await loginClient(request, 4);
        const source = '4010000041';
        const amount = 500_000;
        const beforeResponse = await request.get(
            `/api/cuentas/${source}/movimientos`,
            { headers: authHeaders(client.token) }
        );
        expect(beforeResponse.status()).toBe(200);
        const before = await beforeResponse.json();
        const usedBefore = before.cuenta.exentoUsadoMes;
        const exemptCap = 18_330_900;
        const taxableAmount = Math.max(0, amount - Math.max(0, exemptCap - usedBefore));
        const expectedGmf = Math.round(taxableAmount * 0.004);

        const transferResponse = await createTransfer(request, client.token, {
            cuentaOrigen: source,
            cuentaDestino: DESTINATION,
            monto: amount,
            concepto: 'Cruce tope GMF'
        });
        expect(transferResponse.status()).toBe(201);
        expect.soft((await transferResponse.json()).gmf).toBe(expectedGmf);

        const afterResponse = await request.get(
            `/api/cuentas/${source}/movimientos`,
            { headers: authHeaders(client.token) }
        );
        expect(afterResponse.status()).toBe(200);
        const after = await afterResponse.json();
        expect(after.cuenta.exentoUsadoMes).toBe(
            Math.min(exemptCap, usedBefore + amount)
        );

        const gmfMovementsBefore = before.movimientos.filter(
            (movement: { tipo: string }) => movement.tipo === 'GMF'
        ).length;
        const gmfMovementsAfter = after.movimientos.filter(
            (movement: { tipo: string }) => movement.tipo === 'GMF'
        ).length;
        expect(gmfMovementsAfter - gmfMovementsBefore).toBe(expectedGmf > 0 ? 1 : 0);
    });

    test('RN-07 cobra GMF a cuentas no exentas', async ({ request }) => {
        const client = await loginClient(request, 5);
        const response = await createTransfer(request, client.token, {
            cuentaOrigen: '4020000052',
            cuentaDestino: DESTINATION,
            monto: 2_000,
            concepto: 'GMF no exenta'
        });

        expect(response.status()).toBe(201);
        expect((await response.json()).gmf).toBe(8);
    });

    test('RN-08 conserva saldo y movimientos si el saldo no cubre monto más GMF', async ({ request }) => {
        const client = await loginClient(request, 4);
        const source = '4020000042';
        const beforeResponse = await request.get(
            `/api/cuentas/${source}/movimientos`,
            { headers: authHeaders(client.token) }
        );
        expect(beforeResponse.status()).toBe(200);
        const before = await beforeResponse.json();

        await expectBusinessError(
            await createTransfer(request, client.token, {
                cuentaOrigen: source,
                cuentaDestino: DESTINATION,
                monto: 2_000_000,
                concepto: 'Saldo exacto'
            }),
            422,
            'SALDO_INSUFICIENTE'
        );

        const afterResponse = await request.get(
            `/api/cuentas/${source}/movimientos`,
            { headers: authHeaders(client.token) }
        );
        expect(afterResponse.status()).toBe(200);
        const after = await afterResponse.json();
        expect(after.cuenta.saldo).toBe(before.cuenta.saldo);
        expect(after.movimientos).toHaveLength(before.movimientos.length);
    });
});

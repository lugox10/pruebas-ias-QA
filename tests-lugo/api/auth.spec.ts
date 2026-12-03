import { expect, test } from '@playwright/test';
import {
    authHeaders,
    expectBusinessError,
    loginClient
} from './helpers';

test.describe('RN-09 Autenticación y sesión', () => {
    test('rechaza solicitudes protegidas sin token o con token inválido', async ({ request }) => {
        await expectBusinessError(
            await request.get('/api/transferencias'),
            401,
            'SESION_INVALIDA'
        );

        await expectBusinessError(
            await request.get('/api/transferencias', {
                headers: authHeaders('token-invalido')
            }),
            401,
            'SESION_INVALIDA'
        );
    });

    test('un nuevo login invalida la sesión anterior del mismo cliente', async ({ request }) => {
        const previousSession = await loginClient(request);
        const currentSession = await loginClient(request);

        await expectBusinessError(
            await request.get('/api/transferencias', {
                headers: authHeaders(previousSession.token)
            }),
            401,
            'SESION_INVALIDA'
        );

        const currentResponse = await request.get('/api/transferencias', {
            headers: authHeaders(currentSession.token)
        });
        expect(currentResponse.status()).toBe(200);
    });

    test('un cliente no consulta movimientos de la cuenta de otro cliente', async ({ request }) => {
        const client = await loginClient(request, 3);
        const response = await request.get(
            '/api/cuentas/4010000021/movimientos',
            { headers: authHeaders(client.token) }
        );
        expect(response.status()).toBe(404);
    });
});

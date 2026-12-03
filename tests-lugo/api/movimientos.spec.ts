import { expect, test } from '@playwright/test';
import { authHeaders, createTransfer, loginClient } from './helpers';

function colombianDate(daysAgo = 0): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Bogota',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    const year = Number(values.year);
    const month = Number(values.month);
    const day = Number(values.day);
    return new Date(Date.UTC(year, month - 1, day - daysAgo))
        .toISOString()
        .slice(0, 10);
}

function movementDate(date: string): string {
    const timestamp = Date.parse(date);
    expect(Number.isFinite(timestamp), `Fecha de movimiento inválida: ${date}`).toBe(true);
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Bogota',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date(timestamp));
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return `${values.year}-${values.month}-${values.day}`;
}

test.describe('RN-10 Consulta de movimientos', () => {
    test('filtra fechas inclusivas, limita a 90 días y ordena del más reciente', async ({ request }) => {
        const client = await loginClient(request, 2);
        const account = '4020000022';
        const today = colombianDate();
        const since90DaysAgo = colombianDate(90);

        const transfer = await createTransfer(request, client.token, {
            cuentaOrigen: account,
            cuentaDestino: '4990000001',
            monto: 2_000,
            concepto: 'Movimientos QA'
        });
        expect(transfer.status()).toBe(201);

        const todayResponse = await request.get(
            `/api/cuentas/${account}/movimientos?desde=${today}&hasta=${today}`,
            { headers: authHeaders(client.token) }
        );
        expect(todayResponse.status()).toBe(200);
        const todayData = await todayResponse.json();
        expect(todayData.movimientos.length).toBeGreaterThan(0);
        expect(todayData.movimientos.some(
            (movement: { fecha: string; valor: number }) =>
                movementDate(movement.fecha) === today && Number(movement.valor) === -2_000
        )).toBe(true);

        const historyResponse = await request.get(
            `/api/cuentas/${account}/movimientos?desde=${since90DaysAgo}&hasta=${today}`,
            { headers: authHeaders(client.token) }
        );
        expect(historyResponse.status()).toBe(200);
        const history = await historyResponse.json();
        const timestamps = history.movimientos.map(
            (movement: { fecha: string }) => Date.parse(movement.fecha)
        );
        expect(timestamps.every(Number.isFinite)).toBe(true);
        expect(timestamps).toEqual([...timestamps].sort((left: number, right: number) => right - left));
        for (const movement of history.movimientos as Array<{ fecha: string }>) {
            const date = movementDate(movement.fecha);
            expect(date >= since90DaysAgo && date <= today).toBe(true);
        }

        const invalidDateResponse = await request.get(
            `/api/cuentas/${account}/movimientos?desde=no-es-fecha&hasta=${today}`,
            { headers: authHeaders(client.token) }
        );
        expect(invalidDateResponse.status()).toBe(400);
    });
});

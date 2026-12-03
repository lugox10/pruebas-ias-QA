import { APIRequestContext, APIResponse, expect } from '@playwright/test';

export interface Session {
    token: string;
    rol: string;
    nombre: string;
    expiraEn: string;
    cuentas: unknown[];
}

export interface TransferInput {
    cuentaOrigen: string;
    cuentaDestino: string;
    monto: number | string | null;
    concepto: string;
}

export function requiredEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Falta la variable de entorno ${name}. Revisa el archivo .env.`);
    }
    return value;
}

export async function login(
    request: APIRequestContext,
    username: string,
    password: string
): Promise<Session> {
    const response = await request.post('/api/login', {
        data: { usuario: username, clave: password }
    });

    expect(response.status()).toBe(200);

    const payload: unknown = await response.json();
    if (
        typeof payload !== 'object' ||
        payload === null ||
        !('token' in payload) ||
        typeof payload.token !== 'string' ||
        !('rol' in payload) ||
        typeof payload.rol !== 'string' ||
        !('cuentas' in payload) ||
        !Array.isArray(payload.cuentas)
    ) {
        throw new Error('La respuesta de /api/login no contiene token y rol válidos.');
    }
    return payload as Session;
}

export function clientUsername(clientNumber = 3): string {
    return clientNumber === 3
        ? requiredEnv('CLIENTE_USER')
        : `cliente${clientNumber}`;
}

export async function loginClient(
    request: APIRequestContext,
    clientNumber = 3
): Promise<Session> {
    const session = await login(
        request,
        clientUsername(clientNumber),
        requiredEnv('CLIENTE_PASSWORD')
    );
    expect(session.rol).toBe('CLIENTE');
    expect(session.cuentas.length).toBeGreaterThan(0);
    return session;
}

export async function loginSupervisor(
    request: APIRequestContext
): Promise<Session> {
    const session = await login(
        request,
        requiredEnv('SUPERVISOR_USER'),
        requiredEnv('SUPERVISOR_PASSWORD')
    );
    expect(session.rol).toBe('SUPERVISOR');
    expect(session.cuentas).toHaveLength(0);
    return session;
}

export function authHeaders(token: string): { Authorization: string } {
    return { Authorization: `Bearer ${token}` };
}

export async function createTransfer(
    request: APIRequestContext,
    token: string,
    transfer: TransferInput
): Promise<APIResponse> {
    return request.post('/api/transferencias', {
        headers: authHeaders(token),
        data: transfer
    });
}

export async function expectBusinessError(
    response: APIResponse,
    status: number,
    code: string
): Promise<void> {
    expect(response.status()).toBe(status);
    const payload = await response.json();
    expect(payload).toMatchObject({
        codigo: code,
        mensaje: expect.any(String)
    });
}

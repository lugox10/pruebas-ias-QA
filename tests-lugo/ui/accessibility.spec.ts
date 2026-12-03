import { expect, test } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';

test.describe('RN-11 Accesibilidad de formularios y errores', () => {
    test('asocia etiquetas visibles a los campos de ingreso y transferencia', async ({ page }) => {
        const login = new LoginPage(page);
        await login.navegar();

        await expect(page.getByLabel('Usuario')).toBeVisible();
        await expect(page.getByLabel('Clave')).toBeVisible();

        await login.login(
            process.env.CLIENTE_USER!,
            process.env.CLIENTE_PASSWORD!
        );
        await login.validarIngresoExitoso();

        for (const label of [
            'Cuenta de origen',
            'Cuenta de destino',
            'Monto',
            'Concepto'
        ]) {
            await expect.soft(
                page.getByLabel(label),
                `El campo "${label}" debe tener una etiqueta visible asociada.`
            ).toBeVisible();
        }
    });

    test('presenta el error de autenticación en una alerta legible', async ({ page }) => {
        const login = new LoginPage(page);
        await login.navegar();
        await login.login('usuario-invalido', 'clave-invalida');

        await expect(page.getByRole('alert')).toHaveText(
            'Usuario o clave incorrectos.'
        );
    });
});

import { test } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';

test.describe('Login Portal Banco Andino', () => {

    test(
        'Debe permitir el ingreso de un cliente válido',
        async ({ page }) => {

            const login = new LoginPage(page);

            await login.navegar();

            await login.login(
                process.env.CLIENTE_USER!,
                process.env.CLIENTE_PASSWORD!
            );

            await login.validarIngresoExitoso();
        }
    );

    test(
        'Debe rechazar credenciales inválidas',
        async ({ page }) => {

            const login = new LoginPage(page);

            await login.navegar();
            await login.login('usuario-invalido', 'clave-invalida');
            await login.validarCredencialesInvalidas();
        }
    );

});
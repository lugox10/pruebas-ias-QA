import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage';
import { TransferenciasPage } from '../../pages/TransferenciasPage';

test.describe(
    'RN-04 Transferencias menores a tres millones',
    () => {

        test(
            'Debe crear una transferencia en estado COMPLETADA',
            async ({ page }) => {

                const login = new LoginPage(page);

                const transferencias =
                    new TransferenciasPage(page);

                await login.navegar();

                await login.login(
                    process.env.CLIENTE_USER!,
                    process.env.CLIENTE_PASSWORD!
                );

                await transferencias.crearTransferencia(
                    '4990000001',
                    '3000',
                    'QA-LUGO'
                );

                await expect(
                    page.getByText('completada')
                ).toBeVisible();

            }
        );
    });
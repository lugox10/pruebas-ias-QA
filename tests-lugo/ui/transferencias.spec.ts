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

                const successMessage = await page.getByRole('alert').innerText();
                const transferId = successMessage.match(
                    /Transferencia (\d+) realizada/
                )?.[1];
                if (!transferId) {
                    throw new Error(`No se confirmó la transferencia: ${successMessage}`);
                }

                const transferRow = page
                    .getByRole('row')
                    .filter({
                        has: page.getByRole('cell', {
                            name: transferId,
                            exact: true
                        })
                    });
                await expect(
                    transferRow.getByRole('cell', { name: /completada/i })
                ).toBeVisible();

            }
        );
    });
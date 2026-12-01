import { Page } from '@playwright/test';

export class TransferenciasPage {

    constructor(private page: Page) {}

    async crearTransferencia(
        destino: string,
        monto: string,
        concepto: string
    ) {

        await this.page
            .getByRole('textbox', {
                name: 'Cuenta de destino'
            })
            .fill(destino);

        await this.page
            .getByRole('spinbutton', {
                name: 'Monto'
            })
            .fill(monto);

        await this.page
            .getByRole('textbox', {
                name: 'Concepto'
            })
            .fill(concepto);

        await this.page
            .getByRole('button', {
                name: 'Transferir'
            })
            .click();
    }

}

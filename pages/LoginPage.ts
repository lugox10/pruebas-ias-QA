import { Page, expect } from '@playwright/test';

export class LoginPage {

    constructor(private page: Page) {}

    async navegar() {
        await this.page.goto('/');
    }

    async login(usuario: string, clave: string) {

        await this.page.getByRole('textbox', {
            name: 'Usuario'
        }).fill(usuario);

        await this.page.getByRole('textbox', {
            name: 'Clave'
        }).fill(clave);

        await this.page.getByRole('button', {
            name: 'Ingresar'
        }).click();
    }

    async validarIngresoExitoso() {

        await expect(
            this.page.getByRole('heading', {
                name: 'Nueva transferencia'
            })
        ).toBeVisible();
    }

    async validarCredencialesInvalidas() {

        await expect(
            this.page.getByRole('alert')
        ).toHaveText('Usuario o clave incorrectos.');

        await expect(
            this.page.getByRole('heading', {
                name: 'Ingreso'
            })
        ).toBeVisible();
    }
}
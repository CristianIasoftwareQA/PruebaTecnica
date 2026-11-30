import { Page, Locator } from '@playwright/test';

/** Pantalla de ingreso ("/"). */
export class LoginPage {
  readonly usuario: Locator;
  readonly clave: Locator;
  readonly ingresar: Locator;
  readonly mensaje: Locator;

  constructor(private readonly page: Page) {
    this.usuario = page.locator('#usuario');
    this.clave = page.locator('#clave');
    this.ingresar = page.getByRole('button', { name: 'Ingresar' });
    this.mensaje = page.locator('#mensaje');
  }

  async abrir() { await this.page.goto('/'); }

  async ingresarCon(usuario: string, clave: string) {
    await this.usuario.fill(usuario);
    await this.clave.fill(clave);
    await this.ingresar.click();
  }
}

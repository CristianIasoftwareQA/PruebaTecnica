import { Page, Locator } from '@playwright/test';

/** Bandeja de solicitudes ("/bandeja.html"). */
export class BandejaPage {
  readonly filtroEstado: Locator;
  readonly filtroDocumento: Locator;
  readonly buscar: Locator;
  readonly resumen: Locator;
  readonly filas: Locator;
  readonly mensaje: Locator;

  constructor(private readonly page: Page) {
    this.filtroEstado = page.locator('#f-estado');
    this.filtroDocumento = page.locator('#f-documento');
    this.buscar = page.getByRole('button', { name: 'Buscar' });
    this.resumen = page.locator('#resumen');
    this.filas = page.locator('#filas tr');
    this.mensaje = page.locator('#msg');
  }

  async abrir() { await this.page.goto('/bandeja.html'); }

  async filtrarPorDocumento(documento: string) {
    await this.filtroDocumento.fill(documento);
    await this.buscar.click();
  }

  fila(idSolicitud: string): Locator {
    return this.filas.filter({ hasText: idSolicitud });
  }

  async cambiarEstado(idSolicitud: string, estado: string, motivo = '') {
    await this.page.getByLabel(`Nuevo estado de ${idSolicitud}`).selectOption(estado);
    if (motivo) await this.page.getByLabel(`Motivo para ${idSolicitud}`).fill(motivo);
    await this.page.getByRole('button', { name: `Aplicar cambio de estado a ${idSolicitud}` }).click();
  }
}

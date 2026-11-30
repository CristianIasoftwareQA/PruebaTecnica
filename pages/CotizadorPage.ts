import { Page, Locator } from '@playwright/test';

/** Pantalla de cotización y radicación ("/cotizador.html"). Solo asesores. */
export class CotizadorPage {
  readonly documento: Locator;
  readonly nombres: Locator;
  readonly fechaNacimiento: Locator;
  readonly fumador: Locator;
  readonly valorAsegurado: Locator;
  readonly plazo: Locator;
  readonly cotizar: Locator;
  readonly radicar: Locator;
  readonly usuarioActual: Locator;
  readonly edad: Locator;
  readonly primaAnual: Locator;
  readonly primaMensual: Locator;
  readonly requisito: Locator;
  readonly mensajeCotizacion: Locator;
  readonly mensajeSolicitud: Locator;

  constructor(private readonly page: Page) {
    this.documento = page.locator('#documento');
    this.nombres = page.locator('#nombres');
    this.fechaNacimiento = page.locator('#fecha-nacimiento');
    this.fumador = page.locator('#fumador');
    this.valorAsegurado = page.locator('#valor-asegurado');
    this.plazo = page.locator('#plazo');
    this.cotizar = page.getByRole('button', { name: 'Cotizar', exact: true });
    this.radicar = page.getByRole('button', { name: 'Radicar solicitud' });
    this.usuarioActual = page.locator('#usuario-actual');
    this.edad = page.locator('#r-edad');
    this.primaAnual = page.locator('#r-anual');
    this.primaMensual = page.locator('#r-mensual');
    this.requisito = page.locator('#r-requisito');
    this.mensajeCotizacion = page.locator('#msg-cotizacion');
    this.mensajeSolicitud = page.locator('#msg-solicitud');
  }

  async abrir() { await this.page.goto('/cotizador.html'); }

  async llenarAsegurado(d: { documento: string; nombres: string; fechaNacimiento: string; fumador?: boolean }) {
    await this.documento.fill(d.documento);
    await this.nombres.fill(d.nombres);
    await this.fechaNacimiento.fill(d.fechaNacimiento);
    if (d.fumador) await this.fumador.check();
  }

  async llenarCobertura(valor: number, plazoAnios: number) {
    await this.valorAsegurado.fill(String(valor));
    await this.plazo.selectOption(String(plazoAnios));
  }

  async pedirCotizacion() { await this.cotizar.click(); }

  /** Llena la fila `n` (desde 1) de la tabla de beneficiarios. */
  async llenarBeneficiario(n: number, d: { documento: string; nombres: string; porcentaje: number }) {
    await this.page.getByLabel(`Documento del beneficiario ${n}`).fill(d.documento);
    await this.page.getByLabel(`Nombres del beneficiario ${n}`).fill(d.nombres);
    await this.page.getByLabel(`Porcentaje del beneficiario ${n}`).fill(String(d.porcentaje));
  }

  async radicarSolicitud() { await this.radicar.click(); }
}

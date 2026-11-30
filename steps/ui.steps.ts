import { expect } from '@playwright/test';
import { Given, When, Then } from './fixtures';
import { CLAVE, Usuario } from '../models/usuarios';
import { documentoUnico, solicitudValida } from '../models/fabrica';
import { nacidoConEdadActuarial } from '../models/fechas';

// ---------- Dado ----------
Given('que {word} abre la pantalla de ingreso', async ({ loginPage }, _usuario: string) => {
  await loginPage.abrir();
});

Given('que {word} tiene sesión iniciada en el cotizador', async ({ conSesion, cotizadorPage }, usuario: Usuario) => {
  await conSesion(usuario);
  await cotizadorPage.abrir();
});

Given('que {word} tiene sesión iniciada en la bandeja', async ({ conSesion, bandejaPage }, usuario: Usuario) => {
  await conSesion(usuario);
  await bandejaPage.abrir();
});

Given('una solicitud radicada por asesor.ana para un asegurado nuevo', async ({ api, mundo }) => {
  const token = await api.iniciarSesion('asesor.ana');
  const solicitud = solicitudValida();
  const r = await api.radicar(token, solicitud);
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  mundo.solicitudId = r.body.id;
  mundo.documento = solicitud.asegurado.documento;
});

// ---------- Cuando ----------
When('ingresa con {word} y su clave', async ({ loginPage }, usuario: string) => {
  await loginPage.ingresarCon(usuario, CLAVE);
});

When('completa los datos de un asegurado nuevo de {int} años de edad actuarial', async ({ cotizadorPage, mundo }, edad: number) => {
  mundo.documento = documentoUnico();
  await cotizadorPage.llenarAsegurado({
    documento: mundo.documento,
    nombres: 'Asegurado Sintetico',
    fechaNacimiento: nacidoConEdadActuarial(edad),
  });
});

When('elige un valor asegurado de {int} a {int} años', async ({ cotizadorPage }, valor: number, plazo: number) => {
  await cotizadorPage.llenarCobertura(valor, plazo);
});

When('cotiza', async ({ cotizadorPage }) => {
  await cotizadorPage.pedirCotizacion();
});

When('registra un beneficiario con {int} por ciento', async ({ cotizadorPage }, porcentaje: number) => {
  await cotizadorPage.llenarBeneficiario(1, { documento: '52123456', nombres: 'Beneficiario Sintetico', porcentaje });
});

When('radica la solicitud', async ({ cotizadorPage }) => {
  await cotizadorPage.radicarSolicitud();
});

When('cambia el valor asegurado a {int}', async ({ cotizadorPage }, valor: number) => {
  await cotizadorPage.valorAsegurado.fill(String(valor));
});

When('busca el documento de esa solicitud', async ({ bandejaPage, mundo }) => {
  await bandejaPage.filtrarPorDocumento(mundo.documento!);
});

When('cambia esa solicitud a {word}', async ({ bandejaPage, mundo }, estado: string) => {
  await bandejaPage.cambiarEstado(mundo.solicitudId!, estado);
});

// ---------- Entonces ----------
Then('ve la pantalla de cotización con el usuario {string}', async ({ page, cotizadorPage }, texto: string) => {
  await expect(page).toHaveURL(/\/cotizador\.html$/);
  await expect(cotizadorPage.usuarioActual).toHaveText(texto);
});

Then('la cotización muestra edad {int}, prima anual {string}, prima mensual {string} y requisito {string}',
  async ({ cotizadorPage }, edad: number, anual: string, mensual: string, requisito: string) => {
    await expect(cotizadorPage.edad).toHaveText(`${edad} años`);
    await expect(cotizadorPage.primaAnual).toContainText(anual);
    await expect(cotizadorPage.primaMensual).toContainText(mensual);
    await expect(cotizadorPage.requisito).toHaveText(requisito);
  });

Then('ve el mensaje de solicitud radicada', async ({ cotizadorPage }) => {
  await expect(cotizadorPage.mensajeSolicitud).toHaveText(/^Solicitud SOL-\d+ radicada\.$/);
});

Then('la solicitud de ese asegurado existe en estado {word}', async ({ api, mundo }, estado: string) => {
  // Se verifica por API (otra vía distinta a la pantalla) usando el documento único de esta prueba.
  const token = await api.iniciarSesion('asesor.ana');
  const r = await api.listar(token, { documento: mundo.documento! });
  expect(r.body.total).toBe(1);
  expect(r.body.elementos[0].estado).toBe(estado);
});

Then('el botón Radicar solicitud está {word}', async ({ cotizadorPage }, estado: string) => {
  if (estado === 'habilitado') await expect(cotizadorPage.radicar).toBeEnabled();
  else await expect(cotizadorPage.radicar).toBeDisabled();
});

Then('la bandeja muestra esa solicitud en estado {string}', async ({ bandejaPage, mundo }, texto: string) => {
  await expect(bandejaPage.fila(mundo.solicitudId!)).toContainText(texto);
});

Then('ve el aviso {string}', async ({ bandejaPage, mundo }, plantilla: string) => {
  await expect(bandejaPage.mensaje).toHaveText(plantilla.replace('{id}', mundo.solicitudId!));
});

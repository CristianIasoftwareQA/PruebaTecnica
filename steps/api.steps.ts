import { expect } from '@playwright/test';
import { Given, When, Then } from './fixtures';
import { nacidoHace, nacidoConEdadActuarial } from '../models/fechas';
import { Usuario } from '../models/usuarios';
import { beneficiariosDesde, solicitudValida } from '../models/fabrica';
import { verificarResultado } from '../api/esperado';

// ---------- Dado ----------
Given('un asegurado que cumplió {int} años hace {int} meses', async ({ mundo }, anios: number, meses: number) => {
  mundo.fechaNacimiento = nacidoHace(anios, meses);
});

Given('un asegurado de {int} años de edad actuarial, fumador {string}', async ({ mundo }, edad: number, fuma: string) => {
  mundo.fechaNacimiento = nacidoConEdadActuarial(edad);
  mundo.fumador = fuma === 'sí';
});

Given('una solicitud de {word} en estado {word}', async ({ api, mundo }, asesor: Usuario, estado: string) => {
  const token = await api.iniciarSesion(asesor);
  const creada = await api.radicar(token, solicitudValida());
  expect(creada.status, JSON.stringify(creada.body)).toBe(201);
  mundo.solicitudId = creada.body.id;
  if (estado === 'EN_ESTUDIO') {
    const suscriptor = await api.iniciarSesion('suscriptor.carla');
    const r = await api.cambiarEstado(suscriptor, mundo.solicitudId!, 'EN_ESTUDIO');
    expect(r.status, JSON.stringify(r.body)).toBe(200);
  }
});

// ---------- Cuando ----------
When('{word} cotiza {int} a {int} años', async ({ api, mundo }, usuario: Usuario, valor: number, plazo: number) => {
  const token = await api.iniciarSesion(usuario);
  mundo.respuesta = await api.cotizar(token, {
    fechaNacimiento: mundo.fechaNacimiento!,
    fumador: mundo.fumador,
    valorAsegurado: valor,
    plazoAnios: plazo,
  });
});

When('{word} radica una solicitud con beneficiarios de {string} por ciento', async ({ api, mundo }, usuario: Usuario, porcentajes: string) => {
  const token = await api.iniciarSesion(usuario);
  mundo.respuesta = await api.radicar(token, solicitudValida({ beneficiarios: beneficiariosDesde(porcentajes) }));
});

When('{word} intenta radicar una solicitud válida', async ({ api, mundo }, usuario: Usuario) => {
  const token = await api.iniciarSesion(usuario);
  mundo.respuesta = await api.radicar(token, solicitudValida());
});

When('{word} cambia esa solicitud a {word}', async ({ api, mundo }, usuario: Usuario, nuevo: string) => {
  const token = await api.iniciarSesion(usuario);
  // El motivo (10 o más caracteres) solo se usa cuando el estado destino lo exige.
  const motivo = ['ANULADA', 'RECHAZADA'].includes(nuevo) ? 'Motivo de prueba automatizada' : undefined;
  mundo.respuesta = await api.cambiarEstado(token, mundo.solicitudId!, nuevo, motivo);
});

// ---------- Entonces ----------
Then('el resultado esperado es {string}', async ({ mundo }, esperado: string) => {
  verificarResultado(mundo.respuesta!, esperado);
});

Then('el requisito médico es {word}', async ({ mundo }, requisito: string) => {
  expect(mundo.respuesta!.status, JSON.stringify(mundo.respuesta!.body)).toBe(200);
  expect(mundo.respuesta!.body.requisitoMedico).toBe(requisito);
});

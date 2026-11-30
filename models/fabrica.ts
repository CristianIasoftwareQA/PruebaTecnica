import { randomInt } from 'node:crypto';
import { Beneficiario, SolicitudNueva } from './solicitud';
import { nacidoConEdadActuarial } from './fechas';

/**
 * Documento sintético único de 10 dígitos (empieza por 9 + 9 dígitos al azar).
 * El ambiente es compartido y nunca se limpia; con un documento nuevo en cada prueba,
 * el cúmulo y los filtros no dependen de lo que dejaron ejecuciones anteriores.
 */
export function documentoUnico(): string {
  return '9' + String(randomInt(0, 1_000_000_000)).padStart(9, '0');
}

export function beneficiario(porcentaje: number, documento = '52123456'): Beneficiario {
  return { documento, nombres: 'Beneficiario Sintetico', parentesco: 'CONYUGE', porcentaje };
}

/** "50,40" -> dos beneficiarios con 50 % y 40 % (documentos distintos entre sí). */
export function beneficiariosDesde(porcentajes: string): Beneficiario[] {
  return porcentajes
    .split(',')
    .map((p, i) => beneficiario(Number(p.trim()), String(52123456 + i)));
}

/** Solicitud válida por defecto: asegurado de 35 años, 100 M, 10 años, un beneficiario al 100 %. */
export function solicitudValida(cambios: Partial<SolicitudNueva> = {}): SolicitudNueva {
  return {
    asegurado: {
      documento: documentoUnico(),
      nombres: 'Asegurado Sintetico',
      fechaNacimiento: nacidoConEdadActuarial(35),
      fumador: false,
    },
    valorAsegurado: 100_000_000,
    plazoAnios: 10,
    beneficiarios: [beneficiario(100)],
    ...cambios,
  };
}

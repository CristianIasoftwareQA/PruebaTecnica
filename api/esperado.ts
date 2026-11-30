import { expect } from '@playwright/test';
import { Respuesta } from './SbpApi';

/**
 * Interpreta el resultado esperado escrito en el .feature:
 *   "edad 18"                -> 200 y edadActuarial = 18
 *   "422 EDAD_FUERA_DE_RANGO" -> status 422 y codigo de error
 *   "200 estado=ANULADA"     -> status 200 y estado de la solicitud
 *   "201"                    -> solo el status
 */
export function verificarResultado(r: Respuesta, esperado: string) {
  let m: RegExpMatchArray | null;
  if ((m = esperado.match(/^edad (\d+)$/))) {
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body.edadActuarial).toBe(Number(m[1]));
  } else if ((m = esperado.match(/^(\d{3}) estado=(\w+)$/))) {
    expect(r.status, JSON.stringify(r.body)).toBe(Number(m[1]));
    expect(r.body.estado).toBe(m[2]);
  } else if ((m = esperado.match(/^(\d{3}) (\w+)$/))) {
    expect(r.status, JSON.stringify(r.body)).toBe(Number(m[1]));
    expect(r.body.codigo).toBe(m[2]);
  } else if ((m = esperado.match(/^(\d{3})$/))) {
    expect(r.status, JSON.stringify(r.body)).toBe(Number(m[1]));
  } else {
    throw new Error(`Formato de resultado esperado no reconocido: "${esperado}"`);
  }
}

// Utilidades comunes de las verificaciones complementarias (seguridad, concurrencia, persistencia).
// Son scripts de Node sin dependencias: usan fetch y la misma configuración que la suite.
const BASE = process.env.BASE_URL ?? 'http://localhost:8080';
const CLAVE = process.env.QA_CLAVE ?? 'Vida2026*';

// Toda petición tiene un tiempo máximo (20 s) para que una respuesta que nunca llega no deje colgada la ejecución.
// Si vence o la conexión se corta, devuelve status 0.
async function llamar(metodo, ruta, { token, cuerpo, crudo, cabeceras = {} } = {}) {
  let r;
  try {
    r = await fetch(BASE + ruta, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...cabeceras },
      body: crudo !== undefined ? crudo : cuerpo ? JSON.stringify(cuerpo) : undefined,
      signal: AbortSignal.timeout(20000),
    });
  } catch (e) {
    return { status: 0, body: 'sin respuesta: ' + (e.cause?.code ?? e.name), headers: {} };
  }
  const texto = await r.text();
  let body; try { body = JSON.parse(texto); } catch { body = texto; }
  return { status: r.status, body, headers: Object.fromEntries(r.headers.entries()) };
}

async function sesion(usuario) {
  const r = await llamar('POST', '/api/sesion', { cuerpo: { usuario, clave: CLAVE } });
  if (r.status !== 200) throw new Error('No se pudo iniciar sesión como ' + usuario);
  return r.body.token;
}

/** Documento sintético único de 10 dígitos (mismo criterio que models/fabrica.ts). */
const documentoUnico = () => '9' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0');

function solicitud(cambios = {}, asegurado = {}) {
  return {
    asegurado: { documento: documentoUnico(), nombres: 'Asegurado Sintetico', fechaNacimiento: '1991-11-30', fumador: false, ...asegurado },
    valorAsegurado: 100_000_000, plazoAnios: 10,
    beneficiarios: [{ documento: '52123456', nombres: 'Beneficiario Sintetico', parentesco: 'CONYUGE', porcentaje: 100 }],
    ...cambios,
  };
}

// ---- Resultados: cada verificación indica el resultado esperado según la especificación ----
const filas = [];
function verificar(id, descripcion, cumple, detalle = '', defecto = '') {
  filas.push({ id, descripcion, cumple, detalle, defecto });
  console.log(`${cumple ? 'PASA ' : 'FALLA'} ${id.padEnd(6)} ${descripcion}${detalle ? '  [' + detalle + ']' : ''}${!cumple && defecto ? '  -> ' + defecto : ''}`);
}
function terminar(titulo) {
  const fallan = filas.filter(f => !f.cumple);
  console.log(`\n${titulo}: ${filas.length - fallan.length} pasan, ${fallan.length} fallan.`);
  process.exitCode = fallan.length ? 1 : 0;
}

module.exports = { BASE, CLAVE, llamar, sesion, documentoUnico, solicitud, verificar, terminar };


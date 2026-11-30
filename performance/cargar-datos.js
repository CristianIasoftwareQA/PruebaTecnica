// Carga solicitudes sintéticas por la API hasta llegar al volumen de operación (por defecto 4.000).
// Uso: node performance/cargar-datos.js [objetivo]
// Cada solicitud usa un asegurado nuevo, por lo que no choca con la regla de cúmulo.
const BASE = process.env.BASE_URL ?? 'http://localhost:8080';
const CLAVE = process.env.QA_CLAVE ?? 'Vida2026*';
const OBJETIVO = Number(process.argv[2] ?? 4000);
const CONCURRENCIA = 10;

async function json(ruta, opciones) {
  const r = await fetch(BASE + ruta, opciones);
  return { status: r.status, body: await r.json() };
}
async function sesion(usuario) {
  const r = await json('/api/sesion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario, clave: CLAVE }) });
  return r.body.token;
}

(async () => {
  const tokens = [await sesion('asesor.ana'), await sesion('asesor.bruno')];
  const suscriptor = await sesion('suscriptor.carla');
  const total = async () => (await json('/api/solicitudes?tamano=1', { headers: { Authorization: 'Bearer ' + suscriptor } })).body.total;
  const actual = await total();
  const faltan = Math.max(0, OBJETIVO - actual);
  console.log(`Solicitudes actuales: ${actual}. Se crearán: ${faltan}.`);
  let hechas = 0, errores = 0, sig = 0;
  const base = Date.now() % 1e8;
  async function trabajador() {
    while (sig < faltan) {
      const n = sig++;
      const doc = '8' + String((base + n) % 1e9).padStart(9, '0');
      const cuerpo = {
        asegurado: { documento: doc, nombres: 'Asegurado Carga ' + n, fechaNacimiento: '1990-06-15', fumador: n % 5 === 0 },
        valorAsegurado: (20 + (n % 80)) * 1_000_000, plazoAnios: [5, 10, 15, 20][n % 4],
        beneficiarios: [{ documento: '52123456', nombres: 'Beneficiario Carga', parentesco: 'CONYUGE', porcentaje: 100 }],
      };
      const r = await json('/api/solicitudes', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tokens[n % 2] }, body: JSON.stringify(cuerpo) });
      if (r.status === 201) hechas++; else { errores++; if (errores < 5) console.log('Error', r.status, JSON.stringify(r.body)); }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCIA }, trabajador));
  console.log(`Creadas: ${hechas}. Errores: ${errores}. Total ahora: ${await total()}.`);
})();

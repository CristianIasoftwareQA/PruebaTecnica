// Persistencia: los datos se conservan mientras exista el contenedor, también si se detiene y se inicia (ESPEC 1).
// Reinicia el contenedor "sbp" (docker stop + docker start; NO lo borra). Uso: node complementarias/persistencia.js
const { execSync } = require('node:child_process');
const { llamar, sesion, solicitud, verificar, terminar, BASE } = require('./lib');

const esperar = async (ms) => new Promise(r => setTimeout(r, ms));
async function esperarServicio(limiteSeg = 60) {
  const t0 = Date.now();
  while ((Date.now() - t0) / 1000 < limiteSeg) {
    const r = await llamar('GET', '/api/health');
    if (r.status === 200) return (Date.now() - t0) / 1000;
    await esperar(1000);
  }
  return null;
}
/** Huella de todo el contenido de la bandeja: id, estado, valor y cantidad de movimientos del historial. */
async function huella(token) {
  const filas = [];
  for (let pagina = 1; ; pagina++) {
    const r = await llamar('GET', `/api/solicitudes?tamano=50&pagina=${pagina}`, { token });
    if (!r.body.elementos || r.body.elementos.length === 0) break;
    filas.push(...r.body.elementos.map(e => `${e.id}|${e.estado}|${e.valorAsegurado}|${e.historial.length}|${e.examenesRecibidos}`));
  }
  return filas.sort();
}

(async () => {
  const ana = await sesion('asesor.ana');
  const carla = await sesion('suscriptor.carla');

  // Datos propios de esta prueba: una solicitud que pasa por varios estados.
  const s = await llamar('POST', '/api/solicitudes', { token: ana, cuerpo: solicitud({}, { fechaNacimiento: '1975-01-01' }) });
  const id = s.body.id, doc = s.body.asegurado.documento;
  await llamar('PATCH', `/api/solicitudes/${id}/estado`, { token: carla, cuerpo: { estado: 'EN_ESTUDIO' } });
  await llamar('PATCH', `/api/solicitudes/${id}/estado`, { token: carla, cuerpo: { estado: 'PENDIENTE_EXAMENES' } });
  const antes = await huella(carla);
  const detalleAntes = (await llamar('GET', `/api/solicitudes?documento=${doc}`, { token: carla })).body.elementos[0];

  console.log(`Reiniciando el contenedor sbp (${antes.length} solicitudes en el ambiente)...`);
  execSync('docker stop sbp', { stdio: 'pipe' });
  const caido = await llamar('GET', '/api/health');
  execSync('docker start sbp', { stdio: 'pipe' });
  const segundos = await esperarServicio();
  verificar('PER-01', 'El servicio vuelve a responder tras detenerlo y reiniciarlo', caido.status === 0 && segundos !== null, `caído: ${caido.status === 0 ? 'sí' : 'no'}, vuelve en ${segundos} s`);
  if (segundos === null) return terminar('Persistencia');

  const carla2 = await sesion('suscriptor.carla');
  const despues = await huella(carla2);
  verificar('PER-02', 'Las solicitudes se conservan idénticas (cantidad, estados, valores e historial)', JSON.stringify(antes) === JSON.stringify(despues), `antes ${antes.length}, después ${despues.length}`);

  const detalleDespues = (await llamar('GET', `/api/solicitudes?documento=${doc}`, { token: carla2 })).body.elementos[0];
  verificar('PER-03', 'La solicitud de prueba conserva estado, historial y beneficiarios', detalleDespues && detalleDespues.estado === 'PENDIENTE_EXAMENES' && JSON.stringify(detalleDespues) === JSON.stringify(detalleAntes), `estado ${detalleDespues && detalleDespues.estado}`);

  const sigue = await llamar('PATCH', `/api/solicitudes/${id}/estado`, { token: carla2, cuerpo: { estado: 'EN_ESTUDIO' } });
  verificar('PER-04', 'Tras reiniciar se puede seguir operando sobre los datos (PENDIENTE_EXAMENES → EN_ESTUDIO con exámenes recibidos)', sigue.status === 200 && sigue.body.examenesRecibidos === true);

  const nueva = await llamar('POST', '/api/solicitudes', { token: await sesion('asesor.ana'), cuerpo: solicitud() });
  const numero = Number(String(nueva.body.id).replace('SOL-', ''));
  const maxAntes = Math.max(...antes.map(f => Number(f.split('|')[0].replace('SOL-', ''))));
  verificar('PER-05', 'La numeración de solicitudes continúa sin repetir ids', nueva.status === 201 && numero > maxAntes, `último antes ${maxAntes}, nuevo ${numero}`);

  const viejo = await llamar('GET', '/api/solicitudes?tamano=1', { token: carla });
  verificar('PER-06', 'Información: los tokens emitidos antes del reinicio ' + (viejo.status === 200 ? 'siguen siendo válidos' : 'dejan de ser válidos'), true, 'la especificación no lo define; se registra el comportamiento (' + viejo.status + ')');

  terminar('Persistencia');
})().catch(e => { console.error(e); process.exit(2); });

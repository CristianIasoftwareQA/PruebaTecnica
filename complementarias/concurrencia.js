// Concurrencia de escritura: varias operaciones al mismo tiempo sobre los mismos datos.
// Cada escenario usa asegurados nuevos. Uso: node complementarias/concurrencia.js
const { llamar, sesion, documentoUnico, solicitud, verificar, terminar } = require('./lib');

(async () => {
  const ana = await sesion('asesor.ana');
  const bruno = await sesion('asesor.bruno');
  const carla = await sesion('suscriptor.carla');
  const radicar = (token, doc, valor) => llamar('POST', '/api/solicitudes', { token, cuerpo: solicitud({ valorAsegurado: valor }, { documento: doc }) });

  // CON-01: dos asesores radican a la vez, sobre el mismo asegurado, 1.200 M cada uno (juntos 2.400 M > 2.000 M).
  // Debe entrar una sola; si entran las dos, el cúmulo queda violado.
  const RONDAS = 10; let violaciones = 0;
  for (let i = 0; i < RONDAS; i++) {
    const doc = documentoUnico();
    const [a, b] = await Promise.all([radicar(ana, doc, 1_200_000_000), radicar(bruno, doc, 1_200_000_000)]);
    if (a.status === 201 && b.status === 201) violaciones++;
  }
  verificar('CON-01', `Dos asesores a la vez sobre el mismo asegurado no superan el cúmulo (${RONDAS} rondas)`, violaciones === 0, `rondas con cúmulo violado: ${violaciones}`);

  // CON-02: 10 radicaciones simultáneas de 300 M al mismo asegurado (3.000 M en total). Máximo 6 pueden entrar (1.800 M).
  const doc2 = documentoUnico();
  const rs = await Promise.all(Array.from({ length: 10 }, (_, i) => radicar(i % 2 ? ana : bruno, doc2, 300_000_000)));
  const aceptadas = rs.filter(r => r.status === 201).length;
  const lista = await llamar('GET', `/api/solicitudes?documento=${doc2}`, { token: carla });
  const suma = lista.body.elementos.reduce((s, e) => s + e.valorAsegurado, 0);
  verificar('CON-02', '10 radicaciones simultáneas al mismo asegurado dejan un cúmulo de 2.000 M como máximo', suma <= 2_000_000_000, `aceptadas ${aceptadas}, suma ${suma.toLocaleString('es-CO')}`);

  // CON-03: 30 radicaciones simultáneas de asegurados distintos: ids únicos y ninguna se pierde.
  const antes = (await llamar('GET', '/api/solicitudes?tamano=1', { token: carla })).body.total;
  const lote = await Promise.all(Array.from({ length: 30 }, (_, i) => radicar(i % 2 ? ana : bruno, documentoUnico(), 100_000_000)));
  const ids = lote.filter(r => r.status === 201).map(r => r.body.id);
  const despues = (await llamar('GET', '/api/solicitudes?tamano=1', { token: carla })).body.total;
  verificar('CON-03', '30 radicaciones simultáneas: todas aceptadas, ids únicos y total consistente',
    ids.length === 30 && new Set(ids).size === 30 && despues - antes === 30, `aceptadas ${ids.length}, únicos ${new Set(ids).size}, total +${despues - antes}`);

  // CON-04: aprobar y rechazar a la vez la misma solicitud EN_ESTUDIO. Solo una puede ganar; la otra recibe 409.
  let ambasGanan = 0, sinGanador = 0; const RONDAS2 = 8;
  for (let i = 0; i < RONDAS2; i++) {
    const s = await radicar(ana, documentoUnico(), 100_000_000);
    await llamar('PATCH', `/api/solicitudes/${s.body.id}/estado`, { token: carla, cuerpo: { estado: 'EN_ESTUDIO' } });
    const [ap, re] = await Promise.all([
      llamar('PATCH', `/api/solicitudes/${s.body.id}/estado`, { token: carla, cuerpo: { estado: 'APROBADA' } }),
      llamar('PATCH', `/api/solicitudes/${s.body.id}/estado`, { token: carla, cuerpo: { estado: 'RECHAZADA', motivo: 'Motivo de prueba suficiente' } }),
    ]);
    if (ap.status === 200 && re.status === 200) ambasGanan++;
    if (ap.status !== 200 && re.status !== 200) sinGanador++;
  }
  verificar('CON-04', `Aprobar y rechazar a la vez: solo una gana, la otra recibe 409 (${RONDAS2} rondas)`, ambasGanan === 0 && sinGanador === 0, `ambas ganan: ${ambasGanan}, ninguna: ${sinGanador}`);

  terminar('Concurrencia');
})().catch(e => { console.error(e); process.exit(2); });


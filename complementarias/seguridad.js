// Seguridad de nivel básico sobre la API (no es una prueba de penetración).
// Cubre autenticación, autorización entre usuarios, entradas hostiles, exposición de información y cabeceras.
// Uso: node complementarias/seguridad.js   (sale con código 1 si alguna verificación falla)
const { llamar, sesion, solicitud, verificar, terminar } = require('./lib');

(async () => {
  const ana = await sesion('asesor.ana');
  const bruno = await sesion('asesor.bruno');
  const carla = await sesion('suscriptor.carla');
  const codigo = r => r.body && r.body.codigo;

  console.log('--- Autenticación');
  const sinToken = await llamar('GET', '/api/solicitudes');
  verificar('SEG-01', 'Sin token responde 401 NO_AUTENTICADO', sinToken.status === 401 && codigo(sinToken) === 'NO_AUTENTICADO');

  const malos = { vacío: '  ', alterado: ana.slice(0, -1) + (ana.endsWith('a') ? 'b' : 'a'), 'de 10.000 caracteres': 'A'.repeat(10000) };
  const resultadosMalos = await Promise.all(Object.values(malos).map(t => llamar('GET', '/api/solicitudes', { token: t })));
  verificar('SEG-02', 'Token vacío, alterado o enorme se rechaza con 401', resultadosMalos.every(r => r.status === 401), resultadosMalos.map(r => r.status).join(','));

  const sinBearer = await llamar('GET', '/api/solicitudes', { cabeceras: { Authorization: ana } });
  verificar('SEG-03', 'Authorization sin el esquema Bearer se rechaza con 401', sinBearer.status === 401);

  const m1 = await llamar('POST', '/api/sesion', { cuerpo: { usuario: 'asesor.ana', clave: 'incorrecta' } });
  const m2 = await llamar('POST', '/api/sesion', { cuerpo: { usuario: 'no.existe', clave: 'incorrecta' } });
  verificar('SEG-04', 'El login no revela si el usuario existe (mismo mensaje)', m1.status === 401 && JSON.stringify(m1.body) === JSON.stringify(m2.body));

  let limitado = false; const estados = {};
  for (let i = 0; i < 30; i++) {
    const r = await llamar('POST', '/api/sesion', { cuerpo: { usuario: 'asesor.ana', clave: 'mala' + i } });
    estados[r.status] = (estados[r.status] || 0) + 1; if (r.status === 429 || r.status === 423) limitado = true;
  }
  const despues = await llamar('POST', '/api/sesion', { cuerpo: { usuario: 'asesor.ana', clave: process.env.QA_CLAVE ?? 'Vida2026*' } });
  verificar('SEG-05', 'Tras 30 intentos fallidos seguidos hay bloqueo o límite de intentos', limitado || despues.status !== 200,
    `respuestas: ${JSON.stringify(estados)}; login correcto después: ${despues.status}`, 'DEF-13');

  const t1 = (await llamar('POST', '/api/sesion', { cuerpo: { usuario: 'asesor.ana', clave: process.env.QA_CLAVE ?? 'Vida2026*' } })).body.token;
  const t2 = (await llamar('POST', '/api/sesion', { cuerpo: { usuario: 'asesor.ana', clave: process.env.QA_CLAVE ?? 'Vida2026*' } })).body.token;
  verificar('SEG-06', 'El token es aleatorio (128 bits o más) y distinto en cada ingreso', /^[0-9a-f]{32,}$/.test(t1) && t1 !== t2, `longitud ${t1.length} hex`);

  console.log('--- Autorización entre usuarios');
  const creada = await llamar('POST', '/api/solicitudes', { token: ana, cuerpo: solicitud() });
  const id = creada.body.id;
  const ajena = await llamar('PATCH', `/api/solicitudes/${id}/estado`, { token: bruno, cuerpo: { estado: 'ANULADA', motivo: 'Motivo de prueba suficiente' } });
  verificar('SEG-07', 'Otro asesor no puede cambiar una solicitud ajena (404)', ajena.status === 404 && codigo(ajena) === 'NO_ENCONTRADA');
  const listaBruno = await llamar('GET', `/api/solicitudes?documento=${creada.body.asegurado.documento}`, { token: bruno });
  verificar('SEG-08', 'Otro asesor no ve la solicitud ajena en su bandeja ni filtrando por documento', listaBruno.status === 200 && listaBruno.body.total === 0);
  const forzada = await llamar('POST', '/api/solicitudes', { token: ana, cuerpo: { ...solicitud(), asesor: 'asesor.bruno', estado: 'APROBADA', id: 'SOL-999999' } });
  verificar('SEG-09', 'Al radicar no se pueden forzar el asesor, el estado ni el id', forzada.status === 201 && forzada.body.asesor === 'asesor.ana' && forzada.body.estado === 'RADICADA' && forzada.body.id !== 'SOL-999999');

  console.log('--- Entradas hostiles');
  const sqli = await llamar('POST', '/api/sesion', { cuerpo: { usuario: "' OR '1'='1' --", clave: "' OR '1'='1" } });
  const filtroSqli = await llamar('GET', '/api/solicitudes?documento=' + encodeURIComponent("1' OR '1'='1"), { token: carla });
  verificar('SEG-10', 'Inyección SQL en login y filtro no da acceso ni resultados extra', sqli.status === 401 && filtroSqli.status === 200 && filtroSqli.body.total === 0);
  const docHtml = await llamar('POST', '/api/solicitudes', { token: ana, cuerpo: solicitud({}, { documento: '<img src=x onerror=alert(1)>' }) });
  verificar('SEG-11', 'Documento con HTML o SQL se rechaza con 400', docHtml.status === 400);
  const rutas = await Promise.all(['..%2f..%2fetc%2fpasswd', "SOL-1'%20OR%20'1'='1", '%00'].map(x => llamar('PATCH', `/api/solicitudes/${x}/estado`, { token: carla, cuerpo: { estado: 'EN_ESTUDIO' } })));
  verificar('SEG-12', 'Ids de ruta con traversal o inyección dan 404 y no 500', rutas.every(r => r.status === 404), rutas.map(r => r.status).join(','));
  const grande = await llamar('POST', '/api/sesion', { crudo: JSON.stringify({ usuario: 'a', clave: 'x'.repeat(5 * 1024 * 1024) }) });
  verificar('SEG-13', 'Un cuerpo de 5 MB se rechaza sin error 500', [400, 413].includes(grande.status), 'estado ' + grande.status);
  const largo = await llamar('POST', '/api/solicitudes', { token: ana, cuerpo: solicitud({}, { nombres: 'A'.repeat(100000) }) });
  verificar('SEG-14', 'Un nombre de 100.000 caracteres se rechaza con 400', largo.status === 400, 'estado ' + largo.status, 'DEF-15');
  const control = await llamar('POST', '/api/solicitudes', { token: ana, cuerpo: solicitud({}, { nombres: 'Nombre\u0000\u0001' }) });
  verificar('SEG-15', 'Un nombre con caracteres de control se rechaza con 400', control.status === 400, 'estado ' + control.status, 'DEF-15');

  console.log('--- Exposición de información y cabeceras');
  const fecha = await llamar('POST', '/api/cotizaciones', { token: ana, cuerpo: { fechaNacimiento: '20-08-1991', fumador: false, valorAsegurado: 100000000, plazoAnios: 10 } });
  const texto = JSON.stringify(fecha.body);
  verificar('SEG-16', 'Un dato mal formado no expone detalles internos del sistema', fecha.status === 400 && !/tarifador|parsing|panic|goroutine|\.go:/i.test(texto), 'estado ' + fecha.status, 'DEF-04');
  const del = await llamar('DELETE', `/api/solicitudes/${id}`, { token: ana });
  const sigue = await llamar('GET', `/api/solicitudes?documento=${creada.body.asegurado.documento}`, { token: ana });
  verificar('SEG-17', 'No existe forma de borrar una solicitud (DELETE no permitido y el dato sigue)', [404, 405].includes(del.status) && sigue.body.total === 1, 'DELETE ' + del.status);
  const cors = await fetch(require('./lib').BASE + '/api/solicitudes', { headers: { Origin: 'http://sitio-ajeno.example', Authorization: 'Bearer ' + ana } });
  verificar('SEG-18', 'No se permite CORS desde orígenes ajenos', !cors.headers.get('access-control-allow-origin'));
  const login = await llamar('POST', '/api/sesion', { cuerpo: { usuario: 'asesor.ana', clave: process.env.QA_CLAVE ?? 'Vida2026*' } });
  const pagina = await fetch(require('./lib').BASE + '/');
  const h = { ...pagina.headers.entries ? Object.fromEntries(pagina.headers.entries()) : {} };
  const faltan = [];
  if (h['x-content-type-options'] !== 'nosniff') faltan.push('X-Content-Type-Options');
  if (!h['x-frame-options'] && !/frame-ancestors/.test(h['content-security-policy'] || '')) faltan.push('X-Frame-Options/CSP frame-ancestors');
  if (!h['content-security-policy']) faltan.push('Content-Security-Policy');
  if (!/no-store/.test(login.headers['cache-control'] || '')) faltan.push('Cache-Control: no-store en /api/sesion');
  verificar('SEG-19', 'Cabeceras de seguridad básicas presentes', faltan.length === 0, faltan.length ? 'faltan: ' + faltan.join(', ') : '', 'DEF-14');

  terminar('Seguridad');
})().catch(e => { console.error(e); process.exit(2); });


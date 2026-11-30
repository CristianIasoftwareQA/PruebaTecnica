// XSS almacenado en pantalla: un nombre con HTML debe mostrarse como texto, sin ejecutarse.
// Uso: node complementarias/seguridad-ui.js
const { chromium } = require('@playwright/test');
const { BASE, llamar, sesion, solicitud, verificar, terminar } = require('./lib');

(async () => {
  const ana = await sesion('asesor.ana');
  const carla = await sesion('suscriptor.carla');
  const carga = '<img src=x onerror="window.__xss=1"><script>window.__xss=1</script>';
  const creada = await llamar('POST', '/api/solicitudes', { token: ana, cuerpo: solicitud({}, { nombres: carga }) });
  const doc = creada.body.asegurado.documento;

  const navegador = await chromium.launch();
  const pagina = await navegador.newPage();
  let dialogos = 0;
  pagina.on('dialog', async d => { dialogos++; await d.dismiss(); });
  await pagina.addInitScript(([t]) => { sessionStorage.setItem('token', t); sessionStorage.setItem('rol', 'SUSCRIPTOR'); sessionStorage.setItem('usuario', 'suscriptor.carla'); }, [carla]);
  await pagina.goto(BASE + '/bandeja.html');
  await pagina.locator('#f-documento').fill(doc);
  await pagina.getByRole('button', { name: 'Buscar' }).click();
  await pagina.locator('#filas tr').first().waitFor();

  const ejecutado = await pagina.evaluate(() => window.__xss === 1);
  const imgs = await pagina.locator('#filas img, #filas script').count();
  const texto = await pagina.locator('#filas tr').first().innerText();
  verificar('SEG-20', 'Un nombre con HTML se muestra como texto y no se ejecuta en la bandeja', !ejecutado && dialogos === 0 && imgs === 0 && texto.includes('<img src=x'),
    `ejecutado=${ejecutado}, etiquetas inyectadas=${imgs}`);
  await navegador.close();
  terminar('Seguridad UI');
})().catch(e => { console.error(e); process.exit(2); });

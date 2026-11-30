// Ejecuta todas las verificaciones complementarias una tras otra y resume el resultado.
// A diferencia de encadenarlas con "&&", no se detiene en la primera que falla.
// Uso: npm run test:complementarias
const { spawnSync } = require('node:child_process');

const scripts = ['seguridad.js', 'seguridad-ui.js', 'concurrencia.js', 'persistencia.js'];
const resumen = [];
for (const s of scripts) {
  console.log(`\n===== ${s} =====`);
  const r = spawnSync(process.execPath, [`complementarias/${s}`], { stdio: 'inherit' });
  resumen.push({ script: s, codigo: r.status });
}
console.log('\n===== Resumen =====');
resumen.forEach(r => console.log(`${r.codigo === 0 ? 'PASA ' : 'FALLA'} ${r.script}`));
process.exitCode = resumen.some(r => r.codigo !== 0) ? 1 : 0;

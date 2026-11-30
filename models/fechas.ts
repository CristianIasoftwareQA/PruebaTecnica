// Fechas calculadas respecto a "hoy" en Colombia (UTC-5), igual que el servidor.
// Así las pruebas dan el mismo resultado cualquier día en que se ejecuten (pipeline nocturno).

function hoyEnColombia(): { y: number; m: number; d: number } {
  const texto = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date()); // AAAA-MM-DD
  const [y, m, d] = texto.split('-').map(Number);
  return { y, m, d };
}

const dosDigitos = (n: number) => String(n).padStart(2, '0');

/** Fecha de nacimiento de alguien que cumplió `anios` años hace `meses` meses (contando desde hoy). */
export function nacidoHace(anios: number, meses: number): string {
  const { y, m, d } = hoyEnColombia();
  let total = y * 12 + (m - 1) - (anios * 12 + meses);
  const anio = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate(); // evita 31 de febrero
  return `${anio}-${dosDigitos(mes)}-${dosDigitos(Math.min(d, ultimoDia))}`;
}

/** Edad actuarial exacta N: cumplidos N años hoy (0 meses desde el último cumpleaños). */
export function nacidoConEdadActuarial(edad: number): string {
  return nacidoHace(edad, 0);
}

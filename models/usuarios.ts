// Usuarios del ambiente de pruebas. La clave puede sobrescribirse con la variable QA_CLAVE
// (en el pipeline se define como secreto); el valor por defecto es la clave de prueba del enunciado.
export type Usuario = 'asesor.ana' | 'asesor.bruno' | 'suscriptor.carla';
export type Rol = 'ASESOR' | 'SUSCRIPTOR';

export const CLAVE = process.env.QA_CLAVE ?? 'Vida2026*';

export const ROL_DE: Record<Usuario, Rol> = {
  'asesor.ana': 'ASESOR',
  'asesor.bruno': 'ASESOR',
  'suscriptor.carla': 'SUSCRIPTOR',
};

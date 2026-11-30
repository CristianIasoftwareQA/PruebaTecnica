export type Parentesco = 'CONYUGE' | 'HIJO' | 'PADRE_MADRE' | 'HERMANO' | 'OTRO';

export interface Beneficiario {
  documento: string;
  nombres: string;
  parentesco: Parentesco;
  porcentaje: number;
}

export interface Asegurado {
  documento: string;
  nombres: string;
  fechaNacimiento: string; // AAAA-MM-DD
  fumador: boolean;
}

export interface SolicitudNueva {
  asegurado: Asegurado;
  valorAsegurado: number;
  plazoAnios: number;
  beneficiarios: Beneficiario[];
}

export interface CotizacionPedida {
  fechaNacimiento: string;
  fumador: boolean;
  valorAsegurado: number;
  plazoAnios: number;
}

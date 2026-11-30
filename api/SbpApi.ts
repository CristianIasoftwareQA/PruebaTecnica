import { APIRequestContext } from '@playwright/test';
import { CLAVE, Usuario } from '../models/usuarios';
import { CotizacionPedida, SolicitudNueva } from '../models/solicitud';

export interface Respuesta {
  status: number;
  body: any;
}

/** Cliente mínimo de la API: una función por endpoint de la especificación (sección 6). */
export class SbpApi {
  constructor(private readonly request: APIRequestContext) {}

  private async enviar(metodo: 'get' | 'post' | 'patch', ruta: string, token?: string, data?: unknown): Promise<Respuesta> {
    const r = await this.request.fetch(ruta, {
      method: metodo.toUpperCase(),
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    let body: any = null;
    try { body = await r.json(); } catch { body = await r.text(); }
    return { status: r.status(), body };
  }

  /** Cada prueba inicia su propia sesión: no comparte token con otras. */
  async iniciarSesion(usuario: Usuario): Promise<string> {
    const r = await this.enviar('post', '/api/sesion', undefined, { usuario, clave: CLAVE });
    if (r.status !== 200) throw new Error(`No se pudo iniciar sesión como ${usuario}: ${r.status}`);
    return r.body.token;
  }

  cotizar(token: string, datos: CotizacionPedida) { return this.enviar('post', '/api/cotizaciones', token, datos); }
  radicar(token: string, solicitud: SolicitudNueva) { return this.enviar('post', '/api/solicitudes', token, solicitud); }
  cambiarEstado(token: string, id: string, estado: string, motivo?: string) {
    return this.enviar('patch', `/api/solicitudes/${id}/estado`, token, motivo ? { estado, motivo } : { estado });
  }
  listar(token: string, filtros: Record<string, string | number> = {}) {
    const q = new URLSearchParams(Object.entries(filtros).map(([k, v]) => [k, String(v)])).toString();
    return this.enviar('get', `/api/solicitudes${q ? '?' + q : ''}`, token);
  }
}

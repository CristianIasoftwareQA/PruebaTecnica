import { test as base, createBdd } from 'playwright-bdd';
import { SbpApi, Respuesta } from '../api/SbpApi';
import { LoginPage } from '../pages/LoginPage';
import { CotizadorPage } from '../pages/CotizadorPage';
import { BandejaPage } from '../pages/BandejaPage';
import { ROL_DE, Usuario } from '../models/usuarios';

/** Estado de UN escenario: se crea nuevo para cada prueba, así nada se comparte entre escenarios. */
export interface Mundo {
  fechaNacimiento?: string;
  fumador: boolean;
  respuesta?: Respuesta;
  solicitudId?: string;
  documento?: string;
}

interface Fixtures {
  mundo: Mundo;
  api: SbpApi;
  loginPage: LoginPage;
  cotizadorPage: CotizadorPage;
  bandejaPage: BandejaPage;
  /** Deja la página con sesión iniciada (login por API + token en sessionStorage), sin pasar por la pantalla de ingreso. */
  conSesion: (usuario: Usuario) => Promise<void>;
}

export const test = base.extend<Fixtures>({
  mundo: async ({}, use) => { await use({ fumador: false }); },
  api: async ({ request }, use) => { await use(new SbpApi(request)); },
  loginPage: async ({ page }, use) => { await use(new LoginPage(page)); },
  cotizadorPage: async ({ page }, use) => { await use(new CotizadorPage(page)); },
  bandejaPage: async ({ page }, use) => { await use(new BandejaPage(page)); },
  conSesion: async ({ page, api }, use) => {
    await use(async (usuario: Usuario) => {
      const token = await api.iniciarSesion(usuario);
      // La app guarda la sesión en sessionStorage (app.js). Se escribe antes de que cargue cualquier página.
      await page.addInitScript(([t, r, u]) => {
        sessionStorage.setItem('token', t);
        sessionStorage.setItem('rol', r);
        sessionStorage.setItem('usuario', u);
      }, [token, ROL_DE[usuario], usuario]);
    });
  },
});

export const { Given, When, Then } = createBdd(test);

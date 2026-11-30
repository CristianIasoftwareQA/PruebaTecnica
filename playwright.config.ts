import { defineConfig, devices } from '@playwright/test';
import { defineBddProject } from 'playwright-bdd';

// URL y credenciales salen de variables de entorno (con valor por defecto para el ambiente de pruebas).
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:8080';

// Los mismos 4 escenarios de UI, ejecutados en otros motores y en pantallas de celular.
const ui = (name: string, use: Record<string, unknown> = {}) => ({
  ...defineBddProject({
    name,
    features: 'features/ui/*.feature',
    steps: ['steps/fixtures.ts', 'steps/ui.steps.ts'],
  }),
  use,
});

export default defineConfig({
  testDir: '.',
  timeout: 30_000,
  fullyParallel: true,
  retries: 0,
  reporter: [['html', { open: 'never' }], ['list']],
  use: { baseURL: BASE_URL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    // Suite principal (npm test): API y UI en Chromium.
    defineBddProject({
      name: 'api',
      features: 'features/api/*.feature',
      steps: ['steps/fixtures.ts', 'steps/api.steps.ts'],
    }),
    ui('ui'),
    // Compatibilidad (npm run test:compat): otros navegadores y celulares.
    ui('ui-firefox', { ...devices['Desktop Firefox'] }),
    ui('ui-webkit', { ...devices['Desktop Safari'] }),
    ui('ui-android', { ...devices['Pixel 5'] }),
    ui('ui-iphone', { ...devices['iPhone 13'] }),
  ],
});

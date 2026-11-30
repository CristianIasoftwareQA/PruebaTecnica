import { defineConfig } from '@playwright/test';
import { defineBddProject } from 'playwright-bdd';

// URL y credenciales salen de variables de entorno (con valor por defecto para el ambiente de pruebas).
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:8080';

export default defineConfig({
  testDir: '.',
  timeout: 30_000,
  fullyParallel: true,
  retries: 0,
  reporter: [['html', { open: 'never' }], ['list']],
  use: { baseURL: BASE_URL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    defineBddProject({
      name: 'api',
      features: 'features/api/*.feature',
      steps: ['steps/fixtures.ts', 'steps/api.steps.ts'],
    }),
    defineBddProject({
      name: 'ui',
      features: 'features/ui/*.feature',
      steps: ['steps/fixtures.ts', 'steps/ui.steps.ts'],
      use: { browserName: 'chromium' },
    }),
  ],
});

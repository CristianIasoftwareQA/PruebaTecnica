import { expect } from '@playwright/test';
import { Given, Then } from './fixtures';

let estado = 0;
Given('que el servicio esta disponible', async ({ request }) => {
  estado = (await request.get('/api/health')).status();
});
Then('el estado de salud es ok', async () => {
  expect(estado).toBe(200);
});

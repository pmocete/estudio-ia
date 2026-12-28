import { test, expect } from '@playwright/test';

test('portada bajo /estudio-ia/', async ({ page }) => {
  const res = await page.goto('/estudio-ia/');
  expect(res?.status()).toBe(200);
  await expect(page).toHaveTitle(/Estudio IA/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.locator('h1')).toContainText('Estudia');
});

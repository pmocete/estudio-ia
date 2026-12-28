import { test, expect } from '@playwright/test';
import { esperarIsla } from './helpers';

test('visualizador K-means: pasos, convergencia y cambio de k', async ({ page }) => {
  await page.goto('/estudio-ia/saa/05-clustering/');
  await esperarIsla(page, '[data-viz="kmeans"]');
  const viz = page.locator('[data-viz="kmeans"]');
  await expect(viz.locator('[data-fase]')).toHaveAttribute('data-fase', 'asignar');
  await viz.getByRole('button', { name: /Paso/ }).click();
  await expect(viz.locator('[data-fase]')).toHaveAttribute('data-fase', 'mover');
  await expect(viz.locator('circle[data-cluster="0"]').first()).toBeVisible();
  await viz.getByRole('button', { name: /Paso/ }).click();
  await expect(viz.locator('[data-iteracion]')).toHaveText('1');
  await viz.getByRole('button', { name: /Hasta converger/ }).click();
  await expect(viz.locator('[data-convergido]')).toBeVisible({ timeout: 20_000 });
  await viz.getByLabel(/Número de clusters/).fill('5');
  await expect(viz.locator('[data-centroide]')).toHaveCount(5);
  await expect(viz.locator('[data-iteracion]')).toHaveText('0');
});

test('el visualizador cabe en móvil sin desbordar', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/estudio-ia/saa/05-clustering/');
  await esperarIsla(page, '[data-viz="kmeans"]');
  const caja = await page.locator('[data-viz="kmeans"]').boundingBox();
  expect(caja!.width).toBeLessThanOrEqual(375);
  const desborda = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(desborda).toBe(false);
});

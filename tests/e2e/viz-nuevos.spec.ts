import { test, expect } from '@playwright/test';
import { esperarIsla } from './helpers';

const PAGINA = '/estudio-ia/pruebas/viz/';

test.describe('visualizador del descenso del gradiente', () => {
  test('Paso sube la iteración y Reiniciar la vuelve a 0', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="gradiente"]');
    const viz = page.locator('[data-viz="gradiente"]');
    await expect(viz.locator('[data-iteracion]')).toHaveText('0');
    const coste0 = await viz.locator('[data-coste]').textContent();
    await viz.getByRole('button', { name: 'Paso', exact: true }).click();
    await viz.getByRole('button', { name: 'Paso', exact: true }).click();
    await expect(viz.locator('[data-iteracion]')).toHaveText('2');
    await expect(viz.locator('[data-coste]')).not.toHaveText(coste0!);
    await viz.getByRole('button', { name: /Reiniciar/ }).click();
    await expect(viz.locator('[data-iteracion]')).toHaveText('0');
    await expect(viz.locator('[data-coste]')).toHaveText(coste0!);
  });

  test('con α = 2,5 la animación diverge y avisa, sin NaN', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="gradiente"]');
    const viz = page.locator('[data-viz="gradiente"]');
    await viz.getByLabel(/Tasa de aprendizaje/).fill('8');
    await viz.getByRole('button', { name: /Animar/ }).click();
    await expect(viz.locator('[data-diverge]')).toBeVisible({ timeout: 15_000 });
    for (const v of await page.locator('[data-viz]').all()) {
      const texto = (await v.textContent()) ?? '';
      expect(texto).not.toContain('NaN');
      expect(texto).not.toContain('Infinity');
    }
    await expect(viz.getByRole('button', { name: /Animar|Pausa/ })).toBeDisabled();
    await viz.getByRole('button', { name: /Reiniciar/ }).click();
    await expect(viz.locator('[data-diverge]')).toHaveCount(0);
  });

  test('cabe en móvil (375 px) sin desbordar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="gradiente"]');
    const caja = await page.locator('[data-viz="gradiente"]').boundingBox();
    expect(caja!.width).toBeLessThanOrEqual(375);
    const desborda = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(desborda).toBe(false);
  });
});

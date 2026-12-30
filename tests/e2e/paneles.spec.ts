import { test, expect } from '@playwright/test';

const URL = '/estudio-ia/saa/01-introduccion/';

test('las barras laterales se ocultan, se recuerdan al recargar y se vuelven a mostrar', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto(URL);
  const izq = page.getByRole('button', { name: 'Ocultar el índice' });
  const der = page.locator('header').getByRole('button', { name: 'Ocultar «En esta página»' });
  await expect(page.locator('.sidebar-pane')).toBeVisible();
  await expect(page.locator('.right-sidebar-container')).toBeVisible();

  await izq.click();
  await der.click();
  await expect(page.locator('.sidebar-pane')).toBeHidden();
  await expect(page.locator('.right-sidebar-container')).toBeHidden();

  await page.reload();
  await expect(page.locator('.sidebar-pane')).toBeHidden();
  await expect(page.locator('.right-sidebar-container')).toBeHidden();
  await page.getByRole('button', { name: 'Mostrar el índice' }).click();
  await page.locator('header').getByRole('button', { name: 'Mostrar «En esta página»' }).click();
  await expect(page.locator('.sidebar-pane')).toBeVisible();
  await expect(page.locator('.right-sidebar-container')).toBeVisible();
});

test('el selector de tema muestra «Automático» entero', async ({ page }) => {
  await page.goto(URL);
  const sel = page.locator('header starlight-theme-select select');
  const cabe = await sel.evaluate((s: HTMLSelectElement) => {
    const medida = document.createElement('span');
    medida.style.cssText = `font:${getComputedStyle(s).font};position:absolute;visibility:hidden;white-space:nowrap`;
    medida.textContent = 'Automático';
    document.body.append(medida);
    const cs = getComputedStyle(s);
    const hueco = s.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return hueco >= medida.offsetWidth;
  });
  expect(cabe).toBe(true);
});

test('la barra de arriba dice en qué asignatura y tema estás', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/estudio-ia/saa/05-clustering/');
  const donde = page.getByRole('navigation', { name: 'Dónde estás' });
  await expect(donde).toContainText('Sistemas de Aprendizaje Automático');
  await expect(donde).toContainText('5. Clustering');
  await donde.getByRole('link').click();
  await expect(page).toHaveURL(/\/estudio-ia\/saa\/$/);
  await page.goto('/estudio-ia/');
  await expect(page.getByRole('navigation', { name: 'Dónde estás' })).toHaveCount(0);
});

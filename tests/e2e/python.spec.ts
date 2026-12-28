import { test, expect, type Page, type Locator } from '@playwright/test';
import { esperarIsla } from './helpers';

const URL = '/estudio-ia/saa/05-clustering/';

async function escribir(page: Page, celda: Locator, codigo: string) {
  await celda.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await page.keyboard.insertText(codigo);
}

test.describe('sin red', () => {
  test('si Python no carga, se avisa y la página sigue funcionando; nada se descarga antes de pulsar Ejecutar', async ({ page }) => {
    const pedidas: string[] = [];
    await page.route('**/cdn.jsdelivr.net/**', (r) => { pedidas.push(r.request().url()); return r.abort(); });
    await page.goto(URL);
    await esperarIsla(page, '[data-python-cell]');
    await page.waitForTimeout(500);
    expect(pedidas).toEqual([]);
    const celda = page.locator('[data-python-cell]').first();
    await celda.getByRole('button', { name: /Ejecutar/ }).click();
    await expect(celda.locator('[data-salida-error]')).toContainText('No se pudo cargar Python', { timeout: 15_000 });
    // el cuestionario sigue vivo
    await esperarIsla(page, '[data-pregunta]');
    await expect(page.getByRole('button', { name: 'Corregir' })).toBeDisabled();
  });
});

test.describe('con red @red', () => {
  test.describe.configure({ timeout: 180_000 });

  test('ejecuta, se detiene y vuelve a ejecutar; lee datasets bajo /estudio-ia/', async ({ page }) => {
    await page.goto(URL);
    await esperarIsla(page, '[data-python-cell]');
    const celda = page.locator('[data-python-cell]').first();

    await escribir(page, celda, 'print(1+1)');
    await celda.getByRole('button', { name: /Ejecutar/ }).click();
    await expect(celda.locator('[data-salida-stdout]')).toHaveText('2', { timeout: 120_000 });

    await escribir(page, celda, 'while True:\n    pass');
    await celda.getByRole('button', { name: /Ejecutar/ }).click();
    await page.waitForTimeout(800);
    await celda.getByRole('button', { name: /Detener/ }).click();
    await expect(celda.locator('[data-salida-error]')).toContainText('Ejecución detenida.');

    // página de pruebas (solo existe en el build de tests) con una celda que monta test/mini.csv
    await page.goto('/estudio-ia/pruebas/python/');
    await esperarIsla(page, '[data-python-cell]');
    const conDatos = page.locator('[data-python-cell]').first();
    await conDatos.getByRole('button', { name: /Ejecutar/ }).click();
    await expect(conDatos.locator('[data-salida-stdout]')).toHaveText('(2, 2)', { timeout: 120_000 });
  });

  test('ejercicio: código inicial falla con pista, la solución da Correcto y cuenta para el progreso', async ({ page }) => {
    await page.goto(URL);
    await esperarIsla(page, '[data-ejercicio]');
    const ej = page.locator('[data-ejercicio="kmeans-blobs"]');
    await ej.getByRole('button', { name: 'Comprobar' }).click();
    await expect(ej.locator('[data-veredicto]')).toContainText('Aún no', { timeout: 120_000 });
    page.once('dialog', (d) => d.accept());
    await ej.getByRole('button', { name: 'Ver solución' }).click();
    await ej.getByRole('button', { name: 'Comprobar' }).click();
    await expect(ej.locator('[data-veredicto]')).toContainText('Correcto', { timeout: 120_000 });
    const raw = await page.evaluate(() => localStorage.getItem('estudio-ia:progreso:v1'));
    expect(JSON.parse(raw!).items['saa/05-clustering#ej:kmeans-blobs']).toMatchObject({ ok: true, concepto: 'k-means' });
  });
});

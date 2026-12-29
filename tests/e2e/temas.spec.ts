import { test, expect } from '@playwright/test';
import { cargarTemas } from '../content/load';
import { esperarIsla } from './helpers';

const temas = cargarTemas();
const ruta = (tema: string) => `/estudio-ia/${tema}/`;

for (const t of temas) {
  test.describe(t.tema, () => {
    test('la página responde 200 y tiene un elemento por concepto', async ({ page }) => {
      const r = await page.goto(ruta(t.tema));
      expect(r?.status()).toBe(200);
      for (const c of t.conceptos) await expect(page.locator(`[id="${c.id}"]`), `concepto ${c.id}`).toHaveCount(1);
    });

    test('el cuestionario muestra todas sus preguntas', async ({ page }) => {
      await page.goto(ruta(t.tema));
      await expect(page.locator('[data-pregunta]')).toHaveCount(t.quiz?.preguntas.length ?? 0);
    });

    test('los enlaces internos con ancla llevan a una sección que existe', async ({ page }) => {
      await page.goto(ruta(t.tema));
      const hrefs = await page.locator('main a[href^="/estudio-ia/"]').evaluateAll((as) =>
        as.map((a) => a.getAttribute('href')!).filter((h) => h.includes('#')),
      );
      for (const href of new Set(hrefs)) {
        const [pagina, ancla] = href.split('#');
        const r = await page.request.get(pagina || ruta(t.tema));
        expect(r.status(), href).toBe(200);
        const html = await r.text();
        const id = decodeURIComponent(ancla);
        expect(html.includes(`id="${id}"`) || html.includes(`id=${id}`), `ancla de ${href}`).toBe(true);
      }
    });

    test('ningún visualizador muestra NaN', async ({ page }) => {
      await page.goto(ruta(t.tema));
      for (const viz of await page.locator('[data-viz]').all()) {
        await viz.scrollIntoViewIfNeeded();
        await expect(viz).not.toContainText('NaN');
      }
    });
  });
}

const asignaturasConTemas = [...new Set(temas.map((t) => t.tema.split('/')[0]))].sort();

for (const asig of asignaturasConTemas) {
  const deAsig = temas.filter((t) => t.tema.startsWith(`${asig}/`)).sort((a, b) => a.tema.localeCompare(b.tema));
  const esperados = deAsig.map((t) => t.tema);

  test(`el índice de ${asig} lista sus temas en orden numérico con sus conceptos`, async ({ page }) => {
    await page.goto(`/estudio-ia/${asig}/`);
    const items = page.locator('.ei-temas li');
    await expect(items).toHaveCount(esperados.length);
    const hrefs = await items.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual(esperados.map(ruta));
    for (const [i, t] of deAsig.entries()) {
      await expect(items.nth(i).locator('.ei-temas__conceptos')).toContainText(t.conceptos[0].nombre);
    }
  });

  test(`Mi progreso de ${asig} lista sus temas en orden numérico, cada uno con su número de conceptos`, async ({ page }) => {
    await page.goto(`/estudio-ia/${asig}/progreso/`);
    await esperarIsla(page, '[data-tema]');
    const filas = page.locator('[data-tema]');
    await expect(filas).toHaveCount(esperados.length);
    expect(await filas.evaluateAll((f) => f.map((e) => e.getAttribute('data-tema')))).toEqual(esperados);
    for (const [i, t] of deAsig.entries()) {
      await expect(filas.nth(i)).toContainText(new RegExp(`0/${t.conceptos.length} conceptos`));
    }
  });
}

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

test.describe('visualizador de PCA', () => {
  const porcentaje = async (viz: import('@playwright/test').Locator, k: number) => {
    const t = (await viz.locator(`[data-varianza="${k}"] b`).textContent()) ?? '';
    return parseFloat(t.replace(' %', '').replace(',', '.'));
  };

  test('con el alargamiento al máximo PC1 explica más del 90 % y suma 100 %', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="pca"]');
    const viz = page.locator('[data-viz="pca"]');
    await viz.getByLabel('Alargamiento').fill('5');
    await expect(viz.locator('[data-varianza="1"]')).toHaveAttribute('aria-valuetext', /^9\d/);
    const [a, b] = [await porcentaje(viz, 1), await porcentaje(viz, 2)];
    expect(a).toBeGreaterThan(90);
    expect(a + b).toBeCloseTo(100, 0);
    await viz.getByLabel('Alargamiento').fill('1');
    await expect.poll(() => porcentaje(viz, 1)).toBeLessThan(a);
    const texto = (await page.locator('[data-viz="pca"]').textContent()) ?? '';
    expect(texto).not.toContain('NaN');
    expect(texto).not.toContain('Infinity');
  });

  test('con la proyección activa hay un segmento por punto', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="pca"]');
    const viz = page.locator('[data-viz="pca"]');
    await expect(viz.locator('[data-proyeccion]')).toHaveCount(0);
    await viz.getByLabel('Mostrar proyección sobre PC1').check();
    const puntos = await viz.locator('svg circle.ei-viz__punto').count();
    expect(puntos).toBeGreaterThan(10);
    await expect(viz.locator('[data-proyeccion]')).toHaveCount(puntos);
    await viz.getByLabel('Mostrar proyección sobre PC1').uncheck();
    await expect(viz.locator('[data-proyeccion]')).toHaveCount(0);
  });

  test('cabe en móvil (375 px) sin desbordar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="pca"]');
    const caja = await page.locator('[data-viz="pca"]').boundingBox();
    expect(caja!.width).toBeLessThanOrEqual(375);
    const desborda = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(desborda).toBe(false);
  });
});

test.describe('visualizador del sobreajuste', () => {
  const diag = (page: import('@playwright/test').Page) => page.locator('[data-viz="sobreajuste"] [data-diagnostico]');

  test('grado 1 → Subajuste; grado 4 → Buen ajuste; grado 14 → Sobreajuste, sin NaN', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="sobreajuste"]');
    const viz = page.locator('[data-viz="sobreajuste"]');
    const grado = viz.getByLabel('Grado del polinomio');
    await expect(diag(page)).toContainText('Subajuste');
    await grado.fill('4');
    await expect(diag(page)).toContainText('Buen ajuste');
    await expect(grado).toHaveAttribute('aria-valuetext', 'grado 4');
    await grado.fill('14');
    await expect(diag(page)).toContainText('Sobreajuste');
    await expect(viz.locator('[data-error-train]')).toHaveText('< 0,0001');
    await expect(viz.locator('[data-error-test]')).toHaveText(/^\d+,\d · 10⁸$/);
    for (const g of ['15', '9', '1']) {
      await grado.fill(g);
      const texto = (await viz.textContent()) ?? '';
      expect(texto).not.toContain('NaN');
      expect(texto).not.toContain('Infinity');
    }
  });

  test('el texto de Buen ajuste es cierto en g*−1, g* y un grado mayor dentro de 1,5×', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="sobreajuste"]');
    const viz = page.locator('[data-viz="sobreajuste"]');
    const grado = viz.getByLabel('Grado del polinomio');
    await grado.fill('3');
    await expect(diag(page)).toContainText('Buen ajuste');
    await expect(diag(page)).toContainText(/veces el del mejor grado \(4\); solo se habla de subajuste/);
    await grado.fill('4');
    await expect(diag(page)).toContainText('es el grado con menor error en test');
    await grado.fill('5');
    await expect(diag(page)).toContainText('Buen ajuste');
    await expect(diag(page)).toContainText(/1,06 veces el del mejor grado \(4\), sin pasar de 1,5/);
  });

  test('grado 15 avisa de que hay tantos coeficientes como puntos', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="sobreajuste"]');
    const viz = page.locator('[data-viz="sobreajuste"]');
    await expect(viz.locator('[data-nota]')).toHaveCount(0);
    await viz.getByLabel('Grado del polinomio').fill('15');
    await expect(viz.locator('[data-nota]')).toContainText('infinitas curvas');
    await expect(viz.locator('[data-nota]')).toContainText('idéntica a la del grado 14');
  });

  test('la casilla Función real dibuja la curva real y hay 15 puntos de entrenamiento y 60 de test', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="sobreajuste"]');
    const viz = page.locator('[data-viz="sobreajuste"]');
    await expect(viz.locator('[data-train]')).toHaveCount(15);
    await expect(viz.locator('[data-test]')).toHaveCount(60);
    await expect(viz.locator('[data-real]')).toHaveCount(0);
    await viz.getByLabel('Función real').check();
    await expect(viz.locator('[data-real]')).toHaveCount(1);
  });

  test('cabe en móvil (375 px) sin desbordar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="sobreajuste"]');
    const caja = await page.locator('[data-viz="sobreajuste"]').boundingBox();
    expect(caja!.width).toBeLessThanOrEqual(375);
    const desborda = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(desborda).toBe(false);
  });
});

test.describe('visualizador de KNN', () => {
  const sel = '[data-viz="knn"]';

  test('con k=1 la exactitud en entrenamiento es 100 % y la frontera es más irregular que con k=51', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, sel);
    const viz = page.locator(sel);
    const k = viz.getByLabel('Vecinos (k)');
    await expect(k).toHaveAttribute('aria-valuetext', '1 vecino');
    await expect(viz.locator('[data-exactitud="entrenamiento"]')).toHaveText('100 %');
    const c1 = Number((await viz.locator('[data-cambios]').textContent())!.replace(/\./g, ''));
    await k.fill('25');
    await expect(k).toHaveAttribute('aria-valuetext', '51 vecinos');
    await expect(viz.locator('[data-k]')).toHaveText('51');
    const c51 = Number((await viz.locator('[data-cambios]').textContent())!.replace(/\./g, ''));
    expect(c51).toBeLessThan(c1);
    await expect(viz.locator('[data-exactitud="test"]')).toHaveText(/^\d+(,\d)? %$/);
  });

  test('un clic en el plano da tantos vecinos como k y predice una clase', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, sel);
    const viz = page.locator(sel);
    await expect(viz.locator('[data-vecino]')).toHaveCount(0);
    await viz.locator('svg').first().click({ position: { x: 150, y: 120 } });
    await expect(viz.locator('[data-vecino]')).toHaveCount(1);
    await viz.getByLabel('Vecinos (k)').fill('3'); // k = 7
    await expect(viz.locator('[data-vecino]')).toHaveCount(7);
    await expect(viz.locator('[data-consulta]')).toHaveCount(1);
    await expect(viz.locator('[data-consulta-texto]')).toContainText(/Predicción: (verde azulado|naranja)/);
    await viz.getByRole('button', { name: 'Quitar punto' }).click();
    await expect(viz.locator('[data-vecino]')).toHaveCount(0);
    await viz.getByRole('button', { name: 'Punto de ejemplo' }).click();
    await expect(viz.locator('[data-vecino]')).toHaveCount(7);
  });

  test('sin ruido, con ruido máximo y k extremos no aparece NaN ni Infinity', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, sel);
    const viz = page.locator(sel);
    await viz.getByRole('button', { name: 'Punto de ejemplo' }).click();
    for (const r of ['0', '0.25']) for (const k of ['0', '25']) {
      await viz.getByLabel('Ruido').fill(r);
      await viz.getByLabel('Vecinos (k)').fill(k);
      const texto = (await viz.textContent()) ?? '';
      expect(texto).not.toContain('NaN');
      expect(texto).not.toContain('Infinity');
      const malos = await viz.evaluate((el) =>
        [...el.querySelectorAll('svg *')].flatMap((n) => ['cx', 'cy', 'r', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'width', 'height', 'points', 'd', 'transform'].map((at) => n.getAttribute(at)).filter((val) => val && /NaN|Infinity/.test(val))));
      expect(malos).toEqual([]);
    }
  });

  test('la leyenda nombra las dos clases y con k=1 no se repite la comparación', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, sel);
    const viz = page.locator(sel);
    await expect(viz.getByLabel('Leyenda de clases')).toContainText('cuadrados');
    await expect(viz.locator('.ei-viz__fase')).not.toContainText('tendría');
    await viz.getByLabel('Vecinos (k)').fill('1');
    await expect(viz.locator('.ei-viz__fase')).toContainText('con k = 1 tendría');
  });

  test('cabe en móvil (375 px) sin desbordar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(PAGINA);
    await esperarIsla(page, sel);
    const caja = await page.locator(sel).boundingBox();
    expect(caja!.width).toBeLessThanOrEqual(375);
    const desborda = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(desborda).toBe(false);
  });
});

test.describe('visualizador del umbral y la ROC', () => {
  const sel = '[data-viz="umbral"]';

  test('umbral 0 → sensibilidad 100 %; umbral 1 → precisión «—» con aviso', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, sel);
    const viz = page.locator(sel);
    const u = viz.getByLabel('Umbral', { exact: true });
    await expect(u).toHaveAttribute('aria-valuetext', 'umbral 0,5');
    await u.fill('0.3');
    await expect(u).toHaveAttribute('aria-valuetext', 'umbral 0,3');
    await u.fill('0');
    await expect(viz.locator('[data-metrica="sensibilidad"]')).toHaveText('100 %');
    await expect(viz.locator('[data-metrica="especificidad"]')).toHaveText('0 %');
    await expect(viz.locator('[data-nota]')).toHaveCount(0);
    await u.fill('1');
    await expect(viz.locator('[data-metrica="precision"]')).toHaveText('—');
    await expect(viz.locator('[data-metrica="f1"]')).toHaveText('0 %');
    await expect(viz.locator('[data-nota]')).toContainText('no está definida');
    await expect(viz.locator('[data-celda="vp"] b')).toHaveText('0');
    await expect(viz.locator('[data-celda="fp"] b')).toHaveText('0');
    await expect(viz.locator('[data-nota-f1]')).toContainText('VP = 0');
  });

  test('la matriz suma 200 y coincide con las métricas; el punto ROC existe', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, sel);
    const viz = page.locator(sel);
    await viz.getByLabel('Umbral', { exact: true }).fill('0.5');
    let suma = 0;
    const v: Record<string, number> = {};
    for (const c of ['vp', 'fp', 'vn', 'fn']) {
      v[c] = Number(await viz.locator(`[data-celda="${c}"] b`).textContent());
      suma += v[c];
    }
    expect(suma).toBe(200);
    const exactitud = ((v.vp + v.vn) / 200) * 100;
    const txt = (await viz.locator('[data-metrica="exactitud"]').textContent())!.replace(' %', '').replace(',', '.');
    expect(Math.abs(Number(txt) - exactitud)).toBeLessThan(0.06);
    await expect(viz.locator('[data-punto-roc]')).toHaveCount(1);
  });

  test('separación máxima → AUC ≥ 0,99; separación 0 → AUC cerca de 0,5', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, sel);
    const viz = page.locator(sel);
    const sep = viz.getByLabel('Separación entre clases');
    await sep.fill('1');
    const alto = Number((await viz.locator('[data-auc]').textContent())!.replace(',', '.'));
    expect(alto).toBeGreaterThanOrEqual(0.99);
    await sep.fill('0');
    const bajo = Number((await viz.locator('[data-auc]').textContent())!.replace(',', '.'));
    expect(Math.abs(bajo - 0.5)).toBeLessThan(0.1);
  });

  test('en los extremos no aparece NaN ni Infinity, ni en el texto ni en el SVG', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, sel);
    const viz = page.locator(sel);
    for (const s of ['0', '1']) for (const u of ['0', '0.5', '1']) {
      await viz.getByLabel('Separación entre clases').fill(s);
      await viz.getByLabel('Umbral', { exact: true }).fill(u);
      const texto = (await viz.textContent()) ?? '';
      expect(texto).not.toContain('NaN');
      expect(texto).not.toContain('Infinity');
      const malos = await viz.evaluate((el) =>
        [...el.querySelectorAll('svg *')].flatMap((n) => ['cx', 'cy', 'r', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'width', 'height', 'points', 'd', 'transform'].map((at) => n.getAttribute(at)).filter((val) => val && /NaN|Infinity/.test(val))));
      expect(malos).toEqual([]);
    }
  });

  test('la leyenda nombra las dos clases con color y patrón', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, sel);
    const ley = page.locator(sel).getByLabel('Leyenda de clases');
    await expect(ley).toContainText('lisas');
    await expect(ley).toContainText('rayadas');
  });

  test('cabe en móvil (375 px) sin desbordar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(PAGINA);
    await esperarIsla(page, sel);
    const caja = await page.locator(sel).boundingBox();
    expect(caja!.width).toBeLessThanOrEqual(375);
    const desborda = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(desborda).toBe(false);
    expect(await page.locator(sel).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
});

test.describe('visualizador de búsqueda', () => {
  test('Paso expande nodos; Hasta el final muestra el camino y su coste; Reiniciar vuelve a 0', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="busqueda"]');
    const viz = page.locator('[data-viz="busqueda"]');
    await expect(viz.locator('[data-expandidos]')).toHaveText('0');
    await expect(viz.locator('[data-frontera]')).toHaveText('1');
    await viz.getByRole('button', { name: 'Paso', exact: true }).click();
    await viz.getByRole('button', { name: 'Paso', exact: true }).click();
    await expect(viz.locator('[data-expandidos]')).toHaveText('2');
    await viz.getByRole('button', { name: /Hasta el final/ }).click();
    await expect(viz.locator('[data-terminado]')).toContainText('Meta encontrada');
    await expect(viz.locator('[data-coste]')).toHaveText('25');
    expect(await viz.locator('rect[data-estado="camino"]').count()).toBe(26);
    await viz.getByRole('button', { name: /Reiniciar/ }).click();
    await expect(viz.locator('[data-expandidos]')).toHaveText('0');
  });

  test('cambiar de algoritmo o de mapa tras llegar al final reinicia sin romperse', async ({ page }) => {
    const errores: string[] = [];
    page.on('pageerror', (e) => errores.push(e.message));
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="busqueda"]');
    const viz = page.locator('[data-viz="busqueda"]');
    await viz.getByRole('button', { name: /Hasta el final/ }).click();
    await expect(viz.locator('[data-terminado]')).toBeVisible();
    await viz.getByLabel('Algoritmo').selectOption('voraz');
    await expect(viz.locator('[data-expandidos]')).toHaveText('0');
    await viz.getByRole('button', { name: /Hasta el final/ }).click();
    await viz.getByLabel('Mapa').selectOption('barro');
    await expect(viz.locator('[data-expandidos]')).toHaveText('0');
    await viz.getByRole('button', { name: 'Paso', exact: true }).click();
    await expect(viz.locator('[data-expandidos]')).toHaveText('1');
    expect(errores).toEqual([]);
  });

  test('en el barro, anchura sale más cara que A*, y la tabla compara los cinco', async ({ page }) => {
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="busqueda"]');
    const viz = page.locator('[data-viz="busqueda"]');
    await viz.getByLabel('Mapa').selectOption('barro');
    await expect(viz.locator('[data-comparativa] tbody tr')).toHaveCount(5);
    await expect(viz.locator('[data-alg="anchura"] td').nth(2)).toHaveText('45');
    await expect(viz.locator('[data-alg="aestrella"] td').nth(2)).toHaveText('25');
    await viz.getByLabel('Algoritmo').selectOption('aestrella');
    await expect(viz.locator('[data-alg="aestrella"]')).toHaveAttribute('aria-current', 'true');
    await viz.getByRole('button', { name: /Animar/ }).click();
    await expect(viz.locator('[data-terminado]')).toBeVisible({ timeout: 15_000 });
    await expect(viz.locator('[data-coste]')).toHaveText('25');
    await expect(viz.getByRole('button', { name: /Animar/ })).toBeDisabled();
  });

  test('cabe en móvil (375 px) sin desbordar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(PAGINA);
    await esperarIsla(page, '[data-viz="busqueda"]');
    const caja = await page.locator('[data-viz="busqueda"]').boundingBox();
    expect(caja!.width).toBeLessThanOrEqual(375);
    const desborda = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(desborda).toBe(false);
  });
});

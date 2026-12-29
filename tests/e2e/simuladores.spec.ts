import { test, expect } from '@playwright/test';

/** Página → número de paneles de simuladores que debe tener. */
const PAGINAS: Record<string, number> = {
  '/estudio-ia/saa/02-regresion/': 3,
  '/estudio-ia/saa/03-preparacion-de-datos/': 4,
  '/estudio-ia/saa/04-reduccion-de-dimensionalidad/': 4,
  '/estudio-ia/saa/05-clustering/': 4,
  '/estudio-ia/saa/06-aprendizaje-supervisado/': 6,
  '/estudio-ia/saa/07-metricas/': 4,
  '/estudio-ia/mia/03-busqueda-en-espacios-de-estados/': 1,
  '/estudio-ia/mia/04-busqueda-local-y-restricciones/': 4,
  '/estudio-ia/mia/05-juegos/': 2,
};

for (const [url, n] of Object.entries(PAGINAS)) {
  test(`simuladores de ${url}: se montan sin errores y responden a los controles`, async ({ page }) => {
    test.setTimeout(60_000);
    const errores: string[] = [];
    page.on('pageerror', (e) => errores.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errores.push(m.text()); });
    page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errores.push(`${r.status()} ${r.url()}`); });
    await page.goto(url);
    const paneles = page.locator('[data-sim-tema]');
    await expect(paneles).toHaveCount(n);
    for (let i = 0; i < n; i++) {
      const p = paneles.nth(i);
      await p.scrollIntoViewIfNeeded();
      await expect(p).toHaveAttribute('data-sim-listo', '');
      await expect(p.locator('.ei-sim__error')).toHaveCount(0);
      await expect(p.locator('h3')).not.toHaveText(/Cargando/);
      // Algo visible que manipular: un lienzo o una tabla, y controles
      expect(await p.locator('canvas, table, .ei-ter').count()).toBeGreaterThan(0);
      expect(await p.locator('button, input, select').count()).toBeGreaterThan(0);
      // Pulsar el primer botón del simulador no debe romper nada
      const boton = p.locator('.sim button:not([disabled])').first();
      if (await boton.count()) await boton.click();
      // Recorrer las pestañas, si las hay
      const pestanas = p.locator('.simtabs button');
      for (let k = 0; k < (await pestanas.count()); k++) {
        await pestanas.nth(k).click();
        await expect(pestanas.nth(k)).toHaveAttribute('aria-selected', 'true');
        await expect(p.locator('.ei-sim__error')).toHaveCount(0);
      }
    }
    expect(errores).toEqual([]);
  });
}

test('un panel solo={n} muestra un único simulador, sin pestañas', async ({ page }) => {
  await page.goto('/estudio-ia/saa/02-regresion/');
  const p = page.locator('[data-sim-tema="regresion"][data-sim-solo]').first();
  await p.scrollIntoViewIfNeeded();
  await expect(p).toHaveAttribute('data-sim-listo', '');
  await expect(p.locator('.simtabs')).toBeHidden();
  await expect(p.locator('h3')).toContainText('polinómica');
});

test('el simulador del descenso del gradiente avanza y diverge con un learning rate alto', async ({ page }) => {
  await page.goto('/estudio-ia/saa/02-regresion/');
  const p = page.locator('[data-sim-tema="regresion"]').first();
  await p.scrollIntoViewIfNeeded();
  await expect(p).toHaveAttribute('data-sim-listo', '');
  await p.getByRole('button', { name: '20 pasos' }).click();
  await expect(p.locator('.readout')).toContainText('Iteración 20');
  await p.getByRole('button', { name: 'Reiniciar' }).click();
  await p.locator('input[type="range"]').first().fill('0.2'); // log10(lr) = 0,2 → lr ≈ 1,58
  await p.getByRole('button', { name: '20 pasos' }).click();
  await expect(p.locator('.readout')).toContainText('Diverge');
});

test('simuladores: caben en móvil (375 px) sin desbordar', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const url of ['/estudio-ia/saa/06-aprendizaje-supervisado/', '/estudio-ia/mia/03-busqueda-en-espacios-de-estados/']) {
    await page.goto(url);
    const paneles = page.locator('[data-sim-tema]');
    for (let i = 0; i < (await paneles.count()); i++) {
      await paneles.nth(i).scrollIntoViewIfNeeded();
      await expect(paneles.nth(i)).toHaveAttribute('data-sim-listo', '');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  }
});

test.describe('simulador de búsqueda', () => {
  const URL = '/estudio-ia/mia/03-busqueda-en-espacios-de-estados/';
  test('pasos, camino al final, reinicio y tabla de los cinco algoritmos', async ({ page }) => {
    await page.goto(URL);
    const p = page.locator('[data-sim-tema="busqueda"]');
    await p.scrollIntoViewIfNeeded();
    await expect(p).toHaveAttribute('data-sim-listo', '');
    await p.getByRole('button', { name: '10 pasos' }).click();
    await expect(p.locator('[data-expandidos]')).toHaveText('10');
    await p.getByRole('button', { name: 'Hasta el final' }).click();
    await expect(p.locator('[data-camino]')).toContainText('pasos, coste');
    await p.getByRole('button', { name: 'Reiniciar' }).click();
    await expect(p.locator('[data-expandidos]')).toHaveText('0');
    // En el muro, coste uniforme expande 218 nodos y voraz 41; profundidad da un camino de 49 (lo que dice el texto del tema)
    const filas = p.locator('[data-tabla-busqueda] tbody tr');
    await expect(filas).toHaveCount(5);
    await expect(filas.filter({ hasText: 'Coste uniforme' })).toContainText('218');
    await expect(filas.filter({ hasText: 'Voraz' })).toContainText('41');
    await expect(filas.filter({ hasText: 'Profundidad' }).locator('td').nth(2)).toHaveText('49');
    await expect(filas.filter({ hasText: 'A*' }).locator('td').nth(2)).toHaveText('25');
  });
  test('cambiar de algoritmo o de mapa tras llegar al final reinicia sin romperse', async ({ page }) => {
    await page.goto(URL);
    const p = page.locator('[data-sim-tema="busqueda"]');
    await p.scrollIntoViewIfNeeded();
    await expect(p).toHaveAttribute('data-sim-listo', '');
    await p.getByRole('button', { name: 'Hasta el final' }).click();
    await p.getByLabel('Algoritmo').selectOption('anchura');
    await expect(p.locator('[data-expandidos]')).toHaveText('0');
    await p.getByRole('button', { name: 'Hasta el final' }).click();
    await p.getByLabel('Mapa').selectOption('callejon');
    await expect(p.locator('[data-expandidos]')).toHaveText('0');
    await p.getByRole('button', { name: 'Hasta el final' }).click();
    await expect(p.locator('[data-camino]')).toContainText('pasos');
  });
  test('un clic en la cuadrícula pone un muro y cambia la tabla', async ({ page }) => {
    await page.goto(URL);
    const p = page.locator('[data-sim-tema="busqueda"]');
    await p.scrollIntoViewIfNeeded();
    await expect(p).toHaveAttribute('data-sim-listo', '');
    const antes = await p.locator('[data-tabla-busqueda]').textContent();
    const cv = p.locator('canvas');
    const caja = (await cv.boundingBox())!;
    // Casilla (fila 5, columna 3): en el camino recto de S a la meta
    const lado = caja.width / 21;
    await cv.click({ position: { x: lado * 3.5, y: lado * 5.5 } });
    expect(await p.locator('[data-tabla-busqueda]').textContent()).not.toBe(antes);
  });
});

test.describe('simulador de juegos', () => {
  const URL = '/estudio-ia/mia/05-juegos/';
  test('al empezar todas las jugadas empatan y se cuentan los nodos', async ({ page }) => {
    await page.goto(URL);
    const p = page.locator('[data-sim-tema="juegos"]').first();
    await p.scrollIntoViewIfNeeded();
    await expect(p).toHaveAttribute('data-sim-listo', '');
    await expect(p.locator('[data-nodos-minimax]')).toHaveText('549.946');
    await expect(p.locator('[data-nodos-ab]')).toHaveText('18.297');
    await p.getByLabel('Mostrar el valor minimax de cada jugada').check();
    await expect(p.locator('[data-para="empate"]')).toHaveCount(9);
  });
  test('la máquina responde, nunca pierde, y la partida termina', async ({ page }) => {
    await page.goto(URL);
    const p = page.locator('[data-sim-tema="juegos"]').first();
    await p.scrollIntoViewIfNeeded();
    await expect(p).toHaveAttribute('data-sim-listo', '');
    for (let n = 0; n < 5; n++) {
      const libre = p.locator('[data-celda]:not([disabled])').first();
      if (!(await libre.count())) break;
      await libre.click();
      await page.waitForTimeout(450);
    }
    await expect(p.locator('[data-resultado]')).toHaveAttribute('data-resultado', /pierde|empate/);
  });
  test('jugando con O empieza la máquina por el centro', async ({ page }) => {
    await page.goto(URL);
    const p = page.locator('[data-sim-tema="juegos"]').first();
    await p.scrollIntoViewIfNeeded();
    await expect(p).toHaveAttribute('data-sim-listo', '');
    await p.getByLabel('Juegas con').selectOption('O');
    await expect(p.locator('[data-celda="4"]')).toHaveAttribute('data-ficha', 'X');
  });
  test('alfa-beta en el árbol del libro mira 7 de 9 hojas y da 3; sin poda, 9', async ({ page }) => {
    await page.goto(URL);
    const p = page.locator('[data-sim-tema="juegos"]').nth(1);
    await p.scrollIntoViewIfNeeded();
    await expect(p).toHaveAttribute('data-sim-listo', '');
    await p.getByRole('button', { name: 'Hasta el final' }).click();
    await expect(p.locator('[data-hojas]')).toHaveText('7 de 9');
    await expect(p.locator('[data-raiz]')).toHaveText('3');
    await p.getByLabel('Árbol', { exact: true }).selectOption('bueno');
    await p.getByRole('button', { name: 'Hasta el final' }).click();
    await expect(p.locator('[data-hojas]')).toHaveText('5 de 9');
    await p.getByLabel('Algoritmo').selectOption('mm');
    await p.getByRole('button', { name: 'Hasta el final' }).click();
    await expect(p.locator('[data-hojas]')).toHaveText('9 de 9');
    await expect(p.locator('[data-raiz]')).toHaveText('3');
  });
});

test.describe('simuladores de búsqueda local', () => {
  const URL = '/estudio-ia/mia/04-busqueda-local-y-restricciones/';
  test('vuelta atrás con 8 reinas: 876 asignaciones sin comprobación hacia delante, 88 con ella', async ({ page }) => {
    await page.goto(URL);
    const p = page.locator('[data-sim-tema="local"]').nth(2);
    await p.scrollIntoViewIfNeeded();
    await expect(p).toHaveAttribute('data-sim-listo', '');
    await expect(p.locator('h3')).toContainText('vuelta atrás');
    await p.getByLabel('Reinas (N)').fill('8');
    await p.getByRole('button', { name: 'Hasta el final' }).click();
    await expect(p.locator('[data-probadas]')).toHaveText('876');
    const errores: string[] = [];
    page.on('pageerror', (e) => errores.push(e.message));
    await p.getByLabel('Algoritmo').selectOption('fc');
    for (let i = 0; i < 9; i++) await p.getByRole('button', { name: '1 paso' }).click();
    await page.waitForTimeout(200);
    expect(errores).toEqual([]);
    await p.getByRole('button', { name: 'Hasta el final' }).click();
    await expect(p.locator('[data-probadas]')).toHaveText('88');
  });
  test('la escalada siempre termina, y el viajante con escalada acaba en un óptimo local', async ({ page }) => {
    await page.goto(URL);
    const p = page.locator('[data-sim-tema="local"]');
    await p.first().scrollIntoViewIfNeeded();
    await expect(p.first()).toHaveAttribute('data-sim-listo', '');
    for (let i = 0; i < 300 && !(await p.first().locator('[data-resultado]').count()); i++) await p.first().getByRole('button', { name: '1 paso' }).click();
    await expect(p.first().locator('[data-resultado]')).toBeVisible();
    const v = p.nth(1);
    await v.scrollIntoViewIfNeeded();
    await expect(v).toHaveAttribute('data-sim-listo', '');
    for (let i = 0; i < 80 && !(await v.locator('[data-resultado]').count()); i++) await v.getByRole('button', { name: '1 paso' }).click();
    await expect(v.locator('[data-resultado]')).toContainText('óptimo local');
  });
});

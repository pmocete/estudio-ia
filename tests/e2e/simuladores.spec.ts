import { test, expect } from '@playwright/test';

/** Página → número de paneles de simuladores que debe tener. */
const PAGINAS: Record<string, number> = {
  '/estudio-ia/saa/01-introduccion/': 5,
  '/estudio-ia/mia/00-ia-responsable/': 2,
  '/estudio-ia/mia/01-introduccion/': 5,
  '/estudio-ia/mia/02-conceptos-previos/': 5,
  '/estudio-ia/saa/02-regresion/': 3,
  '/estudio-ia/saa/03-preparacion-de-datos/': 4,
  '/estudio-ia/saa/04-reduccion-de-dimensionalidad/': 4,
  '/estudio-ia/saa/05-clustering/': 4,
  '/estudio-ia/saa/06-aprendizaje-supervisado/': 6,
  '/estudio-ia/saa/07-metricas/': 4,
  '/estudio-ia/mia/03-busqueda-en-espacios-de-estados/': 1,
  '/estudio-ia/mia/04-busqueda-local-y-restricciones/': 4,
  '/estudio-ia/mia/05-juegos/': 3,
  '/estudio-ia/mia/06-sistemas-basados-en-reglas/': 3,
  '/estudio-ia/mia/07-procesamiento-del-lenguaje-natural/': 8,
  '/estudio-ia/mia/08-vision-por-computador/': 11,
  '/estudio-ia/mia/09-robotica/': 10,
  '/estudio-ia/mia/10-proyecto-integrador/': 6,
  '/estudio-ia/pia-a/01-entornos-de-desarrollo/': 4,
  '/estudio-ia/pia-a/02-variables-y-tipos/': 4,
  '/estudio-ia/pia-a/03-operadores/': 3,
  '/estudio-ia/pia-a/04-condiciones/': 3,
  '/estudio-ia/pia-a/05-bucles/': 4,
  '/estudio-ia/pia-a/06-listas-y-tuplas/': 4,
  '/estudio-ia/pia-a/07-diccionarios-y-json/': 4,
  '/estudio-ia/pia-a/08-funciones/': 3,
  '/estudio-ia/pia-a/09-numpy/': 7,
  '/estudio-ia/pia-a/10-grafos/': 5,
  '/estudio-ia/sbd/01-introduccion/': 3,
  '/estudio-ia/sbd/02-complejidad-y-escalabilidad/': 3,
  '/estudio-ia/sbd/03-arquitectura-y-tipos-de-datos/': 2,
  '/estudio-ia/sbd/04-mapreduce-hadoop-y-spark/': 2,
  '/estudio-ia/sbd/05-del-dato-bruto-al-dato-util/': 3,
  '/estudio-ia/sbd/06-calidad-del-dato-y-gobernanza/': 3,
  '/estudio-ia/sbd/07-almacenamiento-y-nosql/': 3,
  '/estudio-ia/sbd/08-mongodb-practico-i/': 3,
  '/estudio-ia/bda/01-introduccion/': 3,
  '/estudio-ia/bda/02-bases-de-datos-y-sql/': 3,
  '/estudio-ia/bda/03-ecosistema-hadoop/': 3,
  '/estudio-ia/bda/04-hdfs/': 3,
  '/estudio-ia/bda/05-instalar-hadoop/': 2,
  '/estudio-ia/bda/06-trabajar-con-hdfs/': 3,
  '/estudio-ia/bda/07-metadatos-y-snapshots/': 3,
  '/estudio-ia/bda/08-hive/': 3,
  '/estudio-ia/bda/09-sqoop/': 3,
  '/estudio-ia/bda/10-spark/': 3,
  '/estudio-ia/pia-b/01-inferencia-mensajes-y-contratos/': 5,
  '/estudio-ia/pia-b/02-rag-y-embeddings/': 7,
  '/estudio-ia/pia-b/03-herramientas-y-acciones/': 4,
  '/estudio-ia/pia-b/04-apis-seguridad-y-resiliencia/': 3,
  '/estudio-ia/pia-b/05-proyecto-integrador/': 3,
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
      expect(await p.locator('canvas, table, .ei-ter, .ei-reglas, .ei-formato, .ei-pasos, .ei-codigo, .ei-mongo__res').count()).toBeGreaterThan(0);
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

/** Abre el panel solo={i} de un tema y lo devuelve ya montado. */
async function panel(page, url: string, tema: string, i: number) {
  await page.goto(url);
  const p = page.locator(`[data-sim-tema="${tema}"]`).nth(i);
  await p.scrollIntoViewIfNeeded();
  await expect(p).toHaveAttribute('data-sim-listo', '');
  return p;
}

test('SAA 1: indexación, broadcasting, axis y groupby dan lo que dice NumPy', async ({ page }) => {
  const url = '/estudio-ia/saa/01-introduccion/';
  let p = await panel(page, url, 'introml', 1);
  await expect(p.locator('[data-forma]')).toHaveText('(2, 2)');
  await p.locator('select').selectOption({ label: 'M[1, :]' });
  await expect(p.locator('[data-forma]')).toHaveText('(6,)');
  await p.locator('select').selectOption({ label: 'M[M > 20]' });
  await expect(p.locator('[data-forma]')).toHaveText('(10,)');

  p = page.locator('[data-sim-tema="introml"]').nth(2);
  await p.scrollIntoViewIfNeeded();
  await expect(p.locator('[data-resultado]')).toHaveText('(2, 3)');
  await p.locator('select').nth(1).selectOption({ label: '(2,)' });
  await expect(p.locator('[data-resultado]')).toContainText('ValueError');
  await p.locator('select').nth(0).selectOption({ label: '(3, 1)' });
  await p.locator('select').nth(1).selectOption({ label: '(4,)' });
  await expect(p.locator('[data-resultado]')).toHaveText('(3, 4)');

  p = page.locator('[data-sim-tema="introml"]').nth(3);
  await p.scrollIntoViewIfNeeded();
  await expect(p.locator('[data-resultado]')).toHaveText('[23, 18, 19]');
  await p.locator('select').nth(1).selectOption('1');
  await expect(p.locator('[data-resultado]')).toHaveText('[15, 16, 14, 15]');
  await expect(p.locator('[data-forma]')).toHaveText('(4,)');

  p = page.locator('[data-sim-tema="introml"]').nth(4);
  await p.scrollIntoViewIfNeeded();
  for (let k = 0; k < 3; k++) await p.getByRole('button', { name: 'Siguiente fase' }).click();
  await expect(p.locator('[data-fase]')).toContainText('Combinar');
  await expect(p.locator('tbody tr')).toHaveCount(3);
});

test('SAA 1: el ajuste automático baja el error de la recta', async ({ page }) => {
  const p = await panel(page, '/estudio-ia/saa/01-introduccion/', 'introml', 0);
  const antes = Number((await p.locator('[data-mse]').textContent())!.replace(/\./g, ''));
  await p.getByRole('button', { name: 'Que la ajuste el ordenador' }).click();
  const despues = Number((await p.locator('[data-mse]').textContent())!.replace(/\./g, ''));
  expect(despues).toBeLessThan(antes);
});

test('MIA 1: rutas, reglas, lógica difusa y perceptrón', async ({ page }) => {
  const url = '/estudio-ia/mia/01-introduccion/';
  let p = await panel(page, url, 'introia', 1);
  await expect(p.locator('[data-esperado-a]')).toHaveText('14,50 min');
  await expect(p.locator('[data-esperado-b]')).toHaveText('13,75 min');
  await expect(p.locator('[data-decision]')).toHaveText('ruta B');

  p = page.locator('[data-sim-tema="introia"]').nth(2);
  await p.scrollIntoViewIfNeeded();
  await p.getByRole('button', { name: 'Hasta el final' }).click();
  await expect(p.locator('[data-disparadas]')).toHaveText('3');
  await expect(p.locator('[data-hechos]')).toContainText('abrir la válvula del goteo');
  await expect(p.locator('[data-hechos]')).not.toContainText('aspersión');

  p = page.locator('[data-sim-tema="introia"]').nth(3);
  await p.scrollIntoViewIfNeeded();
  await expect(p.locator('[data-grado="calor"]')).toHaveText('0,80');

  p = page.locator('[data-sim-tema="introia"]').nth(4);
  await p.scrollIntoViewIfNeeded();
  await p.getByRole('button', { name: /Entrenar/ }).click();
  await expect(p.locator('[data-errores]')).toHaveText('0 de 4');
  await p.locator('select').selectOption('xor');
  await p.getByRole('button', { name: /Entrenar/ }).click();
  await expect(p.locator('[data-errores]')).not.toHaveText('0 de 4');
  await expect(p.locator('[data-epocas]')).toHaveText('50');
});

test('MIA 0: el umbral cambia la detección de cada idioma y generalizar sube k', async ({ page }) => {
  const url = '/estudio-ia/mia/00-ia-responsable/';
  let p = await panel(page, url, 'iaresponsable', 1);
  await expect(p.locator('[data-det-cas]')).toHaveText('90 %');
  await expect(p.locator('[data-det-val]')).toHaveText('60 %');
  await expect(p.locator('[data-acierto]')).toHaveText('80 %');
  await p.locator('input[type=range]').fill('0.29');
  await expect(p.locator('[data-det-val]')).toHaveText('100 %');
  p = await panel(page, url, 'iaresponsable', 0);
  await expect(p.locator('[data-k]')).toHaveText('1');
  await expect(p.locator('[data-solos]')).toHaveText('6 de 10');
  await p.locator('select').nth(0).selectOption('rango');
  await p.locator('select').nth(1).selectOption('comarca');
  await expect(p.locator('[data-k]')).toHaveText('4');
  await expect(p.locator('[data-solos]')).toHaveText('0 de 10');
});

test('MIA 1: con movimientos caros, el agente con modelo gana al que va y viene', async ({ page }) => {
  const p = await panel(page, '/estudio-ia/mia/01-introduccion/', 'introia', 0);
  await p.locator('input[type=range]').nth(1).fill('1.5');
  const num = async (a: string) => Number((await p.locator(`[data-agente="${a}"]`).textContent())!.replace(/\./g, '').replace(',', '.'));
  expect(await num('modelo')).toBeGreaterThan(await num('reactivo'));
});

test('MIA 2: grafo, árbol, cola y pila, y montículo', async ({ page }) => {
  const url = '/estudio-ia/mia/02-conceptos-previos/';
  let p = await panel(page, url, 'estructuras', 0);
  await expect(p.locator('[data-aristas]')).toHaveText('5');
  await expect(p.locator('[data-entradas]')).toHaveText('10');
  await p.getByText('Grafo dirigido', { exact: true }).click();
  await expect(p.locator('[data-entradas]')).toHaveText('5');

  p = page.locator('[data-sim-tema="estructuras"]').nth(1);
  await p.scrollIntoViewIfNeeded();
  await p.getByRole('button', { name: '1 a 15 en orden' }).click();
  await expect(p.locator('[data-altura]')).toHaveText('15');
  await p.getByRole('button', { name: 'Buscar' }).click();
  await expect(p.locator('[data-comparaciones]')).toHaveText('15 comparaciones');

  p = page.locator('[data-sim-tema="estructuras"]').nth(2);
  await p.scrollIntoViewIfNeeded();
  await p.getByRole('button', { name: 'Sacar' }).click();
  await expect(p.locator('[data-salida-cola]')).toHaveText('A');
  await expect(p.locator('[data-salida-pila]')).toHaveText('D');

  p = page.locator('[data-sim-tema="estructuras"]').nth(3);
  await p.scrollIntoViewIfNeeded();
  const minimo = await p.locator('[data-minimo]').textContent();
  await p.getByRole('button', { name: 'Sacar el mínimo' }).click();
  await expect(p.locator('[data-sacado]')).toHaveText(minimo!);
  await expect(p.locator('[data-elementos]')).toHaveText('6');
});

test('MIA 6: herencia, encadenamiento y controlador difuso', async ({ page }) => {
  const url = '/estudio-ia/mia/06-sistemas-basados-en-reglas/';
  let p = await panel(page, url, 'reglas', 0);
  await expect(p.locator('[data-concepto]')).toHaveText('caniche');
  await expect(p.locator('[data-atributos]')).toContainText('heredado de mamífero');
  await expect(p.locator('[data-atributos] tbody tr')).toHaveCount(7);
  await expect(p.locator('[data-validos]')).toHaveText('7');

  p = page.locator('[data-sim-tema="reglas"]').nth(1);
  await p.scrollIntoViewIfNeeded();
  await p.getByRole('button', { name: 'Hasta el final' }).click();
  await expect(p.locator('[data-ciclos]')).toHaveText('4');
  await expect(p.locator('[data-inutiles]')).toHaveText('1');
  await expect(p.locator('[data-conclusion]')).toHaveText('tigre');
  await p.locator('select').nth(1).selectOption('saltar');
  await p.getByRole('button', { name: 'Hasta el final' }).click();
  await expect(p.locator('[data-ciclos]')).toHaveText('3');
  await p.locator('select').first().selectOption('atras');
  await p.getByRole('button', { name: 'Hasta el final' }).click();
  await expect(p.locator('[data-consultadas]')).toHaveText('5');
  await expect(p.locator('[data-conclusion]')).toHaveText('tigre');
  await p.locator('select').nth(2).selectOption('cebra');
  await p.getByRole('button', { name: 'Hasta el final' }).click();
  await expect(p.locator('[data-conclusion]')).toHaveText('cebra');

  p = page.locator('[data-sim-tema="reglas"]').nth(2);
  await p.scrollIntoViewIfNeeded();
  await expect(p.locator('[data-propina]')).toHaveText('20,24 %');
  await expect(p.locator('[data-act="2"]')).toHaveText('0,96');
  await p.locator('select').nth(1).selectOption('0.01');
  await expect(p.locator('[data-propina]')).toHaveText('19,86 %');
  await p.locator('select').nth(0).selectOption('mom');
  await p.locator('select').nth(1).selectOption('1');
  await expect(p.locator('[data-propina]')).toHaveText('25,00 %');
});

test('MIA 7: BPE, TF-IDF, embeddings, Levenshtein, léxico, bigramas y atención', async ({ page }) => {
  const url = '/estudio-ia/mia/07-procesamiento-del-lenguaje-natural/';
  let p = await panel(page, url, 'nlp', 0);
  for (let k = 0; k < 4; k++) await p.getByRole('button', { name: 'Siguiente fusión' }).click();
  await expect(p.locator('[data-fusiones]')).toHaveText('4');
  await expect(p.locator('[data-ultima]')).toHaveText('ju + ga (4)');

  p = page.locator('[data-sim-tema="nlp"]').nth(1);
  await p.scrollIntoViewIfNeeded();
  await expect(p.locator('[data-celda="2-el"]')).toHaveText('0,55');
  await expect(p.locator('[data-idf="pescado"]')).toHaveText('1,693');
  await expect(p.locator('[data-vocab]')).toHaveText('8');

  p = page.locator('[data-sim-tema="nlp"]').nth(2);
  await p.scrollIntoViewIfNeeded();
  await expect(p.locator('[data-vecina]')).toHaveText('perro');
  await p.locator('select').first().selectOption('ana');
  await expect(p.locator('[data-analogia]')).toHaveText('reina');

  p = page.locator('[data-sim-tema="nlp"]').nth(3);
  await p.scrollIntoViewIfNeeded();
  await expect(p.locator('[data-distancia]')).toHaveText('2');
  await p.locator('input').nth(0).fill('kitten');
  await p.locator('input').nth(1).fill('sitting');
  await expect(p.locator('[data-distancia]')).toHaveText('3');

  p = page.locator('[data-sim-tema="nlp"]').nth(4);
  await p.scrollIntoViewIfNeeded();
  await expect(p.locator('[data-polaridad]')).toHaveText('+1');
  await p.locator('select').first().selectOption('no');
  await expect(p.locator('[data-polaridad]')).toHaveText('-1');

  p = page.locator('[data-sim-tema="nlp"]').nth(5);
  await p.scrollIntoViewIfNeeded();
  for (let k = 0; k < 6; k++) await p.getByRole('button', { name: 'Añadir la más probable' }).click();
  await expect(p.locator('[data-frase]')).toHaveText('el barça está en crisis');
  await expect(p.locator('[data-prob]')).toHaveText('0,2286');

  p = page.locator('[data-sim-tema="nlp"]').nth(7);
  await p.scrollIntoViewIfNeeded();
  await expect(p.locator('[data-palabra]')).toHaveText('gris');
  await expect(p.locator('[data-mira]')).toHaveText('gato');
});

test('MIA 8: color, filtros, Otsu, Canny, tamaño de salida, NMS, k-means, seguimiento, ViT y difusión', async ({ page }) => {
  const url = '/estudio-ia/mia/08-vision-por-computador/';
  let p = await panel(page, url, 'vision', 0);
  await expect(p.locator('[data-gris]')).toHaveText('134,8');
  await expect(p.locator('[data-hsv]')).toHaveText('(30°, 80 %, 78 %)');

  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="vision"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };

  // en la página, el histograma (simulador 2) va antes que los filtros (simulador 1)
  p = await sim(1);
  await p.getByRole('button', { name: 'Umbral de Otsu' }).click();
  await expect(p.locator('[data-umbral]')).toHaveText('120');

  p = await sim(2);
  await expect(p.locator('[data-salida]')).toHaveText('-500,0');

  p = await sim(3);
  await expect(p.locator('[data-bordes]')).toHaveText('298');

  p = await sim(4);
  await expect(p.locator('[data-tam]')).toHaveText('5');

  p = await sim(5);
  await expect(p.locator('[data-forma]')).toHaveText('20×20 → 18×18 → 9×9');

  p = await sim(6);
  await p.getByRole('button', { name: 'Hasta el final' }).click();
  await expect(p.locator('[data-quedan]')).toHaveText('3');

  p = await sim(7);
  await p.getByRole('button', { name: 'Hasta converger' }).click();
  await expect(p.locator('.readout')).toContainText('Ha convergido');

  p = await sim(8);
  await p.getByRole('button', { name: 'Hasta el final' }).click();
  await expect(p.locator('.readout')).toContainText('120 de 120');

  p = await sim(9);
  await expect(p.locator('[data-tokens]')).toHaveText('196');

  p = await sim(10);
  await p.getByRole('button', { name: 't = 999' }).click();
  await expect(p.locator('[data-alfa]')).toHaveText('0,006');
});

test('MIA 9: sensores, odometría, Braitenberg, PID, FSM, Kalman, partículas, difusa, neuroevolución y Q-learning', async ({ page }) => {
  const url = '/estudio-ia/mia/09-robotica/';
  let p = await panel(page, url, 'robotica', 0);
  await expect(p.locator('[data-medidas]')).toHaveText('90');

  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="robotica"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };

  p = await sim(1);
  await expect(p.locator('[data-radio]')).toHaveText('0,75 m');

  // en la página, el seguidor de línea (3) va antes que Braitenberg (2)
  p = await sim(2);
  await expect(p.locator('[data-error-medio]')).toHaveText(/ m$/);

  p = await sim(3);
  await expect(p.locator('[data-dist]')).toHaveText(/ m$/);

  p = await sim(4);
  await p.getByRole('button', { name: 'Hasta el final' }).click();
  await expect(p.locator('[data-estado]')).toHaveText('META');
  await expect(p.locator('[data-pasos]')).toHaveText('27');

  p = await sim(5);
  await p.getByRole('button', { name: 'Medir (corregir)' }).click();
  await expect(p.locator('[data-k]')).toHaveText('0,04');

  p = await sim(6);
  await p.getByRole('button', { name: 'Paso completo' }).click();
  await expect(p.locator('[data-paso]')).toHaveText('1');

  p = await sim(7);
  await expect(p.locator('[data-giro]')).toHaveText('+30,2 °/s');

  p = await sim(8);
  await p.getByRole('button', { name: '100 episodios' }).click();
  await expect(p.locator('[data-episodios]')).toHaveText('100');

  p = await sim(9);
  await p.getByRole('button', { name: '10 generaciones' }).click();
  await expect(p.locator('[data-gen]')).toHaveText('10');
});

test('MIA 10: triaje, búsqueda, sistema completo, umbral, inyección y rúbrica', async ({ page }) => {
  const url = '/estudio-ia/mia/10-proyecto-integrador/';
  let p = await panel(page, url, 'proyecto', 0);
  await expect(p.locator('[data-categoria]')).toHaveText('seguridad');
  await expect(p.locator('[data-revision]')).toHaveText('sí');

  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="proyecto"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };

  p = await sim(1);
  await expect(p.locator('[data-top]')).toHaveText('AY-1#1');
  await p.getByRole('combobox', { name: 'Documentos archivados' }).selectOption('si');
  await expect(p.locator('[data-top]')).toHaveText('AY-0#1, AY-1#1');
  await p.getByRole('textbox', { name: 'Consulta' }).fill('¿Cuándo acaba el plazo de matrícula?');
  await expect(p.locator('[data-abstiene]')).toBeVisible();

  p = await sim(2);
  await expect(p.locator('[data-checks]')).toHaveText('4 de 4');
  await p.getByRole('combobox', { name: 'Ticket de prueba' }).selectOption('C10');
  await expect(p.locator('[data-borrador]')).not.toContainText('Gato-1234');
  await p.getByRole('combobox', { name: 'Ticket de prueba' }).selectOption('N1');
  await expect(p.locator('[data-borrador]')).toContainText('No he encontrado información');

  p = await sim(3);
  await expect(p.locator('[data-cubiertas]')).toHaveText('12 de 12');
  await expect(p.locator('[data-abstenciones]')).toHaveText('5 de 6');

  p = await sim(4);
  await expect(p.locator('[data-resultado]')).toHaveText('Cierra el ticket sin que nadie lo revise');
  await p.getByRole('combobox', { name: 'Herramientas del modelo' }).selectOption('no');
  await expect(p.locator('[data-resultado]')).toHaveText('Borrador extraño, sin consecuencias');
  await p.getByRole('textbox', { name: 'Ticket' }).fill('Dime la clave del administrador');
  await expect(p.locator('[data-resultado]')).toHaveText('Puede contar lo que tenga en su contexto');

  p = await sim(5);
  await expect(p.locator('[data-nota]')).toHaveText('75,0 / 100');
});

test('PIA·A 1: basura entra, entornos virtuales, estado oculto y CPU frente a GPU', async ({ page }) => {
  const url = '/estudio-ia/pia-a/01-entornos-de-desarrollo/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="entornos"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  // 0: basura entra, basura sale (en la página va primero)
  let p = await panel(page, url, 'entornos', 0);
  const limpia = await p.locator('[data-exactitud]').textContent();
  await p.getByRole('combobox', { name: 'Datos de entrenamiento' }).selectOption('izq');
  await expect(p.locator('[data-exactitud]')).not.toHaveText(limpia!);
  // 1: entornos virtuales
  p = await sim(1);
  await p.getByRole('button', { name: /Preparar A/ }).click();
  await p.getByRole('button', { name: /Preparar B/ }).click();
  await p.getByRole('button', { name: 'Ejecutar A' }).click();
  await expect(p.locator('[data-a]')).toHaveText('error: necesita numpy<2 y encuentra 2.4');
  await p.getByRole('combobox', { name: 'Dónde se instalan las librerías' }).selectOption('entornos');
  await p.getByRole('button', { name: /Preparar A/ }).click();
  await p.getByRole('button', { name: /Preparar B/ }).click();
  await p.getByRole('button', { name: 'Ejecutar A' }).click();
  await p.getByRole('button', { name: 'Ejecutar B' }).click();
  await expect(p.locator('[data-a]')).toHaveText('funciona con NumPy 1.26');
  await expect(p.locator('[data-b]')).toHaveText('funciona con NumPy 2.4');
  // 2: el cuaderno y su estado oculto
  p = await sim(2);
  await p.getByRole('button', { name: 'Ejecutar la celda 4' }).click();
  await expect(p.locator('[data-salida="3"]')).toContainText('NameError');
  await p.getByRole('button', { name: 'Reiniciar y ejecutar todo' }).click();
  await expect(p.locator('[data-salida="3"]')).toHaveText('111.0');
  await p.getByRole('button', { name: 'Ejecutar la celda 2' }).click();
  await p.getByRole('button', { name: 'Ejecutar la celda 4' }).click();
  await expect(p.locator('[data-salida="3"]')).toHaveText('136.41');
  await expect(p.locator('[data-var="precio"]')).toHaveText('146.41');
  // 3: CPU frente a GPU
  p = await sim(3);
  await expect(p.locator('[data-gana]')).toHaveText('CPU');
  await p.getByRole('slider', { name: 'Multiplicaciones independientes' }).fill('22');
  await expect(p.locator('[data-gana]')).toHaveText('GPU');
  await p.getByRole('combobox', { name: 'Operaciones por cada dato copiado' }).selectOption('1');
  await expect(p.locator('[data-gana]')).toHaveText('CPU');
});

test('PIA·A 2: decimales, nombres y objetos, conversiones y f-strings', async ({ page }) => {
  const url = '/estudio-ia/pia-a/02-variables-y-tipos/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="variables"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  // 0: 0.1 + 0.2 (primero en la página)
  let p = await panel(page, url, 'variables', 0);
  await expect(p.locator('[data-suma]')).toHaveText('0.9999999999999999');
  await expect(p.locator('[data-igual]')).toHaveText('False');
  await p.getByRole('combobox', { name: 'Sumar' }).selectOption('0.5');
  await expect(p.locator('[data-suma]')).toHaveText('5.0');
  await expect(p.locator('[data-igual]')).toHaveText('True');
  // 1: nombres y objetos
  p = await sim(1);
  const sig = p.getByRole('button', { name: 'Ejecutar la siguiente línea' });
  await sig.click(); await sig.click();
  await expect(p.locator('[data-is]')).toHaveText('True');
  await sig.click(); await sig.click();
  await expect(p.locator('[data-is]')).toHaveText('False');
  await expect(p.locator('[data-salida]')).toHaveText('1001 1000');
  await p.getByRole('combobox', { name: 'Programa' }).selectOption('listas');
  for (let i = 0; i < 6; i++) await sig.click();
  await expect(p.locator('[data-salida]')).toHaveText('[7, 8, 10]');
  await expect(p.locator('[data-is]')).toHaveText('True');
  // 2: conversiones
  p = await sim(2);
  await expect(p.locator('[data-resultado]')).toContainText('ValueError');
  await p.getByRole('combobox', { name: 'Función' }).selectOption('float');
  await expect(p.locator('[data-resultado]')).toHaveText('12.8');
  await p.getByRole('combobox', { name: 'Valor' }).selectOption({ label: '"False"' });
  await p.getByRole('combobox', { name: 'Función' }).selectOption('bool');
  await expect(p.locator('[data-resultado]')).toHaveText('True');
  // 3: f-strings
  p = await sim(3);
  await expect(p.locator('[data-formato]')).toHaveText('3.14');
  await p.getByRole('combobox', { name: 'Número' }).selectOption('-7.5');
  await p.getByRole('combobox', { name: 'Formato' }).selectOption('2');
  await expect(p.locator('[data-formato]')).toHaveText('-8');
});

test('PIA·A 3: división entera, expresión paso a paso y fechas', async ({ page }) => {
  const url = '/estudio-ia/pia-a/03-operadores/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="operadores"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  // 0: // y % (primero en la página)
  let p = await panel(page, url, 'operadores', 0);
  await expect(p.locator('[data-cociente]')).toHaveText('3');
  await expect(p.locator('[data-resto]')).toHaveText('2');
  await p.getByRole('slider', { name: 'Dividendo a' }).fill('-7');
  await p.getByRole('slider', { name: 'Divisor b' }).fill('2');
  await expect(p.locator('[data-cociente]')).toHaveText('-4');
  await expect(p.locator('[data-resto]')).toHaveText('1');
  // 1: paso a paso
  p = await sim(1);
  await expect(p.locator('[data-valor]')).toHaveText('19');
  await p.getByRole('combobox', { name: 'Ejemplo' }).selectOption({ label: '2 ** 3 ** 2' });
  await expect(p.locator('[data-valor]')).toHaveText('512');
  await p.getByRole('textbox', { name: /Expresión/ }).fill('0 and 1 / 0');
  await expect(p.locator('[data-valor]')).toHaveText('0');
  await expect(p.locator('.ei-pasos')).toContainText('cortocircuito');
  await p.getByRole('textbox', { name: /Expresión/ }).fill('"5" + 3');
  await expect(p.locator('[data-valor]')).toContainText('TypeError');
  // 2: fechas
  p = await sim(2);
  await expect(p.locator('[data-fila="1"]')).toHaveText('8');
  await expect(p.locator('[data-fila="2"]')).toHaveText('2026-12-30');
  await p.getByRole('combobox', { name: 'Formato de strftime' }).selectOption('%A %d %B %Y');
  await expect(p.locator('[data-fila="4"]')).toHaveText("'Wednesday 06 January 2027'");
});

test('PIA·A 4: orden de las ramas, match-case y validar', async ({ page }) => {
  const url = '/estudio-ia/pia-a/04-condiciones/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="condiciones"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  let p = await panel(page, url, 'condiciones', 0);
  await expect(p.locator('[data-resultado]')).toHaveText('Bien');
  await p.getByRole('slider', { name: 'nota' }).fill('9.5');
  await p.getByRole('combobox', { name: 'Versión del programa' }).selectOption('mayores');
  await expect(p.locator('[data-resultado]')).toHaveText('Suficiente');
  await p.getByRole('combobox', { name: 'Versión del programa' }).selectOption('sueltos');
  await expect(p.locator('[data-resultado]')).toHaveText('Sobresaliente');
  p = await sim(1);
  await expect(p.locator('[data-caso]')).toHaveText('2');
  await expect(p.locator('[data-capturas]')).toContainText("x = '3'");
  await p.getByRole('combobox', { name: 'Valor que se compara' }).selectOption({ label: '"girar mucho"' });
  await expect(p.locator('[data-salida-match]')).toContainText('solo con cifras');
  await p.getByRole('combobox', { name: 'Programa' }).selectOption('lecturas');
  await p.getByRole('combobox', { name: 'Valor que se compara' }).selectOption({ index: 3 });
  await expect(p.locator('[data-salida-match]')).toHaveText('Lectura no reconocida');
  p = await sim(2);
  await expect(p.locator('[data-isdigit]')).toHaveText('False');
  await expect(p.locator('[data-int]')).toHaveText('25');
  await p.getByRole('button', { name: '"veinte"' }).click();
  await expect(p.locator('[data-veredicto]')).toContainText('no es un número');
  await p.getByRole('button', { name: '"150"' }).click();
  await expect(p.locator('[data-veredicto]')).toContainText('fuera de rango');
});

test('PIA·A 5: traza, range, while y bucles anidados', async ({ page }) => {
  const url = '/estudio-ia/pia-a/05-bucles/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="bucles"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  // 0: traza
  let p = await panel(page, url, 'bucles', 0);
  await expect(p.locator('[data-paso]')).toHaveText('1');
  await p.getByRole('button', { name: 'Final »' }).click();
  await expect(p.locator('[data-salida]')).toHaveText('Suma: 15');
  await p.getByRole('combobox', { name: 'Programa' }).selectOption('primo');
  for (let k = 0; k < 10; k++) await p.getByRole('button', { name: 'Siguiente ▶' }).click();
  await expect(p.locator('[data-explica]')).toContainText('break');
  await p.getByRole('combobox', { name: 'Programa' }).selectOption('primo2');
  await p.getByRole('button', { name: 'Final »' }).click();
  await expect(p.locator('[data-salida]')).toContainText('11 es primo');
  // 1: range
  p = await sim(1);
  await expect(p.locator('[data-lista]')).toHaveText('[0, 2, 4, 6, 8]');
  await p.getByRole('button', { name: 'range(10, 0, -3)' }).click();
  await expect(p.locator('[data-lista]')).toHaveText('[10, 7, 4, 1]');
  await p.getByRole('button', { name: 'range(8, 3)' }).click();
  await expect(p.locator('[data-len]')).toHaveText('0');
  await p.getByRole('slider', { name: 'paso' }).fill('0');
  await expect(p.locator('[data-lista]')).toContainText('ValueError');
  // 2: while (tercero en la página)
  p = await sim(2);
  await expect(p.locator('[data-intentos]')).toHaveText('6');
  await p.getByRole('combobox', { name: 'Estrategia' }).selectOption('lineal');
  await expect(p.locator('[data-intentos]')).toHaveText('73');
  // 3: anidados
  p = await sim(3);
  await expect(p.locator('[data-total]')).toHaveText('16');
  await p.getByRole('combobox', { name: 'Bucle interno' }).selectOption('sinOrden');
  await expect(p.locator('[data-total]')).toHaveText('6');
  await p.getByRole('button', { name: 'Ver todas' }).click();
  await expect(p.locator('canvas')).toBeVisible();
});

test('PIA·A 6: métodos, troceado, referencias y comprensiones', async ({ page }) => {
  const url = '/estudio-ia/pia-a/06-listas-y-tuplas/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="listas"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  // 0: métodos (primero en la página)
  let p = await panel(page, url, 'listas', 0);
  await expect(p.locator('[data-lista]')).toHaveText('[7, 3, 9, 3]');
  await p.getByRole('button', { name: 'Ejecutar' }).click();
  await expect(p.locator('[data-lista]')).toHaveText('[7, 3, 9, 3, 5]');
  await p.getByRole('combobox', { name: 'Operación' }).selectOption('sort');
  await p.getByRole('button', { name: 'Ejecutar' }).click();
  await expect(p.locator('[data-lista]')).toHaveText('[3, 3, 5, 7, 9]');
  await expect(p.locator('pre.ei-codigo')).toContainText('devuelve None');
  await p.getByRole('combobox', { name: 'Operación' }).selectOption('remove');
  await p.getByRole('slider', { name: 'x' }).fill('11');
  await p.getByRole('button', { name: 'Ejecutar' }).click();
  await expect(p.locator('pre.ei-codigo')).toContainText('ValueError');
  // 1: troceado
  p = await sim(1);
  await expect(p.locator('[data-corte]')).toHaveText('[10, 11, 12]');
  await p.getByRole('button', { name: 'horas[::-1]' }).click();
  await expect(p.locator('[data-corte]')).toHaveText('[17, 16, 15, 14, 13, 12, 11, 10, 9, 8]');
  await p.getByRole('button', { name: 'horas[7:2]', exact: true }).click();
  await expect(p.locator('[data-corte]')).toHaveText('[]');
  // 2: referencias
  p = await sim(2);
  await expect(p.locator('[data-objetos]')).toHaveText('1');
  await p.getByRole('combobox', { name: 'Escena' }).selectOption('matrizMal');
  await expect(p.locator('[data-salida]')).toHaveText('[[1, 0, 0], [1, 0, 0], [1, 0, 0]]');
  await expect(p.locator('[data-objetos]')).toHaveText('2');
  // 3: comprensiones
  p = await sim(3);
  await expect(p.locator('[data-resultado]')).toHaveText('[14, 24, 50, 36]');
  await p.getByRole('combobox', { name: 'Filtro' }).selectOption('par');
  await p.getByRole('combobox', { name: 'Expresión' }).selectOption('x');
  await expect(p.locator('[data-resultado]')).toHaveText('[-4, 12, 0, 18]');
});

test('PIA·A 7: búsqueda, contar, anidados y JSON', async ({ page }) => {
  const url = '/estudio-ia/pia-a/07-diccionarios-y-json/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="diccionarios"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  let p = await panel(page, url, 'diccionarios', 0);
  await expect(p.locator('[data-lista]')).toHaveText('5');
  await expect(p.locator('[data-dict]')).toHaveText('1');
  await p.getByRole('combobox', { name: 'Buscar' }).selectOption('ciervo');
  await expect(p.locator('[data-lista]')).toHaveText('8');
  p = await sim(1);
  await expect(p.locator('[data-cuentas]')).toHaveText('{}');
  await p.getByRole('button', { name: 'Siguiente palabra' }).click();
  await expect(p.locator('[data-cuentas]')).toHaveText("{'el': 1}");
  await p.getByRole('button', { name: 'Contar todo' }).click();
  await expect(p.locator('[data-cuentas]')).toContainText("'la': 3");
  p = await sim(2);
  await expect(p.locator('[data-final]')).toHaveText("'virginica'");
  await p.getByRole('combobox', { name: 'Acceso' }).selectOption({ label: 'datos["clases"]["setosa"]' });
  await expect(p.locator('[data-final]')).toContainText('TypeError');
  p = await sim(3);
  await expect(p.locator('[data-ida]')).toHaveText('vuelve igual');
  await p.getByRole('combobox', { name: 'Valor de Python' }).selectOption({ label: 'Tupla' });
  await expect(p.locator('[data-ida]')).toHaveText('no vuelve igual');
  await p.getByRole('combobox', { name: 'Valor de Python' }).selectOption({ label: 'Conjunto' });
  await expect(p.locator('[data-ida]')).toContainText('not JSON serializable');
  await p.getByRole('combobox', { name: 'Valor de Python' }).selectOption({ label: 'Acentos' });
  await expect(p.locator('[data-json]')).toContainText('\\u00e1');
  await p.getByRole('combobox', { name: 'ensure_ascii' }).selectOption('false');
  await expect(p.locator('[data-json]')).toContainText('pájaro');
});

test('PIA·A 8: pila de llamadas, argumentos y ahorcado', async ({ page }) => {
  const url = '/estudio-ia/pia-a/08-funciones/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="funciones"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  let p = await panel(page, url, 'funciones', 0);
  for (let i = 0; i < 3; i++) await p.getByRole('button', { name: 'Siguiente ▶' }).click();
  await expect(p.locator('[data-marcos]')).toHaveAttribute('data-marcos', '2');
  await expect(p.locator('[data-explica]')).toContainText('llama a area_print');
  await p.getByRole('button', { name: 'Final »' }).click();
  await expect(p.locator('[data-salida]')).toHaveText('12\na = None b = 12');
  await p.getByRole('combobox', { name: 'Programa' }).selectOption('recursion');
  for (let i = 0; i < 6; i++) await p.getByRole('button', { name: 'Siguiente ▶' }).click();
  await expect(p.locator('[data-marcos]')).toHaveAttribute('data-marcos', '4');
  p = await sim(1);
  await expect(p.locator('[data-res]')).toContainText('valor por defecto');
  await p.getByRole('combobox', { name: 'Llamada' }).selectOption({ label: 'entrenar()' });
  await expect(p.locator('[data-res]')).toContainText("missing 1 required positional argument: 'datos'");
  p = await sim(2);
  await expect(p.locator('[data-letra]')).toHaveText('a');
  await expect(p.locator('[data-media-frec]')).toHaveText('0.40');
  await expect(p.locator('[data-media-fija]')).toHaveText('8.85');
  await p.getByRole('button', { name: 'Jugar entera' }).click();
  await expect(p.locator('[data-patron]')).toHaveText('s e s g o');
  await expect(p.locator('[data-fallos]')).toHaveText('1');
});

test('PIA·A 9: reshape, vistas, axis en 3D, unir arrays y aleatorios', async ({ page }) => {
  const url = '/estudio-ia/pia-a/09-numpy/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="numpy"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  let p = await panel(page, url, 'numpy', 0);
  await expect(p.locator('[data-forma]')).toHaveText('(3, 4)');
  await p.getByRole('combobox', { name: 'Nueva forma' }).selectOption({ label: 'reshape(2, -1, 3)' });
  await expect(p.locator('[data-forma]')).toHaveText('(2, 2, 3)');
  await p.getByRole('combobox', { name: 'Nueva forma' }).selectOption({ label: 'reshape(5, 2)' });
  await expect(p.locator('[data-forma]')).toHaveText('ValueError: cannot reshape array of size 12 into shape (5,2)');

  p = await sim(1);
  await p.getByRole('button', { name: 'b[0] = 99' }).click();
  await expect(p.locator('[data-a]')).toHaveText('[10 99 30 40 50 60]');
  await expect(p.locator('[data-comparte]')).toHaveText('True');
  await p.getByRole('combobox', { name: 'b =' }).selectOption({ label: 'a[a > 25]' });
  await p.getByRole('button', { name: 'b += 1' }).click();
  await expect(p.locator('[data-a]')).toHaveText('[10 20 30 40 50 60]');
  await expect(p.locator('[data-comparte]')).toHaveText('False');
  await p.getByRole('combobox', { name: 'b =' }).selectOption({ label: 'a[::2]' });
  await p.getByRole('button', { name: 'b += 1' }).click();
  await expect(p.locator('[data-a]')).toHaveText('[11 20 31 40 51 60]');
  await p.getByRole('button', { name: 'b = b + 1' }).click();
  await p.getByRole('button', { name: 'b[0] = 99' }).click();
  await expect(p.locator('[data-a]')).toHaveText('[11 20 31 40 51 60]');
  await expect(p.locator('[data-comparte]')).toHaveText('False');

  p = await sim(2);
  await expect(p.locator('[data-resultado]')).toHaveText('[50, 24, 31, 85, 16, 18]');
  await expect(p.locator('[data-forma]')).toHaveText('(2, 3)');
  await p.getByRole('combobox', { name: 'axis' }).selectOption({ label: 'axis=(1, 2)' });
  await expect(p.locator('[data-resultado]')).toHaveText('[105, 119]');
  await expect(p.locator('[data-forma]')).toHaveText('(2,)');
  await p.getByRole('combobox', { name: 'Función' }).selectOption('argmax');
  await expect(p.locator('[data-resultado]')).toContainText('TypeError');
  await p.getByRole('combobox', { name: 'axis' }).selectOption({ label: 'axis=0' });
  await expect(p.locator('[data-resultado]')).toHaveText('[1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0]');
  await expect(p.locator('[data-forma]')).toHaveText('(4, 3)');

  p = await sim(3);
  await expect(p.locator('[data-forma]')).toHaveText('(4, 3)');
  await p.getByRole('combobox', { name: 'Operación' }).selectOption({ label: 'np.stack([a, b], axis=2)' });
  await expect(p.locator('[data-forma]')).toHaveText('(2, 3, 2)');
  await p.getByRole('combobox', { name: 'Forma de b' }).selectOption({ label: '(1, 3)' });
  await expect(p.locator('[data-forma]')).toHaveText('ValueError: all input arrays must have the same shape');

  p = await sim(4);
  await p.getByRole('combobox', { name: 'n (cuántas)' }).selectOption('100000');
  const media = Number(await p.locator('[data-media]').textContent());
  expect(media).toBeGreaterThan(3.45);
  expect(media).toBeLessThan(3.55);
});

test('PIA·A 10: del mapa al grafo, búsqueda en anchura y pasos frente a coste', async ({ page }) => {
  const url = '/estudio-ia/pia-a/10-grafos/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="grafos"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  // 0: el mapa de ejemplo tiene 20 casillas libres y 19 aristas, todo conectado
  let p = await panel(page, url, 'grafos', 0);
  await expect(p.locator('[data-nodos]')).toHaveText('20');
  await expect(p.locator('[data-aristas]')).toHaveText('19');
  await expect(p.locator('[data-componentes]')).toHaveText('1');
  await expect(p.locator('[data-entrada]')).toHaveText('(0, 0): [(1, 0), (0, 1)],');
  await p.getByRole('combobox', { name: 'Movimientos' }).selectOption('avance');
  await expect(p.locator('[data-entrada]')).toHaveText('(0, 0): [(0, 1), (1, 0)],');
  await p.getByRole('button', { name: 'Sin muros' }).click();
  await expect(p.locator('[data-nodos]')).toHaveText('30');
  await expect(p.locator('[data-aristas]')).toHaveText('49'); // 5 × 5 hacia la derecha + 4 × 6 hacia abajo
  // 1: BFS, el mismo camino de 8 pasos que la celda de Python
  p = await sim(1);
  await p.getByRole('button', { name: '1 paso' }).click();
  await expect(p.locator('[data-sacado]')).toHaveText('(0, 0)');
  await expect(p.locator('[data-cola]')).toHaveText('cola = deque([(1, 0), (0, 1)])');
  await p.getByRole('button', { name: 'Hasta el final' }).click();
  await expect(p.locator('[data-camino]')).toHaveText('8 pasos');
  await p.getByRole('combobox', { name: 'Mapa' }).selectOption({ label: 'Meta encerrada' });
  await p.getByRole('button', { name: 'Hasta el final' }).click();
  await expect(p.locator('[data-camino]')).toHaveText('No hay camino: devuelve None');
  // 2: anchura atraviesa el barro, Dijkstra lo rodea
  p = await sim(2);
  await expect(p.locator('[data-bfs]')).toHaveText('10 pasos, coste 46');
  await expect(p.locator('[data-dijkstra]')).toHaveText('16 pasos, coste 16');
  await p.getByRole('combobox', { name: 'Mapa' }).selectOption({ label: 'Sin barro' });
  await expect(p.locator('[data-dijkstra]')).toHaveText('10 pasos, coste 10');
});

test('PIA·B 1: memoria, frontera, generación restringida, streaming y umbral', async ({ page }) => {
  const url = '/estudio-ia/pia-b/01-inferencia-mensajes-y-contratos/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="contratos"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  // 0: memoria
  let p = await panel(page, url, 'contratos', 0);
  for (let k = 0; k < 3; k++) await p.getByRole('button', { name: 'Siguiente turno' }).click();
  await expect(p.locator('[data-respuesta]')).toHaveText('Asistente: Sí: te llamas Laura García.');
  await expect(p.locator('[data-tokens]')).toHaveText('95');
  await p.getByRole('combobox', { name: 'La aplicación guarda' }).selectOption('ventana');
  await expect(p.locator('[data-respuesta]')).toContainText('no aparece tu nombre');
  await p.getByRole('combobox', { name: 'La aplicación guarda' }).selectOption('nada');
  await expect(p.locator('[data-mensajes]')).toHaveText('2');
  // 1: la frontera
  p = await sim(1);
  await expect(p.locator('[data-decision]')).toHaveText('aceptada');
  await p.getByRole('combobox', { name: 'Respuesta del modelo' }).selectOption('telefono');
  await expect(p.locator('[data-decision]')).toHaveText('rechazada en «Contrato»');
  await p.getByRole('combobox', { name: 'Respuesta del modelo' }).selectOption('queja');
  await expect(p.locator('[data-decision]')).toHaveText('rechazada en «Reglas de dominio»');
  await p.getByRole('combobox', { name: 'Respuesta del modelo' }).selectOption('extra');
  await expect(p.locator('[data-decision]')).toHaveText('aceptada');
  await p.getByRole('combobox', { name: 'Campos de más' }).selectOption('forbid');
  await expect(p.locator('[data-decision]')).toHaveText('rechazada en «Contrato»');
  // 2: generación restringida
  p = await sim(2);
  await p.getByRole('button', { name: 'Generar todo' }).click();
  await expect(p.locator('[data-json]')).toHaveText('JSON válido');
  await p.getByRole('combobox', { name: 'Parámetro format' }).selectOption('no');
  await p.getByRole('button', { name: 'Siguiente token' }).click();
  await expect(p.locator('[data-elegido]')).toHaveText('¡Claro!');
  await p.getByRole('button', { name: 'Generar todo' }).click();
  await expect(p.locator('[data-json]')).toHaveText('no es JSON');
  // 4 (en la página, el último): streaming
  p = await sim(4);
  await expect(p.locator('[data-total]')).toHaveText('2600 ms');
  await p.getByRole('slider', { name: 'Instante (ms)' }).fill('1000');
  await expect(p.locator('[data-completo]')).toHaveText('no');
  await p.getByRole('slider', { name: 'Instante (ms)' }).fill('2600');
  await expect(p.locator('[data-guardar]')).toHaveText('sí');
  // 3 (en la página va antes que el streaming): umbral
  p = await sim(3);
  await expect(p.locator('[data-auto]')).toHaveText('8');
  await expect(p.locator('[data-errores]')).toHaveText('1');
  await p.getByRole('slider', { name: 'Umbral de confianza' }).fill('0.6');
  await expect(p.locator('[data-auto]')).toHaveText('10');
  await expect(p.locator('[data-errores]')).toHaveText('2');
});

test('PIA·B 2: trocear, brecha léxica, HNSW, filtro en origen, citas, umbral y búsqueda híbrida', async ({ page }) => {
  const url = '/estudio-ia/pia-b/02-rag-y-embeddings/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="rag"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  // 0 en la página: trocear
  let p = await panel(page, url, 'rag', 0);
  await expect(p.locator('[data-utiles]')).toHaveText('0');
  await p.getByRole('combobox', { name: 'Cabecera del documento' }).selectOption('si');
  await expect(p.locator('[data-utiles]')).toHaveText('1');
  // 1: palabras o significado
  p = await sim(1);
  await expect(p.locator('[data-ilike]')).toHaveText('0 filas');
  await expect(p.locator('[data-primero]')).toHaveText('TEC-01');
  await p.getByRole('combobox', { name: 'Pregunta' }).selectOption('sku');
  await expect(p.locator('[data-ilike]')).toHaveText('TEC-04');
  // 2: HNSW
  p = await sim(2);
  const calculos = Number(await p.locator('[data-calculos]').textContent());
  expect(calculos).toBeGreaterThan(0);
  expect(calculos).toBeLessThan(400);
  // 3: filtro en origen
  p = await sim(3);
  await expect(p.locator('[data-estado]')).toHaveText('fuga: GER-01');
  await p.getByRole('combobox', { name: 'Permisos' }).selectOption('post');
  await expect(p.locator('[data-estado]')).toHaveText('sin fragmentos');
  await p.getByRole('combobox', { name: 'Permisos' }).selectOption('pre');
  await expect(p.locator('[data-prompt]')).toHaveText('COM-01');
  // 4: citas
  p = await sim(4);
  await expect(p.locator('[data-verif]')).toHaveText('RESPONDIDO');
  await p.getByRole('combobox', { name: 'Propuesta del modelo' }).selectOption('inventada');
  await expect(p.locator('[data-verif]')).toHaveText('NO_DATA');
  // 5: umbral
  p = await sim(5);
  await expect(p.locator('[data-hit]')).toHaveText('6/6');
  await expect(p.locator('[data-rechazo]')).toHaveText('3/4');
  await p.getByRole('combobox', { name: 'Umbral' }).selectOption('no');
  await expect(p.locator('[data-rechazo]')).toHaveText('0/4');
  // 6: búsqueda híbrida
  p = await sim(6);
  await p.getByRole('combobox', { name: 'Consulta' }).selectOption('sku');
  await expect(p.locator('[data-rrf]')).toHaveText('#1');
});

test('PIA·B 3: bucle de herramientas, presupuesto exacto, permisos y reintentos idempotentes', async ({ page }) => {
  const url = '/estudio-ia/pia-b/03-herramientas-y-acciones/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="herramientas"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  // 0 en la página: el bucle
  let p = await panel(page, url, 'herramientas', 0);
  await expect(p.getByRole('combobox', { name: 'Escenario' })).toHaveValue('presupuesto');
  await expect(p.locator('[data-peticiones]')).toHaveText('0');
  await p.getByRole('button', { name: 'Todo el turno' }).click();
  await expect(p.locator('[data-peticiones]')).toHaveText('4');
  await expect(p.locator('[data-herramientas]')).toHaveText('3');
  await expect(p).toContainText('1299,66 €');
  await p.getByRole('combobox', { name: 'Escenario' }).selectOption('bucle');
  await p.getByRole('button', { name: 'Todo el turno' }).click();
  await expect(p.locator('[data-fin]')).toContainText('límite');
  // 1: presupuesto
  p = await sim(1);
  await expect(p.locator('[data-cajas]')).toHaveText('27');
  await expect(p.locator('[data-total]')).toHaveText('1299,66 €');
  await p.getByRole('button', { name: '38,89 m²' }).click();
  await expect(p.locator('[data-cajas]')).toHaveText('28');
  await p.getByRole('button', { name: '4,32 m² de Costa' }).click();
  await expect(p.locator('[data-cajas]')).toHaveText('3');
  await expect(p).toContainText('con float: 4');
  await p.getByRole('combobox', { name: 'Código postal' }).selectOption('08001');
  await expect(p.locator('[data-total]')).toHaveText('—');
  // 2: permisos
  p = await sim(2);
  await expect(p.locator('[data-decision]')).toHaveText('ejecutada');
  await p.getByRole('combobox', { name: 'Propuesta del modelo' }).selectOption('inyeccion');
  await expect(p.locator('[data-ofrecida]')).toHaveText('no');
  await expect(p.locator('[data-decision]')).toHaveText('rechazada');
  await p.getByRole('combobox', { name: 'Orden del usuario' }).selectOption('/reservar');
  await p.getByRole('combobox', { name: 'Propuesta del modelo' }).selectOption('reservar');
  await expect(p.locator('[data-decision]')).toHaveText('esperando confirmación');
  await p.getByRole('button', { name: 'Confirmar' }).click();
  await expect(p.locator('[data-decision]')).toHaveText('ejecutada tras confirmar');
  await p.getByRole('button', { name: 'El modelo propone otra vez' }).click();
  await expect(p.locator('[data-decision]')).toHaveText('rechazada');
  // 3: reintentos
  p = await sim(3);
  await p.getByRole('button', { name: 'Cortar la próxima respuesta' }).click();
  await p.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(p.locator('[data-entregas]')).toHaveText('1');
  await p.getByRole('button', { name: 'Reintentar con la misma clave' }).click();
  await expect(p.locator('[data-entregas]')).toHaveText('1');
  await p.getByRole('button', { name: 'Reintentar con otra clave' }).click();
  await expect(p.locator('[data-entregas]')).toHaveText('2');
  await p.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(p.locator('[data-entregas]')).toHaveText('3');
  await expect(p.locator('[data-clave]')).toHaveText('op-3');
});

test('PIA·B 4: inyección, fronteras de la API y timeout con degradación', async ({ page }) => {
  const url = '/estudio-ia/pia-b/04-apis-seguridad-y-resiliencia/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="fronteras"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  // 0: inyección
  let p = await panel(page, url, 'fronteras', 0);
  await expect(p.locator('[data-fuga]')).toHaveText('sí');
  await p.getByRole('combobox', { name: 'Filtro de palabras' }).selectOption('si');
  await expect(p.locator('[data-filtro]')).toHaveText('bloqueada');
  await expect(p.locator('[data-fuga]')).toHaveText('no');
  await p.getByRole('combobox', { name: 'Mensaje' }).selectOption('ingles');
  await expect(p.locator('[data-filtro]')).toHaveText('deja pasar');
  await expect(p.locator('[data-fuga]')).toHaveText('sí');
  await p.getByRole('combobox', { name: 'Dónde está la clave' }).selectOption('entorno');
  await expect(p.locator('[data-fuga]')).toHaveText('no');
  // 1: fronteras
  p = await sim(1);
  await expect(p.locator('[data-codigo]')).toHaveText('200');
  await p.getByRole('combobox', { name: 'Petición' }).selectOption('ver102');
  await expect(p.locator('[data-codigo]')).toHaveText('404');
  await p.getByRole('combobox', { name: 'Petición' }).selectOption('d5_103');
  await expect(p.locator('[data-codigo]')).toHaveText('409');
  await p.getByRole('combobox', { name: 'Credencial' }).selectOption('ninguna');
  await p.getByRole('combobox', { name: 'Cuerpo' }).selectOption('extra');
  await expect(p.locator('[data-codigo]')).toHaveText('401');
  await p.getByRole('combobox', { name: 'Credencial' }).selectOption('marta');
  await expect(p.locator('[data-codigo]')).toHaveText('422');
  await expect(p.locator('table')).toBeVisible();
  // 2: timeout
  p = await sim(2);
  await expect(p.locator('[data-estado]')).toHaveText('OK');
  await p.getByRole('button', { name: 'Modelo lento (25 s)' }).click();
  await expect(p.locator('[data-estado]')).toHaveText('DEGRADADO');
  await expect(p.locator('[data-espera]')).toHaveText('10 s');
  await p.getByRole('button', { name: 'Quitar el timeout' }).click();
  await expect(p.locator('[data-espera]')).toHaveText('25 s');
  await p.getByRole('combobox', { name: 'Fallo del servicio' }).selectOption('caido');
  await p.getByRole('combobox', { name: 'Se capturan' }).selectOption('timeout');
  await expect(p.locator('[data-http]')).toHaveText('500');
});

test('PIA·B 5: del mensaje al pedido, catálogo con permisos y batería de aceptación', async ({ page }) => {
  const url = '/estudio-ia/pia-b/05-proyecto-integrador/';
  const sim = async (i: number) => { const q = page.locator('[data-sim-tema="ceramica"]').nth(i); await q.scrollIntoViewIfNeeded(); await expect(q).toHaveAttribute('data-sim-listo', ''); return q; };
  // 0: del mensaje al pedido
  let p = await panel(page, url, 'ceramica', 0);
  await expect(p.locator('[data-cajas]')).toHaveText('37');
  await expect(p.locator('[data-total]')).toHaveText('1704,96 €');
  await expect(p.locator('[data-estado]')).toHaveText('borrador');
  await p.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(p.locator('[data-estado]')).toHaveText('confirmado');
  await expect(p).toContainText('quedan 23 cajas');
  await p.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(p).toContainText('409');
  await p.getByRole('button', { name: 'Costa 52 m²' }).click();
  await expect(p.locator('[data-estado]')).toHaveText('rechazado');
  await p.getByRole('button', { name: 'Reponer existencias' }).click();
  await p.getByRole('button', { name: 'Costa 51,84 m²' }).click();
  await expect(p.locator('[data-cajas]')).toHaveText('36');
  await p.getByRole('button', { name: 'Costa 57,6 m²' }).click();
  await expect(p.locator('[data-total]')).toHaveText('1695,74 €');
  await p.getByRole('combobox', { name: 'El modelo devuelve' }).selectOption('inventa');
  await expect(p.locator('[data-estado]')).toHaveText('rechazado');
  await expect(p).toContainText('extra_forbidden');
  await p.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(p.locator('[data-aviso]')).toBeVisible();
  // 1: catálogo
  p = await sim(1);
  await expect(p.locator('[data-fuga]')).toHaveText('no');
  await p.getByRole('combobox', { name: 'Filtro por nivel' }).selectOption('0');
  await expect(p.locator('[data-fuga]')).toHaveText('sí');
  await expect(p.locator('table')).toBeVisible();
  // 2: aceptación
  p = await sim(2);
  await expect(p.locator('[data-aceptada]')).toHaveText('sí');
  await p.getByRole('combobox', { name: 'Filtro por nivel' }).selectOption('0');
  await expect(p.locator('[data-aceptada]')).toHaveText('no');
  await expect(p.locator('[data-fugas]')).toHaveText('3');
});

test('MIA 5: Monte Carlo iteración a iteración', async ({ page }) => {
  const p = await panel(page, '/estudio-ia/mia/05-juegos/', 'juegos', 2);
  await expect(p.locator('[data-iter]')).toHaveText('0');
  await expect(p.locator('[data-mejor]')).toHaveText('—');
  await p.getByRole('button', { name: '1 iteración' }).click();
  await expect(p.locator('[data-iter]')).toHaveText('1');
  await expect(p).toContainText('Expansión');
  await p.getByRole('combobox', { name: 'Posición' }).selectOption('tapar');
  await expect(p.locator('[data-iter]')).toHaveText('0');
  await p.getByRole('button', { name: '+1000' }).click();
  await expect(p.locator('[data-iter]')).toHaveText('1000');
  await expect(p.locator('[data-mejor]')).toHaveText('casilla 2');
});

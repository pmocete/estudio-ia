import { test, expect } from '@playwright/test';
import { leerQuiz, responder, esperarIsla } from './helpers';

const TEMA = 'saa/05-clustering';
const URL = '/estudio-ia/saa/05-clustering/';
const preguntas = leerQuiz(TEMA);

test('Corregir está deshabilitado hasta responder todas', async ({ page }) => {
  await page.goto(URL);
  await esperarIsla(page, '[data-pregunta]');
  const corregir = page.getByRole('button', { name: 'Corregir' });
  await expect(corregir).toBeDisabled();
  for (const p of preguntas.slice(0, -1)) await responder(page, p, true);
  await expect(corregir).toBeDisabled();
  await responder(page, preguntas.at(-1)!, true);
  await expect(corregir).toBeEnabled();
});

test('fallar todo muestra "Flojo en" con enlaces a secciones existentes y guarda el progreso', async ({ page }) => {
  await page.goto(URL);
  await esperarIsla(page, '[data-pregunta]');
  for (const p of preguntas) await responder(page, p, false);
  await page.getByRole('button', { name: 'Corregir' }).click();
  const flojo = page.locator('[data-flojo]');
  await expect(flojo).toBeVisible();
  const enlaces = flojo.locator('a');
  expect(await enlaces.count()).toBeGreaterThan(0);
  for (const href of await enlaces.evaluateAll((as) => as.map((a) => a.getAttribute('href')!))) {
    const id = decodeURIComponent(href.split('#')[1]);
    await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
  }
  // las falladas muestran su explicación
  await expect(page.locator('[data-explicacion]').first()).toBeVisible();
  const raw = await page.evaluate(() => localStorage.getItem('estudio-ia:progreso:v1'));
  const items = Object.keys(JSON.parse(raw!).items);
  expect(items).toContain(`${TEMA}#q:${preguntas[0].id}`);
  expect(items.length).toBe(preguntas.length);
});

test('acertar todo no muestra conceptos flojos', async ({ page }) => {
  await page.goto(URL);
  await esperarIsla(page, '[data-pregunta]');
  for (const p of preguntas) await responder(page, p, true);
  await page.getByRole('button', { name: 'Corregir' }).click();
  await expect(page.locator('[data-resultado]')).toContainText(`${preguntas.length}/${preguntas.length}`);
  await expect(page.locator('[data-flojo]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Repetir' }).click();
  await expect(page.getByRole('button', { name: 'Corregir' })).toBeDisabled();
});

test('funciona con localStorage corrupto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('estudio-ia:progreso:v1', '{no json'));
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.goto(URL);
  await esperarIsla(page, '[data-pregunta]');
  for (const p of preguntas) await responder(page, p, true);
  await page.getByRole('button', { name: 'Corregir' }).click();
  await expect(page.locator('[data-resultado]')).toBeVisible();
  expect(errores).toEqual([]);
});

test('los fallos de preguntas que ya no existen dejan de contar', async ({ page }) => {
  const concepto = preguntas[0].concepto;
  const viejo = { version: 1, items: { [`${TEMA}#q:pregunta-borrada`]: { ok: false, at: '2026-01-01T00:00:00.000Z', concepto } } };
  await page.addInitScript((v) => {
    if (!sessionStorage.getItem('sembrado')) {
      localStorage.setItem('estudio-ia:progreso:v1', v);
      sessionStorage.setItem('sembrado', '1');
    }
  }, JSON.stringify(viejo));
  await page.goto(URL);
  await esperarIsla(page, '[data-pregunta]');
  for (const p of preguntas) await responder(page, p, true);
  await page.getByRole('button', { name: 'Corregir' }).click();
  await expect(page.locator('[data-resultado]')).toBeVisible();
  await page.goto('/estudio-ia/saa/progreso/');
  await esperarIsla(page, '[data-tema]');
  await expect(page.locator(`[data-tema="${TEMA}"] [data-concepto="${concepto}"]`)).toHaveAttribute('data-color', 'verde');
});

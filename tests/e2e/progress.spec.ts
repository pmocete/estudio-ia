import { asignaturas } from '../../src/data/asignaturas';
import { test, expect } from '@playwright/test';
import { leerQuiz, esperarIsla } from './helpers';

const TEMA = 'saa/05-clustering';
const URL = '/estudio-ia/saa/progreso/';
const preguntas = leerQuiz(TEMA);

test('sin progreso, Clustering aparece en gris y 0 evaluados', async ({ page }) => {
  await page.goto(URL);
  await esperarIsla(page, '[data-tema]');
  const fila = page.locator(`[data-tema="${TEMA}"]`);
  await expect(fila).toHaveAttribute('data-color', 'gris');
  await expect(fila).toContainText(/0\/\d+ conceptos/);
});

test('un concepto con todo acertado sale verde y se puede borrar', async ({ page }) => {
  const concepto = preguntas[0].concepto;
  const items = Object.fromEntries(
    preguntas.filter((p) => p.concepto === concepto)
      .map((p) => [`${TEMA}#q:${p.id}`, { ok: true, at: '2026-12-28T00:00:00.000Z', concepto }]),
  );
  await page.addInitScript((v) => {
    if (!sessionStorage.getItem('sembrado')) {
      localStorage.setItem('estudio-ia:progreso:v1', v);
      sessionStorage.setItem('sembrado', '1');
    }
  }, JSON.stringify({ version: 1, items }));
  await page.goto(URL);
  await esperarIsla(page, '[data-tema]');
  const fila = page.locator(`[data-tema="${TEMA}"]`);
  await expect(fila).toHaveAttribute('data-color', 'verde');
  await expect(fila.locator(`[data-concepto="${concepto}"]`)).toHaveAttribute('data-color', 'verde');
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Borrar mi progreso' }).click();
  await expect(fila).toHaveAttribute('data-color', 'gris');
  await page.reload();
  await esperarIsla(page, '[data-tema]');
  await expect(page.locator(`[data-tema="${TEMA}"]`)).toHaveAttribute('data-color', 'gris');
});

test('la portada muestra las 6 asignaturas; las no disponibles, como próximamente y sin enlace', async ({ page }) => {
  await page.goto('/estudio-ia/');
  const tarjetas = page.locator('[data-asignatura]');
  await expect(tarjetas).toHaveCount(asignaturas.length);
  const prox = page.locator('[data-asignatura][data-disponible="false"]');
  await expect(prox).toHaveCount(asignaturas.filter((a) => !a.disponible).length);
  for (const t of await prox.all()) {
    await expect(t).toContainText('Próximamente');
    await expect(t.locator('a')).toHaveCount(0);
  }
  await page.locator('[data-asignatura="saa"] a').first().click();
  await expect(page).toHaveURL(/\/estudio-ia\/saa\/$/);
});

test('el inicio de SAA enlaza a la página de progreso y al tema', async ({ page }) => {
  await page.goto('/estudio-ia/saa/');
  await expect(page.locator('main a[href="/estudio-ia/saa/progreso/"]').first()).toBeVisible();
  await expect(page.locator('main a[href="/estudio-ia/saa/05-clustering/"]').first()).toBeVisible();
});

test('la barra de arriba lleva a «Mi progreso», con todas las asignaturas disponibles', async ({ page }) => {
  const items = { [`${TEMA}#q:${preguntas[0].id}`]: { ok: true, at: '2026-12-28T00:00:00.000Z', concepto: preguntas[0].concepto } };
  await page.addInitScript((v) => localStorage.setItem('estudio-ia:progreso:v1', v), JSON.stringify({ version: 1, items }));
  await page.goto('/estudio-ia/');
  await page.locator('header a', { hasText: 'Mi progreso' }).click();
  await expect(page).toHaveURL(/\/estudio-ia\/progreso\/$/);
  await esperarIsla(page, '[data-tema]');
  const disponibles = asignaturas.filter((a) => a.disponible);
  await expect(page.locator('.ei-pr [data-asignatura]')).toHaveCount(disponibles.length);
  await expect(page.locator(`.ei-pr [data-tema="${TEMA}"]`)).toHaveAttribute('data-color', 'verde');
  await expect(page.locator('[data-asignatura="saa"] a[href="/estudio-ia/saa/progreso/"]')).toBeVisible();
});

test('la portada cabe en una pantalla de escritorio sin scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/estudio-ia/');
  const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(alto).toBeLessThanOrEqual(900);
});

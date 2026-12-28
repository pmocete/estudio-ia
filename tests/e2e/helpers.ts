import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page, Locator } from '@playwright/test';
import type { Pregunta } from '../../src/lib/schemas';

export function leerQuiz(tema: string): Pregunta[] {
  const f = join(import.meta.dirname, '../../src/content/quizzes', `${tema}.json`);
  return JSON.parse(readFileSync(f, 'utf8')).preguntas;
}

/** Responde una pregunta en la página: bien (`acertar`) o mal a propósito. */
export async function responder(page: Page, p: Pregunta, acertar: boolean) {
  const q: Locator = page.locator(`[data-pregunta="${p.id}"]`);
  switch (p.tipo) {
    case 'unica': {
      const i = acertar ? p.correcta : (p.correcta + 1) % p.opciones.length;
      await q.locator('input').nth(i).check({ force: true });
      break;
    }
    case 'multiple': {
      const marcar = acertar ? p.correcta : p.opciones.map((_, i) => i).filter((i) => !p.correcta.includes(i));
      for (const i of (marcar.length ? marcar : [0])) await q.locator('input').nth(i).check({ force: true });
      break;
    }
    case 'vf': {
      const valor = acertar ? p.correcta : !p.correcta;
      await q.locator(`input[value="${valor}"]`).check({ force: true });
      break;
    }
    case 'numerica':
      await q.locator('input').fill(String(acertar ? p.correcta : p.correcta + p.tolerancia * 10 + 1));
      break;
  }
}

/** Espera a que la isla Preact que contiene `selector` esté hidratada (Astro quita el atributo `ssr`). */
export async function esperarIsla(page: Page, selector: string) {
  const el = page.locator(selector).first();
  await el.scrollIntoViewIfNeeded();
  await page.locator(`astro-island:not([ssr]):has(${selector})`).first().waitFor();
}

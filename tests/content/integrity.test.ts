import { describe, it, expect } from 'vitest';
import { cargarTemas } from './load';
import { checkTopic } from '../../src/lib/content-checks';

const temas = cargarTemas();

describe('integridad del contenido', () => {
  it('hay al menos un tema', () => {
    expect(temas.length).toBeGreaterThan(0);
  });

  for (const t of temas) {
    describe(t.tema, () => {
      it('tiene cuestionario y su campo tema coincide', () => {
        expect(t.quiz, `falta src/content/quizzes/${t.tema}.json`).not.toBeNull();
        expect(t.quiz!.tema).toBe(t.tema);
      });
      it('el id del tema coincide con la ruta del MDX', () => {
        expect(t.archivo.replace(/^docs\//, '').replace(/\.mdx?$/, '')).toBe(t.tema);
      });
      it('pasa las comprobaciones de integridad', () => {
        expect(
          checkTopic({ mdx: t.mdx, conceptos: t.conceptos, preguntas: t.quiz?.preguntas ?? [], ejercicios: t.ejercicios }),
        ).toEqual([]);
      });
    });
  }
});

import { inlineMdMath } from '../../src/lib/inline-math';

describe('fórmulas de los cuestionarios', () => {
  for (const t of temas) {
    if (!t.quiz) continue;
    it(`${t.tema}: todas las fórmulas $...$ se renderizan sin error y no quedan $ sueltos`, () => {
      for (const p of t.quiz!.preguntas) {
        const textos = [p.enunciado, p.explicacion, ...('opciones' in p ? p.opciones : [])];
        for (const s of textos) {
          const html = inlineMdMath(s);
          expect(html, `${p.id}: ${s}`).not.toContain('katex-error');
          // Fuera de las fórmulas y del código no debería quedar ningún $
          const sinMath = html.replace(/<span class="katex">[\s\S]*?<\/annotation><\/semantics><\/math><\/span>/g, '').replace(/<code>[\s\S]*?<\/code>/g, '');
          expect(sinMath.includes('$'), `${p.id}: queda un $ sin emparejar en «${s}»`).toBe(false);
        }
      }
    });
  }
});

describe('posición de la respuesta correcta', () => {
  for (const t of cargarTemas()) {
    if (!t.quiz) continue;
    it(`${t.tema}: la opción correcta no se concentra en una misma posición`, () => {
      const unicas = t.quiz!.preguntas.filter((p: any) => p.opciones && !Array.isArray(p.correcta));
      if (unicas.length < 5) return;
      const cuenta = new Map<number, number>();
      for (const p of unicas as any[]) cuenta.set(p.correcta, (cuenta.get(p.correcta) ?? 0) + 1);
      const max = Math.max(...cuenta.values());
      expect(max / unicas.length, `demasiadas respuestas correctas en la misma posición: ${JSON.stringify([...cuenta])}`).toBeLessThanOrEqual(0.5);
    });
  }
});

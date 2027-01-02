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
    it(`${t.tema}: la posición de la opción correcta no sigue un ciclo`, () => {
      const unicas = t.quiz!.preguntas.filter((p: any) => p.opciones && !Array.isArray(p.correcta)) as any[];
      if (unicas.length < 6) return;
      let siguiente = 0;
      for (let i = 1; i < unicas.length; i++) if (unicas[i].correcta === (unicas[i - 1].correcta + 1) % unicas[i].opciones.length) siguiente++;
      expect(siguiente / (unicas.length - 1), `posiciones: ${unicas.map((p) => p.correcta).join(' ')}`).toBeLessThanOrEqual(0.5);
    });
  }
});

// Si la opción correcta suele ser la más larga (la única con matices), se acierta sin saber la materia.
export function delataPorLongitud(p: { opciones: string[]; correcta: number }) {
  const c = p.opciones[p.correcta].length;
  const otras = Math.max(...p.opciones.filter((_, i) => i !== p.correcta).map((o) => o.length));
  return c > 1.3 * otras && c - otras > 12;
}

describe('longitud de la respuesta correcta', () => {
  for (const t of cargarTemas()) {
    if (!t.quiz) continue;
    it(`${t.tema}: la opción correcta no se delata por ser la más larga`, () => {
      const unicas = t.quiz!.preguntas.filter((p: any) => p.opciones && !Array.isArray(p.correcta)) as any[];
      const delatan = unicas.filter(delataPorLongitud).map((p) => p.id);
      expect(delatan, 'la opción correcta es mucho más larga que todas las demás').toEqual([]);
      if (unicas.length < 5) return;
      const masLarga = unicas.filter((p) => p.opciones[p.correcta].length > Math.max(...p.opciones.filter((_: string, i: number) => i !== p.correcta).map((o: string) => o.length)));
      expect(masLarga.length / unicas.length, `la correcta es la más larga en: ${masLarga.map((p) => p.id).join(', ')}`).toBeLessThanOrEqual(0.5);
    });
  }
});

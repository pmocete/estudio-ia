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

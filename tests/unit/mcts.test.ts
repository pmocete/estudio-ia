import { describe, it, expect } from 'vitest';
import { crearNodo, iterar, masVisitada, ucb } from '../../src/lib/viz/mcts';
import { rng } from '../../src/lib/viz/kmeans';

describe('MCTS del tres en raya (simulador de MIA 5)', () => {
  it('UCB1 da las cifras de la página', () => {
    expect(ucb(6, 10, 50, Math.SQRT2)).toBeCloseTo(1.485, 3);
    expect(ucb(1, 2, 50, Math.SQRT2)).toBeCloseTo(2.478, 3);
  });
  it('las visitas de la raíz suman las iteraciones y cada hijo se crea con una visita', () => {
    const raiz = crearNodo('.........'); const r = rng(1);
    for (let i = 0; i < 9; i++) iterar(raiz, 1.41, r);
    expect(raiz.n).toBe(9);
    expect(raiz.hijos).toHaveLength(9);
    expect(raiz.hijos.every((h) => h.n === 1)).toBe(true);
    const t = iterar(raiz, 1.41, r);
    expect(t.camino).toHaveLength(1);
    expect(raiz.hijos.reduce((a, h) => a + h.n, 0)).toBe(10);
  });
  it('encuentra la jugada obligada y la ganadora', () => {
    for (const [t, j] of [['XX..O....', 2], ['XX.OO....', 2], ['.........', 4]] as const) {
      const raiz = crearNodo(t); const r = rng(1);
      for (let i = 0; i < 1000; i++) iterar(raiz, 1.41, r);
      expect(masVisitada(raiz)).toBe(j);
    }
  });
});

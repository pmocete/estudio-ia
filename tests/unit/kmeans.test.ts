import { describe, it, expect } from 'vitest';
import { rng, generarBlobs, inicializar, asignar, actualizar, inercia, type P } from '../../src/lib/viz/kmeans';

describe('kmeans paso a paso', () => {
  it('rng es determinista y está en [0,1)', () => {
    const a = rng(1), b = rng(1);
    const xs = Array.from({ length: 5 }, () => a());
    expect(xs).toEqual(Array.from({ length: 5 }, () => b()));
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(rng(2)()).not.toBe(xs[0]);
  });

  it('generarBlobs da n puntos dentro de [0,1]²', () => {
    const ps = generarBlobs(7, 3, 150);
    expect(ps).toHaveLength(150);
    expect(ps.every(([x, y]) => x >= 0 && x <= 1 && y >= 0 && y <= 1)).toBe(true);
    expect(generarBlobs(7, 3, 150)).toEqual(ps);
  });

  it('inicializar elige k puntos distintos del dataset', () => {
    const ps = generarBlobs(3, 4, 80);
    const cs = inicializar(ps, 5, 11);
    expect(cs).toHaveLength(5);
    expect(new Set(cs.map((c) => c.join())).size).toBe(5);
    for (const c of cs) expect(ps.some((p) => p[0] === c[0] && p[1] === c[1])).toBe(true);
  });

  it('asignar elige el centroide más cercano', () => {
    const ps: P[] = [[0, 0], [0.1, 0], [1, 1], [0.9, 1]];
    expect(asignar(ps, [[0, 0], [1, 1]])).toEqual([0, 0, 1, 1]);
    expect(asignar(ps, [[1, 1], [0, 0]])).toEqual([1, 1, 0, 0]);
  });

  it('actualizar calcula medias y conserva el centroide de un cluster vacío', () => {
    const ps: P[] = [[0, 0], [0.2, 0], [1, 1]];
    const nuevos = actualizar(ps, [0, 0, 1], [[5, 5], [6, 6], [0.5, 0.5]]);
    expect(nuevos[0][0]).toBeCloseTo(0.1);
    expect(nuevos[0][1]).toBeCloseTo(0);
    expect(nuevos[1]).toEqual([1, 1]);
    expect(nuevos[2]).toEqual([0.5, 0.5]);
  });

  it('inercia = suma de distancias al cuadrado', () => {
    const ps: P[] = [[0, 0], [2, 0], [0, 3]];
    expect(inercia(ps, [0, 0, 1], [[1, 0], [0, 1]])).toBeCloseTo(1 + 1 + 4);
  });

  it('iterar nunca aumenta la inercia y converge en < 50 iteraciones', () => {
    const ps = generarBlobs(7, 3, 150);
    let cs = inicializar(ps, 3, 1);
    let et = asignar(ps, cs);
    let previa = inercia(ps, et, cs);
    let it = 0;
    for (; it < 50; it++) {
      cs = actualizar(ps, et, cs);
      const nuevas = asignar(ps, cs);
      const actual = inercia(ps, nuevas, cs);
      expect(actual).toBeLessThanOrEqual(previa + 1e-12);
      previa = actual;
      if (nuevas.every((e, i) => e === et[i])) break;
      et = nuevas;
    }
    expect(it).toBeLessThan(50);
  });
});

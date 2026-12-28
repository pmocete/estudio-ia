import { describe, it, expect } from 'vitest';
import type { P } from '../../src/lib/viz/kmeans';
import { generarNube, pca2d, proyectar, varianzaExplicada } from '../../src/lib/viz/pca';

const varTotal = (pts: P[]) => {
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p[0], 0) / n;
  const my = pts.reduce((s, p) => s + p[1], 0) / n;
  return pts.reduce((s, p) => s + (p[0] - mx) ** 2 + (p[1] - my) ** 2, 0) / (n - 1);
};
const finitos = (v: number[]) => v.every(Number.isFinite);

describe('generarNube', () => {
  it('da n puntos finitos y es determinista', () => {
    const a = generarNube(3, 50, 0.4, 2);
    expect(a).toHaveLength(50);
    expect(finitos(a.flat())).toBe(true);
    expect(generarNube(3, 50, 0.4, 2)).toEqual(a);
  });
  it('con más alargamiento, PC1 explica más', () => {
    const r = (k: number) => varianzaExplicada(pca2d(generarNube(3, 200, 0.4, k)).ejes)[0]!;
    expect(r(5)).toBeGreaterThan(r(1.5));
    expect(r(5)).toBeGreaterThan(0.9);
  });
});

describe('pca2d', () => {
  const recta: P[] = [0, 1, 2, 3, 4].map((x) => [x, 2 * x]);
  it('puntos sobre y = 2x: PC1 ≈ (1,2)/√5 y varianza 2 ≈ 0', () => {
    const { ejes, media } = pca2d(recta);
    expect(media).toEqual([2, 4]);
    expect(ejes[0].direccion[0]).toBeCloseTo(1 / Math.sqrt(5), 10);
    expect(ejes[0].direccion[1]).toBeCloseTo(2 / Math.sqrt(5), 10);
    expect(ejes[1].varianza).toBeCloseTo(0, 10);
    expect(ejes[1].varianza).toBeGreaterThanOrEqual(0);
  });
  it('ejes ortogonales, unitarios, ordenados y con la primera componente no negativa', () => {
    const { ejes } = pca2d(generarNube(9, 80, 1.1, 3));
    const [u, v] = [ejes[0].direccion, ejes[1].direccion];
    expect(u[0] * v[0] + u[1] * v[1]).toBeCloseTo(0, 10);
    expect(Math.hypot(...u)).toBeCloseTo(1, 10);
    expect(Math.hypot(...v)).toBeCloseTo(1, 10);
    expect(ejes[0].varianza).toBeGreaterThanOrEqual(ejes[1].varianza);
    expect(u[0]).toBeGreaterThanOrEqual(0);
    expect(v[0]).toBeGreaterThanOrEqual(0);
  });
  it('la suma de varianzas es la varianza total', () => {
    const pts = generarNube(4, 120, 0.7, 2.5);
    const { ejes } = pca2d(pts);
    expect(ejes[0].varianza + ejes[1].varianza).toBeCloseTo(varTotal(pts), 10);
  });
  it('nube aplanada en horizontal y en vertical: ejes (1,0)/(0,1) y (0,1)/(1,0)', () => {
    const h = pca2d([[0, 0], [1, 0], [2, 0], [3, 0]]).ejes;
    expect(h[0].direccion).toEqual([1, 0]);
    expect(h[1].direccion).toEqual([0, 1]);
    const v = pca2d([[0, 0], [0, 1], [0, 2], [0, 3]]).ejes;
    expect(v[0].direccion).toEqual([0, 1]);
    expect(v[1].direccion).toEqual([1, 0]);
  });
  it('todos los puntos iguales: varianzas 0, direcciones (1,0) y (0,1), sin NaN', () => {
    const { ejes, media } = pca2d([[0.3, 0.7], [0.3, 0.7], [0.3, 0.7]]);
    expect(media).toEqual([0.3, 0.7]);
    expect(ejes.map((e) => e.varianza)).toEqual([0, 0]);
    expect(ejes[0].direccion).toEqual([1, 0]);
    expect(ejes[1].direccion).toEqual([0, 1]);
    expect(varianzaExplicada(ejes)).toEqual([null, null]);
  });
  it('n < 2 (0 o 1 puntos): sin NaN', () => {
    for (const pts of [[], [[2, 5]]] as P[][]) {
      const { media, ejes } = pca2d(pts);
      expect(finitos([...media, ...ejes.flatMap((e) => [...e.direccion, e.varianza])])).toBe(true);
      expect(ejes.map((e) => e.varianza)).toEqual([0, 0]);
    }
  });
});

describe('varianzaExplicada', () => {
  it('suma 1 y reparte según las varianzas', () => {
    const r = varianzaExplicada([{ direccion: [1, 0], varianza: 3 }, { direccion: [0, 1], varianza: 1 }]);
    expect(r[0]).toBeCloseTo(0.75, 12);
    expect(r[1]).toBeCloseTo(0.25, 12);
  });
});

describe('proyectar', () => {
  it('deja los puntos sobre la recta que pasa por la media con esa dirección', () => {
    const pts = generarNube(2, 40, 0.9, 3);
    const { media, ejes } = pca2d(pts);
    const d = ejes[0].direccion;
    for (const [x, y] of proyectar(pts, media, d)) {
      // producto vectorial con la dirección = 0 ⇔ el punto está en la recta
      expect((x - media[0]) * d[1] - (y - media[1]) * d[0]).toBeCloseTo(0, 10);
    }
  });
  it('un punto que ya está en la recta no se mueve, y la proyección es ortogonal', () => {
    const media: P = [1, 1];
    const d: P = [0.6, 0.8];
    const [q] = proyectar([[1 + 0.6 * 3, 1 + 0.8 * 3]], media, d);
    expect(q[0]).toBeCloseTo(2.8, 12);
    expect(q[1]).toBeCloseTo(3.4, 12);
    const p: P = [4, -1];
    const [r] = proyectar([p], media, d);
    expect((p[0] - r[0]) * d[0] + (p[1] - r[1]) * d[1]).toBeCloseTo(0, 12);
  });
});

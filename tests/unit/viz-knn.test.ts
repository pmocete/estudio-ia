import { describe, it, expect } from 'vitest';
import { cambiosFrontera, exactitud, generarClases, mapaFrontera, predecir, vecinos, type Etiquetado } from '../../src/lib/viz/knn';

const MUESTRA = generarClases(5, 80, 0.08);
const e = (x: number, y: number, clase: 0 | 1): Etiquetado => ({ p: [x, y], clase });

describe('generarClases', () => {
  it('da n puntos en [0,1]², mitad y mitad, y es determinista', () => {
    const a = generarClases(1, 60, 0.1);
    expect(a).toHaveLength(60);
    expect(a.filter((q) => q.clase === 0)).toHaveLength(30);
    expect(a.every((q) => q.p.every((v) => Number.isFinite(v) && v >= 0 && v <= 1))).toBe(true);
    expect(generarClases(1, 60, 0.1)).toEqual(a);
  });
  it('con ruido 0 y 1 los puntos son finitos y el ruido solo los desplaza', () => {
    for (const r of [0, 1]) expect(generarClases(2, 40, r).every((q) => q.p.every(Number.isFinite))).toBe(true);
    expect(generarClases(2, 40, 0.05).map((q) => q.clase)).toEqual(generarClases(2, 40, 0.2).map((q) => q.clase));
  });
});

describe('vecinos', () => {
  it('ordena por distancia y devuelve k', () => {
    const t = [e(0.9, 0.9, 1), e(0.1, 0.1, 0), e(0.5, 0.5, 1)];
    const v = vecinos(t, [0, 0], 2);
    expect(v.map((q) => q.p)).toEqual([[0.1, 0.1], [0.5, 0.5]]);
  });
  it('k mayor que n devuelve los n; k ≤ 0 no devuelve nada; no modifica la entrada', () => {
    const t = [e(0.9, 0.9, 1), e(0.1, 0.1, 0)];
    expect(vecinos(t, [0, 0], 10)).toHaveLength(2);
    expect(vecinos(t, [0, 0], 0)).toHaveLength(0);
    expect(t[0].p).toEqual([0.9, 0.9]);
  });
  it('a igual distancia (también 0) se respeta el orden del entrenamiento', () => {
    const t = [e(0.5, 0.5, 1), e(0.5, 0.5, 0)];
    expect(vecinos(t, [0.5, 0.5], 2).map((q) => q.clase)).toEqual([1, 0]);
    expect(predecir(t, [0.5, 0.5], 2)).toBe(1);
  });
});

describe('predecir', () => {
  it('mayoría de los k vecinos', () => {
    const t = [e(0.1, 0.1, 0), e(0.12, 0.1, 0), e(0.9, 0.9, 1)];
    expect(predecir(t, [0.5, 0.5], 3)).toBe(0);
    expect(predecir(t, [0.88, 0.9], 1)).toBe(1);
  });
  it('empate: gana la clase del vecino más cercano', () => {
    const t = [e(0.2, 0.2, 1), e(0.3, 0.3, 0)];
    expect(predecir(t, [0.21, 0.2], 2)).toBe(1);
    expect(predecir(t, [0.29, 0.3], 2)).toBe(0);
  });
  it('k ≥ n: todo se predice como la clase mayoritaria', () => {
    const t = [e(0.1, 0.1, 0), e(0.2, 0.2, 0), e(0.9, 0.9, 1)];
    for (const k of [3, 10, 1000]) for (const p of [[0.9, 0.9], [0, 1], [1, 0]] as const) expect(predecir(t, [p[0], p[1]], k)).toBe(0);
  });
  it('una clase sin puntos: se predice la otra; sin datos, 0 sin fallar', () => {
    expect(predecir([e(0.1, 0.1, 1), e(0.2, 0.2, 1)], [0.9, 0.9], 1)).toBe(1);
    expect(predecir([], [0.5, 0.5], 3)).toBe(0);
  });
});

describe('exactitud', () => {
  it('con k=1 sobre el propio entrenamiento es 1', () => {
    expect(exactitud(MUESTRA, MUESTRA, 1)).toBe(1);
  });
  it('está entre 0 y 1 y es finita para cualquier k, también k ≥ n', () => {
    const test = generarClases(6, 60, 0.08);
    for (const k of [1, 3, 51, 80, 500]) {
      const a = exactitud(MUESTRA, test, k)!;
      expect(Number.isFinite(a)).toBe(true);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThanOrEqual(1);
    }
    const impar = MUESTRA.slice(0, 79);
    // 40 puntos de la clase 0 y 39 de la 1: la mayoritaria es la 0.
    expect(exactitud(impar, test, 500)).toBe(test.filter((q) => q.clase === 0).length / test.length);
  });
  it('sin puntos de evaluación no hay exactitud (null, no NaN)', () => {
    expect(exactitud(MUESTRA, [], 3)).toBeNull();
  });
});

describe('mapaFrontera y cambiosFrontera', () => {
  it('tiene resolución × resolución celdas con clases 0/1', () => {
    const m = mapaFrontera(MUESTRA, 3, 12);
    expect(m).toHaveLength(12);
    expect(m.every((f) => f.length === 12 && f.every((c) => c === 0 || c === 1))).toBe(true);
  });
  it('la fila 0 es la de arriba (y alto) y la columna 0 la de la izquierda', () => {
    const t = [e(0.05, 0.95, 1), e(0.95, 0.05, 0)];
    const m = mapaFrontera(t, 1, 4);
    expect(m[0][0]).toBe(1);
    expect(m[3][3]).toBe(0);
  });
  it('cuenta pares vecinos distintos (horizontal y vertical)', () => {
    expect(cambiosFrontera([[0, 1], [0, 1]])).toBe(2);
    expect(cambiosFrontera([[0, 0], [1, 1]])).toBe(2);
    expect(cambiosFrontera([[1, 1], [1, 1]])).toBe(0);
    expect(cambiosFrontera([])).toBe(0);
  });
  it('con k=31 la frontera tiene menos cambios que con k=1 sobre la muestra fija', () => {
    const c = (k: number) => cambiosFrontera(mapaFrontera(MUESTRA, k, 40));
    expect(c(31)).toBeLessThan(c(1));
    expect(c(51)).toBeLessThan(c(1));
  });
  it('k ≥ n da un mapa constante (0 cambios)', () => {
    expect(cambiosFrontera(mapaFrontera(MUESTRA.slice(0, 79), 500, 20))).toBe(0);
  });
});

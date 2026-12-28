import { describe, it, expect } from 'vitest';
import { generarMuestra, ajustar, evaluar, mse, diagnostico } from '../../src/lib/viz/polinomio';

const finitos = (v: number[]) => v.every(Number.isFinite);
const train = generarMuestra(7, 15, 0.25);
const test = generarMuestra(8, 60, 0.25);
const errores = Array.from({ length: 15 }, (_, i) => {
  const g = i + 1;
  const c = ajustar(train.x, train.y, g);
  return { grado: g, train: mse(c, train.x, train.y), test: mse(c, test.x, test.y) };
});
const gOpt = errores.reduce((m, e) => (e.test < m.test ? e : m)).grado;

describe('generarMuestra', () => {
  it('da n puntos con x en [0,1], finitos y deterministas', () => {
    const m = generarMuestra(3, 40, 0.2);
    expect(m.x).toHaveLength(40);
    expect(m.y).toHaveLength(40);
    expect(m.x.every((v) => v >= 0 && v <= 1)).toBe(true);
    expect(finitos([...m.x, ...m.y])).toBe(true);
    expect(generarMuestra(3, 40, 0.2)).toEqual(m);
  });
  it('sin ruido, y = sin(2πx)', () => {
    const m = generarMuestra(3, 10, 0);
    m.x.forEach((x, i) => expect(m.y[i]).toBeCloseTo(Math.sin(2 * Math.PI * x), 12));
  });
});

describe('ajustar / evaluar', () => {
  it('recupera un polinomio cúbico exacto', () => {
    const x = Array.from({ length: 12 }, (_, i) => i / 11);
    const f = (v: number) => { const t = 2 * v - 1; return 1 - 2 * t + 0.5 * t ** 2 + 3 * t ** 3; };
    const c = ajustar(x, x.map(f), 3);
    [1, -2, 0.5, 3].forEach((v, i) => expect(c[i]).toBeCloseTo(v, 6));
    expect(evaluar(c, 0.3)).toBeCloseTo(f(0.3), 6);
  });
  it('el MSE de entrenamiento no crece con el grado (1…12)', () => {
    for (let g = 1; g < 12; g++) {
      const a = mse(ajustar(train.x, train.y, g), train.x, train.y);
      const b = mse(ajustar(train.x, train.y, g + 1), train.x, train.y);
      expect(b).toBeLessThanOrEqual(a + 1e-9);
    }
  });
  it('con grado ≥ n − 1 interpola y no da NaN', () => {
    for (const g of [14, 15]) {
      const c = ajustar(train.x, train.y, g);
      expect(finitos(c)).toBe(true);
      expect(mse(c, train.x, train.y)).toBeLessThan(1e-8);
    }
  });
  it('con grado ≥ n (menos puntos que coeficientes) el resultado es finito', () => {
    const x = [0.1, 0.5, 0.9];
    for (const g of [2, 3, 8, 15]) {
      const c = ajustar(x, [1, -1, 2], g);
      expect(c).toHaveLength(g + 1);
      expect(finitos(c)).toBe(true);
      expect(Number.isFinite(evaluar(c, 0.7))).toBe(true);
      expect(mse(c, x, [1, -1, 2])).toBeLessThan(1e-8);
    }
  });
  it('con x repetidos o todos iguales sigue siendo finito', () => {
    for (const g of [1, 4, 15]) {
      const c1 = ajustar([0.5, 0.5, 0.5, 0.5], [1, 2, 3, 4], g);
      expect(finitos(c1)).toBe(true);
      expect(Number.isFinite(evaluar(c1, 0.2))).toBe(true);
      const c2 = ajustar([0.2, 0.2, 0.7, 0.7, 0.7], [1, 2, 3, 4, 5], g);
      expect(finitos(c2)).toBe(true);
    }
  });
  it('muestra vacía: coeficientes finitos', () => {
    expect(finitos(ajustar([], [], 3))).toBe(true);
    expect(mse([0], [], [])).toBe(0);
  });
});

describe('diagnostico con la muestra fija', () => {
  it('grado 1 → subajuste, g* → buen ajuste, 14 → sobreajuste', () => {
    expect(errores.every((e) => Number.isFinite(e.train) && Number.isFinite(e.test))).toBe(true);
    expect(gOpt).toBeGreaterThan(2);
    expect(gOpt).toBeLessThan(14);
    expect(diagnostico(1, errores)).toBe('subajuste');
    expect(diagnostico(gOpt, errores)).toBe('buen ajuste');
    expect(diagnostico(14, errores)).toBe('sobreajuste');
  });
  it('umbrales exactos', () => {
    const e = (t: number[]) => t.map((v, i) => ({ grado: i + 1, train: 0, test: v }));
    const es = e([5, 4, 1, 1.5, 1.6]); // g* = 3
    expect(diagnostico(1, es)).toBe('subajuste');
    expect(diagnostico(2, es)).toBe('buen ajuste');
    expect(diagnostico(4, es)).toBe('buen ajuste'); // 1,5 no supera 1,5·1
    expect(diagnostico(5, es)).toBe('sobreajuste');
  });
  it('sin errores finitos no inventa un diagnóstico peligroso', () => {
    expect(diagnostico(3, [])).toBe('buen ajuste');
  });
});

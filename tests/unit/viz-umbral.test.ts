import { describe, it, expect } from 'vitest';
import { auc, curvaRoc, generarPuntuaciones, matrizConfusion, metricas, type Puntuado } from '../../src/lib/viz/umbral';

const p = (puntuacion: number, real: 0 | 1): Puntuado => ({ puntuacion, real });
// 8 puntos hechos a mano: 4 positivos y 4 negativos.
const MANO: Puntuado[] = [p(0.9, 1), p(0.8, 1), p(0.7, 0), p(0.6, 1), p(0.5, 0), p(0.4, 1), p(0.3, 0), p(0.1, 0)];

describe('generarPuntuaciones', () => {
  it('da n puntos, mitad y mitad, estrictamente dentro de (0,1) y es determinista', () => {
    for (const s of [0, 0.5, 1, 5]) {
      const a = generarPuntuaciones(3, 100, s);
      expect(a).toHaveLength(100);
      expect(a.filter((q) => q.real === 1)).toHaveLength(50);
      expect(a.every((q) => Number.isFinite(q.puntuacion) && q.puntuacion > 0 && q.puntuacion < 1)).toBe(true);
    }
    expect(generarPuntuaciones(3, 40, 0.5)).toEqual(generarPuntuaciones(3, 40, 0.5));
  });
  it('más separación sube el AUC', () => {
    const a = (s: number) => auc(curvaRoc(generarPuntuaciones(1, 400, s)));
    expect(a(0.9)).toBeGreaterThan(a(0.4));
    expect(a(0.4)).toBeGreaterThan(a(0.05));
  });
});

describe('matrizConfusion y metricas', () => {
  it('umbral 0,5 (positivo si puntuación ≥ umbral, así que 0,5 cuenta como positivo)', () => {
    expect(matrizConfusion(MANO, 0.5)).toEqual({ vp: 3, fp: 2, vn: 2, fn: 1 });
    const m = metricas(matrizConfusion(MANO, 0.5));
    expect(m.exactitud).toBeCloseTo(5 / 8);
    expect(m.precision).toBeCloseTo(3 / 5);
    expect(m.sensibilidad).toBeCloseTo(3 / 4);
    expect(m.especificidad).toBeCloseTo(2 / 4);
    expect(m.f1).toBeCloseTo(6 / 9);
  });
  it('umbral 0,75', () => {
    expect(matrizConfusion(MANO, 0.75)).toEqual({ vp: 2, fp: 0, vn: 4, fn: 2 });
    const m = metricas(matrizConfusion(MANO, 0.75));
    expect(m.exactitud).toBeCloseTo(6 / 8);
    expect(m.precision).toBe(1);
    expect(m.sensibilidad).toBeCloseTo(0.5);
    expect(m.especificidad).toBe(1);
    expect(m.f1).toBeCloseTo(2 / 3);
  });
  it('umbral por encima de todo: vp = fp = 0 y precisión y F1 son null', () => {
    const c = matrizConfusion(MANO, 1);
    expect(c).toEqual({ vp: 0, fp: 0, vn: 4, fn: 4 });
    const m = metricas(c);
    expect(m.precision).toBeNull();
    expect(m.f1).toBe(0); // vp = 0 pero fn > 0: el denominador no es 0
    expect(m.sensibilidad).toBe(0);
    expect(m.especificidad).toBe(1);
    expect(m.exactitud).toBe(0.5);
  });
  it('umbral por debajo de todo: todo positivo, especificidad 0', () => {
    const c = matrizConfusion(MANO, 0);
    expect(c).toEqual({ vp: 4, fp: 4, vn: 0, fn: 0 });
    expect(metricas(c).sensibilidad).toBe(1);
    expect(metricas(c).especificidad).toBe(0);
  });
  it('un empate justo en el umbral cuenta como positivo', () => {
    expect(matrizConfusion([p(0.5, 1), p(0.5, 0)], 0.5)).toEqual({ vp: 1, fp: 1, vn: 0, fn: 0 });
  });
  it('sin positivos reales: sensibilidad null; sin negativos: especificidad null; sin datos: nada es NaN', () => {
    const soloNeg = metricas(matrizConfusion([p(0.2, 0), p(0.8, 0)], 0.9));
    expect(soloNeg.sensibilidad).toBeNull();
    expect(soloNeg.precision).toBeNull();
    expect(soloNeg.f1).toBeNull();
    expect(soloNeg.especificidad).toBe(1);
    const soloPos = metricas(matrizConfusion([p(0.2, 1), p(0.8, 1)], 0.5));
    expect(soloPos.especificidad).toBeNull();
    expect(soloPos.sensibilidad).toBe(0.5);
    const vacio = metricas(matrizConfusion([], 0.5));
    for (const v of Object.values(vacio)) expect(v === null || Number.isFinite(v)).toBe(true);
    expect(vacio.precision).toBeNull();
  });
  it('en datos generados, todas las métricas son null o finitas en todos los umbrales', () => {
    for (const s of [0, 1]) {
      const d = generarPuntuaciones(2, 60, s);
      for (let i = 0; i <= 100; i++) {
        for (const v of Object.values(metricas(matrizConfusion(d, i / 100)))) expect(v === null || (Number.isFinite(v) && v >= 0 && v <= 1)).toBe(true);
      }
    }
  });
});

describe('curvaRoc y auc', () => {
  it('empieza en (0,0), acaba en (1,1) y es monótona', () => {
    for (const s of [0, 0.3, 1]) {
      const c = curvaRoc(generarPuntuaciones(4, 120, s));
      expect(c[0]).toMatchObject({ fpr: 0, tpr: 0 });
      expect(c[c.length - 1]).toMatchObject({ fpr: 1, tpr: 1 });
      for (let i = 1; i < c.length; i++) {
        expect(c[i].fpr).toBeGreaterThanOrEqual(c[i - 1].fpr);
        expect(c[i].tpr).toBeGreaterThanOrEqual(c[i - 1].tpr);
      }
      expect(c.every((q) => Number.isFinite(q.umbral) && Number.isFinite(q.fpr) && Number.isFinite(q.tpr))).toBe(true);
    }
  });
  it('cada punto coincide con la matriz de confusión en su umbral', () => {
    for (const q of curvaRoc(MANO).slice(1)) {
      const c = matrizConfusion(MANO, q.umbral);
      expect(q.tpr).toBeCloseTo(c.vp / (c.vp + c.fn));
      expect(q.fpr).toBeCloseTo(c.fp / (c.fp + c.vn));
    }
  });
  it('conjunto a mano: AUC = 13/16', () => {
    // pares (positivo, negativo) bien ordenados: 13 de 16
    expect(auc(curvaRoc(MANO))).toBeCloseTo(13 / 16);
  });
  it('separación perfecta → 1; invertida → 0', () => {
    const perfecto = [p(0.9, 1), p(0.8, 1), p(0.2, 0), p(0.1, 0)];
    expect(auc(curvaRoc(perfecto))).toBe(1);
    const invertido = [p(0.9, 0), p(0.8, 0), p(0.2, 1), p(0.1, 1)];
    expect(auc(curvaRoc(invertido))).toBe(0);
  });
  it('distribuciones idénticas → ≈ 0,5; todas las puntuaciones empatadas → exactamente 0,5', () => {
    expect(Math.abs(auc(curvaRoc(generarPuntuaciones(9, 4000, 0))) - 0.5)).toBeLessThan(0.03);
    const empate = [p(0.5, 1), p(0.5, 0), p(0.5, 1), p(0.5, 0)];
    expect(auc(curvaRoc(empate))).toBe(0.5);
  });
  it('un solo tipo de clase o sin datos: curva diagonal, sin NaN', () => {
    for (const d of [[], [p(0.3, 0), p(0.7, 0)], [p(0.3, 1)]]) {
      const c = curvaRoc(d);
      expect(c[0]).toMatchObject({ fpr: 0, tpr: 0 });
      expect(c[c.length - 1]).toMatchObject({ fpr: 1, tpr: 1 });
      expect(Number.isFinite(auc(c))).toBe(true);
    }
  });
  it('auc de una curva con menos de dos puntos es 0, no NaN', () => {
    expect(auc([])).toBe(0);
  });
});

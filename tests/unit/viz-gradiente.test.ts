import { describe, it, expect } from 'vitest';
import { rng } from '../../src/lib/viz/kmeans';
import { generarDatos, formatearNumero, coste, gradiente, paso, minimosCuadrados, rejillaCoste, formatearRecta } from '../../src/lib/viz/gradiente';

const datos = generarDatos(5, 60, 2, 1, 0.15);

describe('descenso del gradiente', () => {
  it('generarDatos da n puntos con x en [0,1] y es determinista', () => {
    expect(datos).toHaveLength(60);
    expect(datos.every(([x]) => x >= 0 && x <= 1)).toBe(true);
    expect(generarDatos(5, 60, 2, 1, 0.15)).toEqual(datos);
  });

  it('coste de la recta exacta sin ruido es 0', () => {
    const exactos = generarDatos(1, 20, 3, -1, 0);
    expect(coste(exactos, 3, -1)).toBeCloseTo(0, 12);
  });

  it('el gradiente coincide con diferencias finitas', () => {
    const h = 1e-6;
    const g = gradiente(datos, 0.7, -0.3);
    const dw = (coste(datos, 0.7 + h, -0.3) - coste(datos, 0.7 - h, -0.3)) / (2 * h);
    const db = (coste(datos, 0.7, -0.3 + h) - coste(datos, 0.7, -0.3 - h)) / (2 * h);
    expect(Math.abs(g.dw - dw)).toBeLessThan(1e-6);
    expect(Math.abs(g.db - db)).toBeLessThan(1e-6);
  });

  it('batch con alfa 0.5 y 2000 pasos llega a los mínimos cuadrados', () => {
    let p = { w: 0, b: 0 };
    const r = rng(1);
    for (let i = 0; i < 2000; i++) p = paso(datos, p.w, p.b, 0.5, 'batch', r);
    const ols = minimosCuadrados(datos);
    expect(Math.abs(p.w - ols.w)).toBeLessThan(1e-3);
    expect(Math.abs(p.b - ols.b)).toBeLessThan(1e-3);
  });

  it('con alfa 2.5 el coste crece (diverge)', () => {
    let p = { w: 0, b: 0 };
    const r = rng(1);
    const inicial = coste(datos, p.w, p.b);
    for (let i = 0; i < 30; i++) p = paso(datos, p.w, p.b, 2.5, 'batch', r);
    expect(coste(datos, p.w, p.b)).toBeGreaterThan(inicial);
  });

  it('estocástico y minilotes reducen el coste a menos de la mitad en 300 pasos', () => {
    for (const modo of ['estocastico', 'minilotes'] as const) {
      let p = { w: 0, b: 0 };
      const r = rng(3);
      const inicial = coste(datos, p.w, p.b);
      for (let i = 0; i < 300; i++) p = paso(datos, p.w, p.b, 0.1, modo, r);
      expect(coste(datos, p.w, p.b)).toBeLessThan(inicial / 2);
    }
  });

  it('paso con pocos datos y sin datos no produce NaN', () => {
    const r = rng(1);
    for (const modo of ['batch', 'estocastico', 'minilotes'] as const) {
      const uno = paso([[0.5, 1]], 0, 0, 0.1, modo, r);
      expect(Number.isFinite(uno.w) && Number.isFinite(uno.b)).toBe(true);
      expect(paso([], 1, 2, 0.1, modo, r)).toEqual({ w: 1, b: 2 });
    }
    expect(gradiente([], 1, 2)).toEqual({ dw: 0, db: 0 });
    expect(coste([], 1, 2)).toBe(0);
    expect(Number.isNaN(coste([], 1, 2))).toBe(false);
  });

  it('formatearNumero no muestra -0 ni valores no finitos', () => {
    expect(formatearNumero(-0.0004, 3)).toBe('0');
    expect(formatearNumero(-0, 3)).toBe('0');
    expect(formatearNumero(-0.25, 3)).toBe('-0,25');
    expect(formatearNumero(0.1, 3)).toBe('0,1');
    expect(formatearNumero(NaN)).toBe('—');
    expect(formatearNumero(Infinity)).toBe('—');
  });

  it('el mínimo de la rejilla está a menos de una celda de los mínimos cuadrados', () => {
    const ols = minimosCuadrados(datos);
    const n = 41;
    const wr: [number, number] = [0, 4], br: [number, number] = [-1, 3];
    const g = rejillaCoste(datos, wr, br, n);
    expect(g).toHaveLength(n);
    let mi = 0, mj = 0;
    g.forEach((fila, i) => fila.forEach((v, j) => { if (v < g[mi][mj]) { mi = i; mj = j; } }));
    // filas = b, columnas = w
    const celdaW = (wr[1] - wr[0]) / (n - 1), celdaB = (br[1] - br[0]) / (n - 1);
    expect(Math.abs(wr[0] + mj * celdaW - ols.w)).toBeLessThanOrEqual(celdaW);
    expect(Math.abs(br[0] + mi * celdaB - ols.b)).toBeLessThanOrEqual(celdaB);
  });

  it('minimosCuadrados con todas las x iguales: w = 0 y b = media, sin NaN', () => {
    const iguales = [[0.5, 1], [0.5, 2], [0.5, 6]] as [number, number][];
    const r = minimosCuadrados(iguales);
    expect(r.w).toBe(0);
    expect(r.b).toBeCloseTo(3);
    expect(minimosCuadrados([])).toEqual({ w: 0, b: 0 });
  });

  it('formatearRecta escribe el signo de b sin "+ -" y sin -0', () => {
    expect(formatearRecta(2, 1.5)).toBe('ŷ = 2·x + 1,5');
    expect(formatearRecta(2, -0.5)).toBe('ŷ = 2·x − 0,5');
    expect(formatearRecta(-1, -0.0001)).toBe('ŷ = -1·x + 0');
    expect(formatearRecta(0, 0)).toBe('ŷ = 0·x + 0');
  });
});

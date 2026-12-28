import { describe, it, expect } from 'vitest';
import {
  podar, STORAGE_KEY, cargarProgreso, guardarProgreso, registrar, puntuacionConcepto,
  colorDe, resumenTema, borrarAsignatura, vacio,
} from '../../src/lib/progress';

class MemStorage implements Storage {
  m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
}
const roto = { getItem() { throw new Error('denegado'); }, setItem() { throw new Error('lleno'); } } as unknown as Storage;
const T = 'saa/05-clustering';
const ahora = new Date('2026-12-28T10:00:00Z');

describe('colorDe', () => {
  it('aplica los umbrales 0.8 / 0.5', () => {
    expect(colorDe(0.8)).toBe('verde');
    expect(colorDe(1)).toBe('verde');
    expect(colorDe(0.79)).toBe('amarillo');
    expect(colorDe(0.5)).toBe('amarillo');
    expect(colorDe(0.49)).toBe('rojo');
    expect(colorDe(0)).toBe('rojo');
    expect(colorDe(null)).toBe('gris');
  });
});

describe('registrar y puntuar', () => {
  it('sobrescribe el intento previo del mismo item', () => {
    let p = registrar(vacio(), T, [{ itemId: 'q:a', concepto: 'k-means', ok: false }], ahora);
    p = registrar(p, T, [{ itemId: 'q:a', concepto: 'k-means', ok: true }], ahora);
    expect(puntuacionConcepto(p, T, 'k-means')).toBe(1);
    expect(p.items[`${T}#q:a`].at).toBe(ahora.toISOString());
  });
  it('es puro: no modifica el estado de entrada', () => {
    const p0 = vacio();
    registrar(p0, T, [{ itemId: 'q:a', concepto: 'k-means', ok: true }], ahora);
    expect(p0.items).toEqual({});
  });
  it('puntúa aciertos / intentados', () => {
    const p = registrar(vacio(), T, [
      { itemId: 'q:a', concepto: 'k-means', ok: true },
      { itemId: 'q:b', concepto: 'k-means', ok: true },
      { itemId: 'ej:c', concepto: 'k-means', ok: false },
      { itemId: 'q:d', concepto: 'dbscan', ok: false },
    ], ahora);
    expect(puntuacionConcepto(p, T, 'k-means')).toBeCloseTo(2 / 3);
    expect(puntuacionConcepto(p, T, 'dbscan')).toBe(0);
    expect(puntuacionConcepto(p, T, 'jerarquico')).toBeNull();
    expect(puntuacionConcepto(p, 'saa/02-regresion', 'k-means')).toBeNull();
  });
  it('resume un tema con la media de los conceptos evaluados', () => {
    const p = registrar(vacio(), T, [{ itemId: 'q:a', concepto: 'k-means', ok: true }], ahora);
    expect(resumenTema(p, T, ['k-means', 'dbscan', 'x'])).toEqual({ score: 1, color: 'verde', evaluados: 1, total: 3 });
    expect(resumenTema(vacio(), T, ['k-means'])).toEqual({ score: null, color: 'gris', evaluados: 0, total: 1 });
  });
  it('borrarAsignatura solo borra esa asignatura', () => {
    let p = registrar(vacio(), T, [{ itemId: 'q:a', concepto: 'k-means', ok: true }], ahora);
    p = registrar(p, 'sbd/01-intro', [{ itemId: 'q:a', concepto: 'v', ok: true }], ahora);
    const q = borrarAsignatura(p, 'saa');
    expect(Object.keys(q.items)).toEqual(['sbd/01-intro#q:a']);
  });
});

describe('persistencia', () => {
  it('guarda y carga', () => {
    const s = new MemStorage();
    const p = registrar(vacio(), T, [{ itemId: 'q:a', concepto: 'k-means', ok: true }], ahora);
    guardarProgreso(p, s);
    expect(s.getItem(STORAGE_KEY)).toBeTruthy();
    expect(cargarProgreso(s)).toEqual(p);
  });
  it('devuelve vacío si no hay nada', () => {
    expect(cargarProgreso(new MemStorage())).toEqual(vacio());
  });
  it.each([
    ['JSON inválido', '{no json'],
    ['versión antigua', JSON.stringify({ version: 0, items: {} })],
    ['items no-objeto', JSON.stringify({ version: 1, items: [1, 2] })],
    ['item mal formado', JSON.stringify({ version: 1, items: { 'a#q:b': { ok: 'si' } } })],
    ['null', 'null'],
  ])('devuelve vacío con %s', (_n, valor) => {
    const s = new MemStorage();
    s.setItem(STORAGE_KEY, valor);
    expect(cargarProgreso(s)).toEqual(vacio());
  });
  it('no lanza si el almacenamiento falla', () => {
    expect(cargarProgreso(roto)).toEqual(vacio());
    expect(() => guardarProgreso(vacio(), roto)).not.toThrow();
  });
  it('no lanza si no hay almacenamiento (SSR)', () => {
    expect(cargarProgreso(undefined)).toEqual(vacio());
    expect(() => guardarProgreso(vacio(), undefined)).not.toThrow();
  });
});

describe('podar', () => {
  const ahora = new Date('2026-12-28T10:00:00Z');
  const base = registrar(vacio(), 'saa/05-clustering', [
    { itemId: 'q:vieja', concepto: 'k-means', ok: false },
    { itemId: 'q:nueva', concepto: 'k-means', ok: true },
    { itemId: 'ej:viejo', concepto: 'k-means', ok: false },
  ], ahora);
  const otroTema = registrar(base, 'saa/04-reduccion', [{ itemId: 'q:vieja', concepto: 'pca', ok: false }], ahora);

  it('quita las preguntas del tema que ya no existen y deja el resto', () => {
    const p = podar(otroTema, 'saa/05-clustering', 'q:', ['nueva']);
    expect(Object.keys(p.items).sort()).toEqual([
      'saa/04-reduccion#q:vieja', 'saa/05-clustering#ej:viejo', 'saa/05-clustering#q:nueva',
    ]);
    expect(puntuacionConcepto(podar(p, 'saa/05-clustering', 'ej:', []), 'saa/05-clustering', 'k-means')).toBe(1);
  });

  it('no modifica el progreso original', () => {
    podar(otroTema, 'saa/05-clustering', 'q:', []);
    expect(Object.keys(otroTema.items)).toHaveLength(4);
  });
});

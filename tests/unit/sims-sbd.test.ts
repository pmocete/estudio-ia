import { describe, it, expect } from 'vitest';
import { bloquesLeidos } from '../../src/sims/arquitectura.js';
import { vDeFuente } from '../../src/sims/introbd.js';
import { nMaximo, pasosDistribuido, ROADRUNNER } from '../../src/sims/escalabilidad.js';
import { mapear, barajar, TEXTOS, tiempos } from '../../src/sims/mapreduce.js';

describe('simuladores de SBD', () => {
  it('filas o columnas: bloques leídos de cada consulta (6 bloques de 8 celdas)', () => {
    const t = (f: string, q: string) => (bloquesLeidos(f, q) as Set<number>).size;
    expect([t('filas', 'media'), t('filas', 'grupo'), t('filas', 'uno')]).toEqual([6, 6, 1]);
    expect([t('columnas', 'media'), t('columnas', 'grupo'), t('columnas', 'uno')]).toEqual([1, 2, 6]);
  });

  it('las V de una fuente: 2000 camiones cada 5 s', () => {
    const r = vDeFuente({ dispositivos: 2000, cadaSeg: 5, bytes: 100, errores: 1 });
    expect(r.porSeg).toBe(400);
    expect(r.alDia).toBe(34_560_000);
    expect(r.malosDia).toBeCloseTo(345_600);
  });

  it('RSA con el Roadrunner: 217 cifras en un año, 222 con el doble', () => {
    const ano = ROADRUNNER * 365 * 86400;
    expect(nMaximo('rsa', ano)).toBe(217);
    expect(nMaximo('rsa', 2 * ano)).toBe(222);
    expect(nMaximo('2n', 1e12)).toBe(39);
    expect(nMaximo('n2', 1e12)).toBe(1e6);
  });

  it('media distribuida: m + K', () => {
    expect(pasosDistribuido(1e6, 1000)).toBe(2000);
    expect(pasosDistribuido(1e6, 1)).toBe(1e6 + 1);
  });

  it('contador de palabras: el combinador reduce los pares sin cambiar el resultado', () => {
    const sin = mapear(TEXTOS.red, false), con = mapear(TEXTOS.red, true);
    const total = (m: [string, number][][]) => m.reduce((s, p) => s + p.length, 0);
    expect(total(sin)).toBe(25);
    expect(total(con)).toBe(22);
    const cuenta = (m: [string, number][][]) => {
      const r: Record<string, number> = {};
      for (const g of barajar(m) as Map<string, number[]>[]) for (const [k, vs] of g) r[k] = vs.reduce((a, b) => a + b, 0);
      return r;
    };
    expect(cuenta(con)).toEqual(cuenta(sin));
    expect(cuenta(sin).el).toBe(5);
  });

  it('disco o memoria: 1 TB entre 20 nodos, 250 s de disco y 5 s de memoria', () => {
    expect(tiempos({ tb: 1, nodos: 20, pasadas: 1 })).toEqual({ hadoop: 250, spark: 250 });
    expect(tiempos({ tb: 1, nodos: 20, pasadas: 10 })).toEqual({ hadoop: 2500, spark: 295 });
  });
});

import { describe, it, expect } from 'vitest';
import { PEDIDOS, buscar, parsear, objectId, fechaDe } from '../../src/sims/mongo.js';
import { trocear, colocar, cap, recomendar } from '../../src/sims/nosql.js';
import { bloquesLeidos } from '../../src/sims/arquitectura.js';
import { vDeFuente } from '../../src/sims/introbd.js';
import { nMaximo, pasosDistribuido, ROADRUNNER } from '../../src/sims/escalabilidad.js';
import { mapear, barajar, TEXTOS, tiempos, reductor } from '../../src/sims/mapreduce.js';
import { cargas, simular, servido, HORAS } from '../../src/sims/procesamiento.js';
import { medir, origenes, afectados, loteSucio, limpiar } from '../../src/sims/calidad.js';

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

  it('contador de palabras: el hash reparte las claves entre los dos reductores', () => {
    for (const t of Object.values(TEXTOS)) {
      const usados = new Set(t.join(' ').split(' ').map(reductor));
      expect(usados.size).toBe(2);
    }
  });

  it('completa o incremental: la completa crece cada día y la incremental no', () => {
    const r = cargas({ inicial: 1000, nuevas: 50, modificadas: 5, dias: 30 });
    expect(r.completa[0]).toBe(1000);
    expect(r.incremental[0]).toBe(1000);
    expect(r.completa[30]).toBe(2500);
    expect(r.incremental[30]).toBe(55);
  });

  it('streaming: con capacidad de sobra la latencia es baja; sin ella, crece', () => {
    const ok = simular({ llegada: 5, capacidad: 10, modo: 'streaming' });
    const media = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
    expect(media(ok.lat)).toBeLessThan(1);
    const lento = simular({ llegada: 10, capacidad: 5, modo: 'streaming' });
    const n = lento.lat.length;
    expect(media(lento.lat.slice(-10))).toBeGreaterThan(media(lento.lat.slice(0, 10)) + 10);
    const b = simular({ llegada: 5, capacidad: 10, modo: 'batch', intervalo: 30 });
    expect(b.lat.length).toBe(ok.lat.length);
    expect(Math.min(...b.lat)).toBeGreaterThan(0);
    expect(media(b.lat)).toBeGreaterThan(10);
    expect(n).toBeGreaterThan(0);
  });

  it('Lambda corrige el error en cada recálculo batch; Kappa solo con replay', () => {
    const fin = (r: { verdad: number[]; muestra: number[] }) => r.muestra[HORAS - 1] - r.verdad[HORAS - 1];
    expect(fin(servido({ arquitectura: 'lambda', arreglo: 72 }))).toBeGreaterThan(0);
    const l = servido({ arquitectura: 'lambda', arreglo: 72 });
    const err = (h: number) => l.muestra[h] - l.verdad[h];
    expect(err(24)).toBeLessThan(err(23)); // el recálculo de las 24 h borra el error acumulado
    const k = servido({ arquitectura: 'kappa', arreglo: 72 });
    expect(k.muestra[71] - k.verdad[71]).toBeGreaterThan(fin(l)); // sin capa batch, el error se acumula
    expect(fin(servido({ arquitectura: 'kappa', arreglo: 60, replay: true }))).toBe(0);
    expect(fin(servido({ arquitectura: 'kappa', arreglo: 60, replay: false }))).toBeGreaterThan(0);
    expect(fin(servido({ arquitectura: 'lambda', arreglo: 60 }))).toBeLessThan(fin(l));
  });

  it('calidad: un 9999 entre quinientos dispara la media; los negativos la bajan', () => {
    const base = medir({});
    expect(base.mediaMedida).toBeCloseTo(base.mediaReal, 9);
    expect(medir({ centinela: 0.2 }).mediaMedida).toBeGreaterThan(base.mediaReal + 15);
    expect(medir({ negativos: 1 }).mediaMedida).toBeLessThan(base.mediaReal);
  });

  it('linaje: orígenes del informe y afectados por el bruto', () => {
    expect([...origenes('informe')].sort()).toEqual(['almacenes', 'bruto', 'escaneres', 'limpios', 'retrasos', 'web']);
    expect([...afectados('bruto')].sort()).toEqual(['informe', 'limpios', 'modelo', 'panel', 'retrasos']);
    expect(origenes('escaneres').size).toBe(0);
  });

  it('reglas de limpieza: 2040 → 1945 filas, y el between sin nulos se lleva los no entregados', () => {
    const lote = loteSucio();
    expect(limpiar(lote).map((p) => p.filas.length)).toEqual([2040, 2000, 2000, 1982, 1945]);
    expect(limpiar(lote, { conservarNulos: false }).at(-1)!.filas.length).toBeLessThan(1700);
  });

  it('sharding: por ciudad un trozo enorme, por hash casi iguales; las copias van a nodos distintos', () => {
    expect(trocear('ciudad').map((t) => t.n)).toEqual([480, 216, 192, 120, 108, 84]);
    const h = trocear('hash').map((t) => t.n);
    expect(Math.max(...h) - Math.min(...h)).toBeLessThan(30);
    for (const ns of colocar(4, 3)) expect(new Set(ns).size).toBe(3);
  });

  it('CAP: en CP el lado B rechaza; en AP se puede vender lo que no hay', () => {
    const cp = cap('CP', ['cortar', 'vender-A', 'vender-B', 'vender-B', 'unir']);
    expect([cp.a, cp.b, cp.ventas]).toEqual([2, 2, 1]);
    const ap = cap('AP', ['cortar', 'vender-A', 'vender-A', 'vender-B', 'vender-B', 'unir']);
    expect([ap.ventas, ap.sobreventa, ap.a]).toEqual([4, 1, -1]);
  });

  it('guía: cada caso a su sitio', () => {
    expect(recomendar({ estructura: 'cambia', quien: 'nadie', crece: 'mucho', desfase: 'si' }).sitio).toMatch(/Data lake/);
    expect(recomendar({ estructura: 'fija', quien: 'informe', crece: 'mucho', desfase: 'si' }).sitio).toBe('Data warehouse');
    expect(recomendar({ estructura: 'fija', quien: 'app', crece: 'poco', desfase: 'no' }).sitio).toBe('Base relacional');
    expect(recomendar({ estructura: 'cambia', quien: 'app', crece: 'mucho', desfase: 'si' }).sitio).toBe('NoSQL documental distribuido');
  });

  it('mini-Mongo: filtros, tipos mezclados, orden y proyección como en MongoDB', () => {
    const ids = (f: string) => buscar(PEDIDOS, parsear(f)).map((d: any) => d._id);
    expect(ids('{ total: { $gt: 100 } }')).toEqual([1001, 1004, 1007, 1010]);
    expect(ids('{ "lineas.producto": "Vacunas" }')).toEqual([1002, 1012]);
    expect(ids('{ total: { $not: { $gt: 100 } } }')).toContain(1005); // un texto nunca es > 100
    expect(ids('{ total: { gt: 100 } }')).toEqual([]); // sin $: igualdad con un documento
    expect(ids('{ creado: { $gte: ISODate("2026-10-05") } }')).toEqual([1009, 1010, 1011, 1012]);
    expect(buscar(PEDIDOS, {}, { orden: { total: 1 } }).slice(-2).map((d: any) => d.total)).toEqual(['17', '54.90']);
    expect(() => buscar(PEDIDOS, {}, { proyeccion: { cliente: 1, total: 0 } })).toThrow(/mezclar/);
    expect(buscar(PEDIDOS, { _id: 1004 }, { proyeccion: { cliente: 1, 'entrega.fecha': 1, _id: 0 } })).toEqual([{ cliente: 'Iván Soler' }]);
    expect(buscar(PEDIDOS, { _id: 1001 }, { proyeccion: { _id: 1 } })).toEqual([{ _id: 1001 }]);
    expect(ids('{ etiquetas: { $elemMatch: { $eq: "frio" } } }')).toEqual([1002, 1008, 1012]);
    expect(ids('{ etiquetas: { $all: [] } }')).toEqual([]);
    expect(ids('{ temperatura_max_c: { $ne: 8 } }')).toContain(1001); // $ne deja pasar a quien no tiene el campo
    expect(() => parsear('{ entrega.intentos: 2 }')).toThrow(/comillas/);
  });

  it('ObjectId: 24 cifras con la fecha en las 8 primeras', () => {
    const h = objectId(1781468800, 'a4259a187d', 0x8df660);
    expect(h).toBe('6a2f0e80a4259a187d8df660');
    expect(fechaDe(h).toISOString()).toBe('2026-06-14T20:26:40.000Z');
  });
});

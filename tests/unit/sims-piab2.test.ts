import { describe, it, expect } from 'vitest';
import { DATOS, ordenar, recuperar, evaluar, verificar, trocear, FICHA, CABECERA, rrf, grafo, voraz } from '../../src/sims/rag.js';

const dist = DATOS.filtro.find((f: { id: string }) => f.id === 'descuento').dist;

describe('PIA·B 2: simuladores de RAG', () => {
  it('la búsqueda por palabras no encuentra el fragmento de la piscina y la semántica sí', () => {
    const b = DATOS.brecha.find((x: { id: string }) => x.id === 'piscina');
    expect(b.ilike).toEqual([]);
    expect(ordenar(b.dist)[0]).toBe('TEC-01');
  });
  it('sin filtro hay fuga; filtrando después del LIMIT te quedas sin nada; con WHERE sale el comercial', () => {
    expect(recuperar(dist, 'sin', 'comercial', 1).prompt).toEqual(['GER-01']);
    expect(recuperar(dist, 'post', 'comercial', 1)).toEqual({ bd: ['GER-01'], prompt: [] });
    expect(recuperar(dist, 'pre', 'comercial', 1).prompt).toEqual(['COM-01']);
    for (const k of [1, 2, 3, 4]) expect(recuperar(dist, 'pre', 'comercial', k).prompt.every((c: string) => c.startsWith('COM'))).toBe(true);
  });
  it('el umbral cambia el equilibrio entre aciertos y rechazos', () => {
    expect(evaluar(null, 3)).toMatchObject({ hits: 6, nom: 6, rech: 0, adv: 4 });
    expect(evaluar(0.45, 3)).toMatchObject({ hits: 6, rech: 3 });
    expect(evaluar(0.1, 3).hits).toBeLessThan(6);
  });
  it('la verificación de citas', () => {
    const rec = ['TEC-01', 'TEC-04'];
    expect(verificar({ estado: 'RESPONDIDO', respuesta: 'x', citas: ['TEC-01'] }, rec).estado).toBe('RESPONDIDO');
    expect(verificar({ estado: 'RESPONDIDO', respuesta: 'x', citas: ['DOC-999'] }, rec).estado).toBe('NO_DATA');
    expect(verificar({ estado: 'RESPONDIDO', respuesta: 'x', citas: [] }, rec).estado).toBe('NO_DATA');
    expect(verificar({ estado: 'NO_DATA', respuesta: 'x', citas: ['TEC-01'] }, rec).citas).toEqual([]);
    expect(verificar(null, rec).estado).toBe('NO_DATA');
  });
  it('trocear cubre todo el texto, no parte palabras y el solapamiento repite texto', () => {
    for (const [t, s] of [[80, 0], [160, 0], [160, 48], [400, 120]]) {
      const tz = trocear(FICHA, t, s);
      expect(tz[0].ini).toBe(0);
      expect(tz.at(-1).fin).toBe(FICHA.length);
      for (let i = 1; i < tz.length; i++) {
        expect(tz[i].ini).toBeGreaterThan(tz[i - 1].ini);
        expect(tz[i].ini).toBeLessThanOrEqual(tz[i - 1].fin + 2);
        expect(/\s/.test(FICHA[tz[i].ini])).toBe(false);
      }
      for (const z of tz) expect(z.fin - z.ini).toBeLessThanOrEqual(t);
    }
    const sin = trocear(FICHA, 160, 0), con = trocear(FICHA, 160, 48);
    expect(con.length).toBeGreaterThan(sin.length);
    const util = (tz: { ini: number; fin: number }[], cab: boolean) => tz.some(({ ini, fin }) => { const x = (cab ? CABECERA : '') + FICHA.slice(ini, fin); return x.includes('100 ciclos') && x.includes('Serie Cumbre'); });
    expect(util(sin, false)).toBe(false);
    expect(util(sin, true)).toBe(true);
  });
  it('RRF: 1/(k+pos) sumado; el que sale en las dos listas gana', () => {
    const r = rrf([['A', 'B'], ['B']], 60);
    expect(r[0].codigo).toBe('B');
    expect(r[0].puntos).toBeCloseTo(1 / 62 + 1 / 61);
    for (const q of DATOS.hibrida) expect(rrf([q.semantico, q.lexico])[0].codigo).toBe(q.esperado);
  });
  it('la búsqueda voraz en el grafo calcula menos distancias que mirarlas todas', () => {
    let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const P = Array.from({ length: 300 }, () => [r(), r()]);
    const g = grafo(P, P.map((_: unknown, i: number) => i), 5);
    const res = voraz(P, g, 0, [0.5, 0.5]);
    expect(res.calculos).toBeLessThan(300);
    expect(res.camino[0]).toBe(0);
  });
});

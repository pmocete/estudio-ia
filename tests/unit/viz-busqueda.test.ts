import { describe, it, expect } from 'vitest';
import { buscar, manhattan, MAPAS, parsearMapa, vecinos, type Algoritmo, type Mapa } from '../../src/lib/viz/busqueda';

const ALGS: Algoritmo[] = ['anchura', 'profundidad', 'coste', 'voraz', 'aestrella'];
const mapa = (id: string) => parsearMapa(MAPAS.find((m) => m.id === id)!.texto);

function caminoValido(m: Mapa, camino: number[]) {
  expect(camino[0]).toBe(m.inicio);
  expect(camino.at(-1)).toBe(m.meta);
  for (let k = 1; k < camino.length; k++) {
    expect(vecinos(m, camino[k - 1])).toContain(camino[k]);
    expect(m.muro[camino[k]]).toBe(false);
  }
}

/** Coste mínimo por Dijkstra "de libro" (sin la implementación a probar). */
function costeMinimo(m: Mapa): number {
  const d = new Array(m.filas * m.cols).fill(Infinity);
  d[m.inicio] = 0;
  const hechos = new Set<number>();
  for (;;) {
    let u = -1;
    for (let i = 0; i < d.length; i++) if (!hechos.has(i) && d[i] < Infinity && (u < 0 || d[i] < d[u])) u = i;
    if (u < 0) return Infinity;
    if (u === m.meta) return d[u];
    hechos.add(u);
    for (const v of vecinos(m, u)) d[v] = Math.min(d[v], d[u] + m.coste[v]);
  }
}

describe('parsearMapa', () => {
  it('lee dimensiones, muros, barro, inicio y meta', () => {
    const m = parsearMapa('S.~\n.#G');
    expect([m.filas, m.cols]).toEqual([2, 3]);
    expect(m.muro).toEqual([false, false, false, false, true, false]);
    expect(m.coste[2]).toBe(5);
    expect([m.inicio, m.meta]).toEqual([0, 5]);
  });
  it('rechaza mapas sin S o G, con filas desiguales o caracteres raros', () => {
    expect(() => parsearMapa('...\n..G')).toThrow();
    expect(() => parsearMapa('S..\n.G')).toThrow();
    expect(() => parsearMapa('S.x\n..G')).toThrow();
  });
});

describe('buscar en los mapas del visualizador', () => {
  for (const { id } of MAPAS) {
    const m = mapa(id);
    const optimo = costeMinimo(m);
    describe(id, () => {
      for (const alg of ALGS) {
        it(`${alg}: encuentra un camino válido y sus pasos son coherentes`, () => {
          const r = buscar(m, alg);
          expect(r.camino).not.toBeNull();
          caminoValido(m, r.camino!);
          expect(r.coste).toBeGreaterThanOrEqual(optimo);
          expect(r.pasos).toHaveLength(r.expandidos);
          expect(new Set(r.pasos.map((p) => p.expandido)).size).toBe(r.expandidos);
          expect(r.pasos.at(-1)!.expandido).toBe(m.meta);
          for (const p of r.pasos) expect(p.frontera.every((x) => !m.muro[x])).toBe(true);
        });
      }
      it('coste uniforme y A* dan el coste óptimo, y A* expande como mucho los mismos nodos', () => {
        const ucs = buscar(m, 'coste');
        const a = buscar(m, 'aestrella');
        expect(ucs.coste).toBe(optimo);
        expect(a.coste).toBe(optimo);
        expect(a.expandidos).toBeLessThanOrEqual(ucs.expandidos);
      });
      it('anchura da el camino con menos pasos', () => {
        const bfs = buscar(m, 'anchura');
        const minPasos = costeMinimo({ ...m, coste: m.coste.map(() => 1) });
        expect(bfs.camino!.length - 1).toBe(minPasos);
      });
    });
  }

  it('en el mapa con barro, anchura atraviesa el barro y sale más cara que coste uniforme', () => {
    const m = mapa('barro');
    expect(buscar(m, 'anchura').coste!).toBeGreaterThan(buscar(m, 'coste').coste!);
  });
  it('en el barro, la voraz expande poquísimo pero da un camino más caro que A*', () => {
    const m = mapa('barro');
    expect(buscar(m, 'voraz').expandidos).toBeLessThan(buscar(m, 'aestrella').expandidos);
    expect(buscar(m, 'voraz').coste!).toBeGreaterThan(buscar(m, 'aestrella').coste!);
  });
  it('con costes iguales, anchura y coste uniforme expanden lo mismo; A* menos', () => {
    const m = mapa('muro');
    expect(buscar(m, 'anchura').expandidos).toBe(buscar(m, 'coste').expandidos);
    expect(buscar(m, 'aestrella').expandidos).toBeLessThan(buscar(m, 'coste').expandidos);
  });
  it('sin salida, todos devuelven camino null', () => {
    const m = parsearMapa('S.#..\n..#.G\n..#..');
    for (const alg of ALGS) {
      const r = buscar(m, alg);
      expect(r.camino).toBeNull();
      expect(r.coste).toBeNull();
      expect(r.expandidos).toBe(6);
    }
  });
  it('si el inicio es la meta... no puede: el mapa exige S y G distintas; con G al lado, coste 1', () => {
    const m = parsearMapa('SG');
    for (const alg of ALGS) expect(buscar(m, alg).coste).toBe(1);
  });
  it('manhattan nunca sobreestima el coste real (admisible) en los mapas', () => {
    for (const { id } of MAPAS) {
      const m = mapa(id);
      for (let i = 0; i < m.muro.length; i++) {
        if (m.muro[i]) continue;
        const real = costeMinimo({ ...m, inicio: i });
        if (real < Infinity) expect(manhattan(m, i)).toBeLessThanOrEqual(real);
      }
    }
  });
});

import { describe, it, expect } from 'vitest';
import { aAdyacencia, bfs, componentes, contarAristas, entradaPython, listaPython, type Mapa } from '../../src/lib/viz/grafos';

// Los valores esperados se obtuvieron ejecutando el código Python del tema y NetworkX 3.6 con los mismos mapas.
const T: Mapa = [
  [0, 0, 1, 0],
  [0, 1, 0, 0],
  [0, 0, 0, 1],
  [1, 0, 0, 0],
];
const k = (f: number, c: number) => `${f},${c}`;

describe('del mapa al diccionario de adyacencia', () => {
  it('4 direcciones: mismos vecinos, en el mismo orden que Python', () => {
    const g = aAdyacencia(T, '4');
    expect(g.size).toBe(12);
    expect(contarAristas(g, false)).toBe(12);
    expect(g.get(k(0, 0))).toEqual([k(1, 0), k(0, 1)]);
    expect(g.get(k(1, 2))).toEqual([k(2, 2), k(1, 3)]);
    expect(g.get(k(2, 1))).toEqual([k(3, 1), k(2, 0), k(2, 2)]);
    expect(g.has(k(0, 2))).toBe(false); // los muros no son nodos
    expect(entradaPython(k(0, 0), g.get(k(0, 0))!)).toBe('(0, 0): [(1, 0), (0, 1)]');
  });
  it('8 direcciones y solo avance (dirigido)', () => {
    const g8 = aAdyacencia(T, '8');
    expect(contarAristas(g8, false)).toBe(22);
    expect(g8.get(k(1, 2))).toEqual([k(2, 2), k(1, 3), k(0, 1), k(0, 3), k(2, 1)]);
    const gd = aAdyacencia(T, 'avance');
    expect(contarAristas(gd, true)).toBe(12);
    expect(gd.get(k(2, 1))).toEqual([k(2, 2), k(3, 1)]);
  });
  it('casillas aisladas y componentes', () => {
    const I: Mapa = [[0, 1, 0], [1, 0, 1], [0, 1, 0]];
    const g = aAdyacencia(I, '4');
    expect([...g.values()].every((vs) => vs.length === 0)).toBe(true);
    expect(componentes(g)).toHaveLength(5);
    expect(contarAristas(aAdyacencia(I, '8'), false)).toBe(4);
    expect(componentes(aAdyacencia(T, '4'))).toHaveLength(1);
  });
});

describe('búsqueda en anchura', () => {
  it('descubre los nodos en el mismo orden que el dict padre de Python', () => {
    const r = bfs(aAdyacencia(T, '4'), k(0, 0), k(3, 3));
    expect([...r.padre.keys()]).toEqual([k(0, 0), k(1, 0), k(0, 1), k(2, 0), k(2, 1), k(3, 1), k(2, 2), k(3, 2), k(1, 2), k(3, 3), k(1, 3)]);
    expect(r.camino).toEqual([k(0, 0), k(1, 0), k(2, 0), k(2, 1), k(3, 1), k(3, 2), k(3, 3)]);
    expect(r.camino!.length - 1).toBe(6); // nx.shortest_path_length
    expect(listaPython(r.pasos[0].cola)).toBe('[(1, 0), (0, 1)]');
  });
  it('sin meta da las distancias de nx.single_source_shortest_path_length', () => {
    const r = bfs(aAdyacencia(T, '4'), k(0, 0));
    expect(Object.fromEntries(r.distancia)).toEqual({
      [k(0, 0)]: 0, [k(1, 0)]: 1, [k(0, 1)]: 1, [k(2, 0)]: 2, [k(2, 1)]: 3, [k(3, 1)]: 4,
      [k(2, 2)]: 4, [k(3, 2)]: 5, [k(1, 2)]: 5, [k(3, 3)]: 6, [k(1, 3)]: 6, [k(0, 3)]: 7,
    });
    expect(r.camino).toBeNull();
  });
  it('en el grafo dirigido y cuando no hay camino', () => {
    expect(bfs(aAdyacencia(T, 'avance'), k(0, 0), k(3, 3)).camino).toEqual([k(0, 0), k(1, 0), k(2, 0), k(2, 1), k(2, 2), k(3, 2), k(3, 3)]);
    expect(bfs(aAdyacencia(T, 'avance'), k(3, 3), k(0, 0)).camino).toBeNull();
  });
});

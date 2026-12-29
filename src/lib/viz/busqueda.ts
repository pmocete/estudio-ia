/**
 * Búsqueda en una cuadrícula: anchura, profundidad, coste uniforme, voraz y A*.
 * Lógica pura (sin DOM) para el visualizador del tema 3 de MIA.
 *
 * Mapa en texto: '.' libre (coste 1), '~' barro (coste 5), '#' muro, 'S' inicio, 'G' meta.
 * Todas las variantes son búsqueda en grafo: un nodo se expande como mucho una vez
 * y el test de meta se hace al expandir (así anchura, coste uniforme y A* se comparan igual).
 */

export type Algoritmo = 'anchura' | 'profundidad' | 'coste' | 'voraz' | 'aestrella';
export type Celda = [fila: number, col: number];

export interface Mapa {
  filas: number;
  cols: number;
  muro: boolean[];
  coste: number[]; // coste de ENTRAR en la celda
  inicio: number;
  meta: number;
}

export interface Paso {
  expandido: number;
  frontera: number[]; // nodos en la frontera DESPUÉS de expandir
}

export interface Resultado {
  pasos: Paso[];
  camino: number[] | null; // del inicio a la meta, ambos incluidos
  coste: number | null;
  expandidos: number;
}

export const COSTE_BARRO = 5;

export const NOMBRES: Record<Algoritmo, string> = {
  anchura: 'Anchura (BFS)',
  profundidad: 'Profundidad (DFS)',
  coste: 'Coste uniforme (UCS)',
  voraz: 'Voraz',
  aestrella: 'A*',
};

export function parsearMapa(texto: string): Mapa {
  const lineas = texto.trim().split('\n').map((l) => l.trim());
  const filas = lineas.length;
  const cols = lineas[0].length;
  if (lineas.some((l) => l.length !== cols)) throw new Error('Todas las filas del mapa deben medir lo mismo');
  const muro: boolean[] = [];
  const coste: number[] = [];
  let inicio = -1;
  let meta = -1;
  lineas.forEach((l, f) =>
    [...l].forEach((ch, c) => {
      const i = f * cols + c;
      muro.push(ch === '#');
      coste.push(ch === '~' ? COSTE_BARRO : 1);
      if (ch === 'S') inicio = i;
      if (ch === 'G') meta = i;
      if (!'.#~SG'.includes(ch)) throw new Error(`Carácter no válido en el mapa: ${ch}`);
    }),
  );
  if (inicio < 0 || meta < 0) throw new Error('El mapa necesita una S y una G');
  return { filas, cols, muro, coste, inicio, meta };
}

export const celda = (m: Mapa, i: number): Celda => [Math.floor(i / m.cols), i % m.cols];

/** Vecinos en orden fijo: norte, este, sur, oeste. */
export function vecinos(m: Mapa, i: number): number[] {
  const [f, c] = celda(m, i);
  const res: number[] = [];
  for (const [df, dc] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
    const nf = f + df;
    const nc = c + dc;
    if (nf < 0 || nf >= m.filas || nc < 0 || nc >= m.cols) continue;
    const j = nf * m.cols + nc;
    if (!m.muro[j]) res.push(j);
  }
  return res;
}

/** Distancia Manhattan hasta la meta: admisible porque cada paso cuesta al menos 1. */
export function manhattan(m: Mapa, i: number): number {
  const [f, c] = celda(m, i);
  const [mf, mc] = celda(m, m.meta);
  return Math.abs(f - mf) + Math.abs(c - mc);
}

/** Montículo de mínimos sobre [prioridad, desempate, nodo, g]. */
class Monticulo {
  private a: [number, number, number, number][] = [];
  get size() { return this.a.length; }
  push(x: [number, number, number, number]) {
    const a = this.a;
    a.push(x);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (menor(a[i], a[p])) { [a[i], a[p]] = [a[p], a[i]]; i = p; } else break;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop()!;
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && menor(a[l], a[m])) m = l;
        if (r < a.length && menor(a[r], a[m])) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
  nodos() { return this.a.map((x) => x[2]); }
}
const menor = (x: [number, number, number, number], y: [number, number, number, number]) =>
  x[0] < y[0] || (x[0] === y[0] && x[1] < y[1]);

export function buscar(m: Mapa, alg: Algoritmo): Resultado {
  const padre = new Map<number, number>();
  const cerrados = new Set<number>();
  const pasos: Paso[] = [];
  const final = (objetivo: number | null): Resultado => {
    if (objetivo === null) return { pasos, camino: null, coste: null, expandidos: cerrados.size };
    const camino = [objetivo];
    while (camino[0] !== m.inicio) camino.unshift(padre.get(camino[0])!);
    const coste = camino.slice(1).reduce((s, i) => s + m.coste[i], 0);
    return { pasos, camino, coste, expandidos: cerrados.size };
  };

  if (alg === 'anchura' || alg === 'profundidad') {
    // Cola (FIFO) o pila (LIFO); se apunta el padre al descubrir.
    const pendientes: number[] = [m.inicio];
    const vistos = new Set<number>([m.inicio]);
    while (pendientes.length > 0) {
      const n = alg === 'anchura' ? pendientes.shift()! : pendientes.pop()!;
      if (cerrados.has(n)) continue;
      cerrados.add(n);
      if (n === m.meta) { pasos.push({ expandido: n, frontera: [...pendientes] }); return final(n); }
      const hijos = vecinos(m, n);
      // En la pila se meten al revés para que el primero en salir sea el norte, como en la cola.
      for (const v of alg === 'profundidad' ? [...hijos].reverse() : hijos) {
        if (alg === 'anchura') {
          if (vistos.has(v)) continue;
          vistos.add(v);
          padre.set(v, n);
          pendientes.push(v);
        } else if (!cerrados.has(v)) {
          padre.set(v, n);
          pendientes.push(v);
        }
      }
      pasos.push({ expandido: n, frontera: [...new Set(pendientes)].filter((x) => !cerrados.has(x)) });
    }
    return final(null);
  }

  // Coste uniforme, voraz y A*: cola de prioridad.
  const prioridad = (g: number, i: number) =>
    alg === 'coste' ? g : alg === 'voraz' ? manhattan(m, i) : g + manhattan(m, i);
  const mejorG = new Map<number, number>([[m.inicio, 0]]);
  const cola = new Monticulo();
  let orden = 0;
  cola.push([prioridad(0, m.inicio), orden++, m.inicio, 0]);
  while (cola.size > 0) {
    const [, , n, g] = cola.pop();
    if (cerrados.has(n)) continue;
    cerrados.add(n);
    if (n === m.meta) { pasos.push({ expandido: n, frontera: fronteraAbierta(cola, cerrados) }); return final(n); }
    for (const v of vecinos(m, n)) {
      if (cerrados.has(v)) continue;
      const gv = g + m.coste[v];
      if (alg !== 'voraz' && gv >= (mejorG.get(v) ?? Infinity)) continue;
      if (alg === 'voraz' && mejorG.has(v)) continue; // la voraz no mejora caminos: se queda con el primero
      mejorG.set(v, gv);
      padre.set(v, n);
      cola.push([prioridad(gv, v), orden++, v, gv]);
    }
    pasos.push({ expandido: n, frontera: fronteraAbierta(cola, cerrados) });
  }
  return final(null);
}

const fronteraAbierta = (cola: Monticulo, cerrados: Set<number>) => [...new Set(cola.nodos())].filter((x) => !cerrados.has(x));

export const MAPAS: { id: string; nombre: string; texto: string }[] = [
  {
    id: 'muro',
    nombre: 'Un muro que hay que rodear',
    texto: `
.....................
.....................
..........#..........
..........#..........
..........#..........
.S........#.......G..
..........#..........
..........#..........
..........#..........
.....................
.....................`,
  },
  {
    id: 'barro',
    nombre: 'Barro en medio (cuesta 5)',
    texto: `
.....................
.....................
.......~~~~~~~.......
.......~~~~~~~.......
.......~~~~~~~.......
.S.....~~~~~~~....G..
.......~~~~~~~.......
.......~~~~~~~.......
.......~~~~~~~.......
.....................
.....................`,
  },
  {
    id: 'callejon',
    nombre: 'Un callejón sin salida',
    texto: `
.....................
.....................
....#########........
............#........
............#........
.S..........#.....G..
............#........
............#........
....#########........
.....................
.....................`,
  },
];

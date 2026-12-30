/**
 * De una cuadrícula (array 2D de 0 y 1) a un grafo, y búsqueda en anchura sobre él.
 * Lógica pura (sin DOM) para los simuladores del tema 10 de PIA·A.
 *
 * Todo imita, paso a paso, el código Python del tema: el diccionario de adyacencia se
 * construye recorriendo filas y columnas en orden y probando las direcciones en el
 * orden de DIRECCIONES, y la BFS usa una cola (deque) y un diccionario de padres.
 * Así lo que muestra el simulador coincide con lo que imprime Python.
 */

export type Mapa = number[][]; // 0 = libre; cualquier otro valor = muro
export type Celda = [fila: number, col: number];
export type Modo = '4' | '8' | 'avance';

/** Desplazamientos (df, dc) que se prueban, en el orden del código Python del tema. */
export const DIRECCIONES: Record<Modo, Celda[]> = {
  '4': [[-1, 0], [1, 0], [0, -1], [0, 1]], // arriba, abajo, izquierda, derecha
  '8': [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]],
  avance: [[0, 1], [1, 0]], // solo derecha y abajo: el grafo es dirigido
};

export const esDirigido = (modo: Modo) => modo === 'avance';

/** Clave de una celda, como texto: '0,1'. */
export const clave = (f: number, c: number) => `${f},${c}`;
export const deClave = (k: string): Celda => k.split(',').map(Number) as Celda;
/** La celda como la escribe Python: (0, 1). */
export const tupla = (k: string) => `(${k.replace(',', ', ')})`;

/** Diccionario de adyacencia {celda libre: [vecinas libres]}, con el orden de inserción de Python. */
export function aAdyacencia(mapa: Mapa, modo: Modo = '4'): Map<string, string[]> {
  const filas = mapa.length;
  const cols = mapa[0]?.length ?? 0;
  const ady = new Map<string, string[]>();
  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < cols; c++) {
      if (mapa[f][c] !== 0) continue;
      const vecinos: string[] = [];
      for (const [df, dc] of DIRECCIONES[modo]) {
        const nf = f + df;
        const nc = c + dc;
        if (nf >= 0 && nf < filas && nc >= 0 && nc < cols && mapa[nf][nc] === 0) vecinos.push(clave(nf, nc));
      }
      ady.set(clave(f, c), vecinos);
    }
  }
  return ady;
}

/** Número de aristas: en un grafo no dirigido, A–B y B–A son la misma. */
export function contarAristas(ady: Map<string, string[]>, dirigido: boolean): number {
  let total = 0;
  for (const vs of ady.values()) total += vs.length;
  return dirigido ? total : total / 2;
}

/** Componentes conexas (grafo no dirigido), cada una en el orden en que la recorre una BFS. */
export function componentes(ady: Map<string, string[]>): string[][] {
  const vistos = new Set<string>();
  const res: string[][] = [];
  for (const inicio of ady.keys()) {
    if (vistos.has(inicio)) continue;
    const comp: string[] = [];
    const cola = [inicio];
    vistos.add(inicio);
    while (cola.length) {
      const n = cola.shift()!;
      comp.push(n);
      for (const v of ady.get(n) ?? []) {
        if (!vistos.has(v)) { vistos.add(v); cola.push(v); }
      }
    }
    res.push(comp);
  }
  return res;
}

export interface PasoBFS {
  sacado: string; // el nodo que sale de la cola (popleft)
  nuevos: string[]; // vecinos descubiertos en este paso (entran en la cola)
  cola: string[]; // la cola DESPUÉS del paso
}

export interface ResultadoBFS {
  pasos: PasoBFS[];
  padre: Map<string, string | null>; // en orden de descubrimiento, como el dict de Python
  distancia: Map<string, number>;
  camino: string[] | null; // del inicio a la meta, ambos incluidos
}

/**
 * Búsqueda en anchura, igual que la función bfs del tema:
 * se saca de la cola, se para si es la meta, y cada vecino no visto se apunta en padre y entra en la cola.
 * Sin meta, recorre todo lo alcanzable.
 */
export function bfs(ady: Map<string, string[]>, inicio: string, meta: string | null = null): ResultadoBFS {
  const cola = [inicio];
  const padre = new Map<string, string | null>([[inicio, null]]);
  const distancia = new Map<string, number>([[inicio, 0]]);
  const pasos: PasoBFS[] = [];
  while (cola.length) {
    const actual = cola.shift()!;
    if (actual === meta) { pasos.push({ sacado: actual, nuevos: [], cola: [...cola] }); break; }
    const nuevos: string[] = [];
    for (const v of ady.get(actual) ?? []) {
      if (padre.has(v)) continue;
      padre.set(v, actual);
      distancia.set(v, distancia.get(actual)! + 1);
      cola.push(v);
      nuevos.push(v);
    }
    pasos.push({ sacado: actual, nuevos, cola: [...cola] });
  }
  let camino: string[] | null = null;
  if (meta !== null && padre.has(meta)) {
    camino = [];
    for (let n: string | null = meta; n !== null; n = padre.get(n)!) camino.unshift(n);
  }
  return { pasos, padre, distancia, camino };
}

/** Una entrada del diccionario como la imprime Python: (0, 0): [(0, 1), (1, 0)] */
export const entradaPython = (k: string, vs: string[]) => `${tupla(k)}: [${vs.map(tupla).join(', ')}]`;

/** Una lista de celdas como la imprime Python: [(0, 0), (0, 1)] o deque([...]). */
export const listaPython = (ks: string[]) => `[${ks.map(tupla).join(', ')}]`;

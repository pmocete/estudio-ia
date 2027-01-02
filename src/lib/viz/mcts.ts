// Búsqueda de Monte Carlo en árboles (UCT) sobre el tres en raya, paso a paso, para el simulador del tema 5 de MIA.
// Es la misma versión que la celda de la página: selección con UCB1, expansión de una jugada al azar, partida al
// azar hasta el final y retropropagación (1 punto si gana quien hizo la jugada que lleva al nodo, 0,5 si empate).
import { ganador, terminal, turno, libres, mover, type Tablero, type Ficha } from './tresenraya';

export interface NodoM {
  t: Tablero;
  padre: NodoM | null;
  jugada: number | null;   // casilla que lleva del padre a este nodo
  hijos: NodoM[];
  sinProbar: number[];
  n: number;
  v: number;
}

export interface Traza {
  camino: number[];          // jugadas elegidas por selección, desde la raíz
  expandida: number | null;  // jugada añadida en la expansión (null si se llegó a un final)
  simulacion: number[];      // jugadas al azar de la simulación
  resultado: Ficha | null;   // quién ganó la partida simulada (null = empate)
  final: Tablero;            // tablero al acabar la simulación
}

export function crearNodo(t: Tablero, padre: NodoM | null = null, jugada: number | null = null): NodoM {
  return { t, padre, jugada, hijos: [], sinProbar: terminal(t) ? [] : libres(t), n: 0, v: 0 };
}

export const ucb = (v: number, n: number, nPadre: number, c: number) => v / n + c * Math.sqrt(Math.log(nPadre) / n);

/** Una iteración completa de MCTS sobre el árbol `raiz`. `r` da números en [0, 1). */
export function iterar(raiz: NodoM, c: number, r: () => number): Traza {
  let nodo = raiz;
  const camino: number[] = [];
  while (nodo.sinProbar.length === 0 && nodo.hijos.length > 0) {                  // 1. selección
    const padre = nodo;
    nodo = padre.hijos.reduce((a, b) => (ucb(b.v, b.n, padre.n, c) > ucb(a.v, a.n, padre.n, c) ? b : a));
    camino.push(nodo.jugada!);
  }
  let expandida: number | null = null;
  if (nodo.sinProbar.length > 0) {                                                  // 2. expansión
    const k = Math.floor(r() * nodo.sinProbar.length);
    expandida = nodo.sinProbar.splice(k, 1)[0];
    const hijo = crearNodo(mover(nodo.t, expandida), nodo, expandida);
    nodo.hijos.push(hijo);
    nodo = hijo;
  }
  let s = nodo.t;                                                                   // 3. simulación
  const simulacion: number[] = [];
  while (!terminal(s)) {
    const op = libres(s);
    const j = op[Math.floor(r() * op.length)];
    simulacion.push(j);
    s = mover(s, j);
  }
  const g = ganador(s);
  for (let m: NodoM | null = nodo; m; m = m.padre) {                                // 4. retropropagación
    const movio: Ficha = turno(m.t) === 'X' ? 'O' : 'X';   // quien hizo la jugada que lleva a este nodo
    m.n += 1;
    m.v += g === movio ? 1 : g === null ? 0.5 : 0;
  }
  return { camino, expandida, simulacion, resultado: g, final: s };
}

/** La jugada de la raíz más visitada (la que MCTS jugaría), o null si aún no hay hijos. */
export function masVisitada(raiz: NodoM): number | null {
  if (raiz.hijos.length === 0) return null;
  return raiz.hijos.reduce((a, b) => (b.n > a.n ? b : a)).jugada;
}

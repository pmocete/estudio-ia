/** Tres en raya: lógica pura para el visualizador de minimax. Un tablero es un string de 9 caracteres ('X', 'O' o '.'). */

export type Ficha = 'X' | 'O';
export type Tablero = string;

export const VACIO: Tablero = '.........';

export const LINEAS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6],
] as const;

export function ganador(t: Tablero): Ficha | null {
  for (const [a, b, c] of LINEAS) {
    if (t[a] !== '.' && t[a] === t[b] && t[a] === t[c]) return t[a] as Ficha;
  }
  return null;
}

export const terminal = (t: Tablero) => ganador(t) !== null || !t.includes('.');

/** Juega X cuando hay tantas X como O. */
export const turno = (t: Tablero): Ficha => (count(t, 'X') === count(t, 'O') ? 'X' : 'O');

function count(t: Tablero, f: Ficha) {
  let n = 0;
  for (const ch of t) if (ch === f) n++;
  return n;
}

export function libres(t: Tablero): number[] {
  const r: number[] = [];
  for (let i = 0; i < 9; i++) if (t[i] === '.') r.push(i);
  return r;
}

export const mover = (t: Tablero, i: number): Tablero => t.slice(0, i) + turno(t) + t.slice(i + 1);

/** Utilidad desde el punto de vista de X: +1 gana X, −1 gana O, 0 empate. */
export function utilidad(t: Tablero): number {
  const g = ganador(t);
  return g === 'X' ? 1 : g === 'O' ? -1 : 0;
}

const memo = new Map<Tablero, number>();

/** Valor minimax (para X) con una tabla de transposiciones: cada posición se calcula una sola vez. */
export function valor(t: Tablero): number {
  const m = memo.get(t);
  if (m !== undefined) return m;
  let v: number;
  if (terminal(t)) v = utilidad(t);
  else {
    const vs = libres(t).map((i) => valor(mover(t, i)));
    v = turno(t) === 'X' ? Math.max(...vs) : Math.min(...vs);
  }
  memo.set(t, v);
  return v;
}

/** Valor minimax de cada casilla libre: el que tendría la partida si quien mueve juega ahí. */
export function valoresJugadas(t: Tablero): Map<number, number> {
  return new Map(libres(t).map((i) => [i, valor(mover(t, i))]));
}

/** La mejor jugada para quien mueve; con empates, prefiere centro, luego esquinas, luego lados. */
const PREFERENCIA = [4, 0, 2, 6, 8, 1, 3, 5, 7];
export function mejorJugada(t: Tablero): number | null {
  if (terminal(t)) return null;
  const vals = valoresJugadas(t);
  const objetivo = turno(t) === 'X' ? Math.max(...vals.values()) : Math.min(...vals.values());
  return PREFERENCIA.find((i) => vals.get(i) === objetivo) ?? null;
}

/** Nodos que visita minimax sin poda (el árbol entero desde t). */
export function nodosMinimax(t: Tablero): number {
  if (terminal(t)) return 1;
  let n = 1;
  for (const i of libres(t)) n += nodosMinimax(mover(t, i));
  return n;
}

/** Nodos que visita minimax con poda alfa-beta, explorando las casillas en orden 0…8. */
export function nodosAlfaBeta(t: Tablero): number {
  let n = 0;
  const rec = (s: Tablero, a: number, b: number): number => {
    n++;
    if (terminal(s)) return utilidad(s);
    if (turno(s) === 'X') {
      let v = -Infinity;
      for (const i of libres(s)) {
        v = Math.max(v, rec(mover(s, i), a, b));
        a = Math.max(a, v);
        if (a >= b) break;
      }
      return v;
    }
    let v = Infinity;
    for (const i of libres(s)) {
      v = Math.min(v, rec(mover(s, i), a, b));
      b = Math.min(b, v);
      if (a >= b) break;
    }
    return v;
  };
  rec(t, -Infinity, Infinity);
  return n;
}

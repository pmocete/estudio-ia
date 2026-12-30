/**
 * Un ndarray de juguete para los simuladores de NumPy (PIA·A, tema 9): datos planos en orden de lectura
 * (C, fila a fila) y una forma. Reproduce reshape, las reducciones con axis, concatenate y stack, con los
 * mismos resultados y mensajes de error que NumPy (comprobados en tests/unit/viz-ndarray.test.ts).
 */
export type Forma = number[];

export interface Arr {
  datos: number[];
  forma: Forma;
}

export const tamano = (f: Forma): number => f.reduce((a, b) => a * b, 1);

/** `(2, 3)`, `(4,)` o `()`, como imprime Python una tupla. */
export function textoForma(f: Forma): string {
  return f.length === 1 ? `(${f[0]},)` : `(${f.join(', ')})`;
}

/** Posiciones de cada eje de un índice plano. */
export function multiIndice(plano: number, f: Forma): number[] {
  const r = new Array(f.length).fill(0);
  for (let k = f.length - 1; k >= 0; k--) {
    r[k] = plano % f[k];
    plano = Math.floor(plano / f[k]);
  }
  return r;
}

/** Índice plano de unas posiciones. */
export function indicePlano(idx: number[], f: Forma): number {
  let p = 0;
  for (let k = 0; k < f.length; k++) p = p * f[k] + idx[k];
  return p;
}

/** a.reshape(*pedida): la forma final o el ValueError de NumPy. */
export function reshape(n: number, pedida: number[]): { forma?: Forma; error?: string } {
  const desconocidas = pedida.filter((x) => x === -1).length;
  if (desconocidas > 1) return { error: 'ValueError: can only specify one unknown dimension' };
  const conocido = tamano(pedida.filter((x) => x !== -1));
  const textoPedida = `(${pedida.map((x) => (x === -1 ? 'newaxis' : String(x))).join(',')})`;
  const error = { error: `ValueError: cannot reshape array of size ${n} into shape ${textoPedida}` };
  if (desconocidas === 1) {
    if (conocido === 0 || n % conocido !== 0) return error;
    return { forma: pedida.map((x) => (x === -1 ? n / conocido : x)) };
  }
  return conocido === n ? { forma: [...pedida] } : error;
}

export type Reduccion = 'sum' | 'mean' | 'max' | 'min' | 'argmax';

export interface ResultadoReduccion {
  forma?: Forma;
  valores?: number[];
  /** Para cada elemento de entrada (índice plano), a qué elemento del resultado va. */
  grupo?: number[];
  error?: string;
}

/** a.op(axis=ejes). `ejes = null` es sin axis (todo el array). */
export function reducir(a: Arr, op: Reduccion, ejes: number[] | null): ResultadoReduccion {
  const nd = a.forma.length;
  const todos = ejes === null ? a.forma.map((_, k) => k) : ejes.map((e) => (e < 0 ? e + nd : e));
  if (op === 'argmax' && ejes !== null && ejes.length > 1) {
    return { error: "TypeError: 'tuple' object cannot be interpreted as an integer" };
  }
  const quedan = a.forma.map((_, k) => k).filter((k) => !todos.includes(k));
  const forma = quedan.map((k) => a.forma[k]);
  const nOut = tamano(forma);
  const grupos: number[][] = Array.from({ length: nOut }, () => []);
  const grupo = a.datos.map((_, i) => {
    const idx = multiIndice(i, a.forma);
    const g = indicePlano(quedan.map((k) => idx[k]), forma);
    grupos[g].push(i);
    return g;
  });
  const valores = grupos.map((ids) => {
    const v = ids.map((i) => a.datos[i]);
    switch (op) {
      case 'sum': return v.reduce((s, x) => s + x, 0);
      case 'mean': return v.reduce((s, x) => s + x, 0) / v.length;
      case 'max': return Math.max(...v);
      case 'min': return Math.min(...v);
      case 'argmax': {
        // Sin axis, la posición en el array aplanado; con axis, la posición a lo largo de ese eje.
        const m = v.indexOf(Math.max(...v));
        return ejes === null ? ids[m] : multiIndice(ids[m], a.forma)[todos[0]];
      }
    }
  });
  return { forma, valores, grupo };
}

export interface ResultadoUnion {
  forma?: Forma;
  valores?: number[];
  /** De qué array viene cada elemento del resultado (0 o 1) y en qué posición plana estaba. */
  origen?: [number, number][];
  error?: string;
}

/** np.concatenate([a, b], axis=eje) */
export function concatenar(a: Arr, b: Arr, eje: number): ResultadoUnion {
  if (a.forma.length !== b.forma.length) {
    return {
      error: `ValueError: all the input arrays must have same number of dimensions, but the array at index 0 has ${a.forma.length} dimension(s) and the array at index 1 has ${b.forma.length} dimension(s)`,
    };
  }
  for (let k = 0; k < a.forma.length; k++) {
    if (k !== eje && a.forma[k] !== b.forma[k]) {
      return {
        error: `ValueError: all the input array dimensions except for the concatenation axis must match exactly, but along dimension ${k}, the array at index 0 has size ${a.forma[k]} and the array at index 1 has size ${b.forma[k]}`,
      };
    }
  }
  const forma = a.forma.map((x, k) => (k === eje ? x + b.forma[k] : x));
  const valores: number[] = [], origen: [number, number][] = [];
  for (let i = 0; i < tamano(forma); i++) {
    const idx = multiIndice(i, forma);
    const deA = idx[eje] < a.forma[eje];
    const src = deA ? a : b;
    const j = indicePlano(idx.map((x, k) => (k === eje && !deA ? x - a.forma[eje] : x)), src.forma);
    valores.push(src.datos[j]);
    origen.push([deA ? 0 : 1, j]);
  }
  return { forma, valores, origen };
}

/** np.stack([a, b], axis=eje) */
export function apilar(a: Arr, b: Arr, eje: number): ResultadoUnion {
  if (a.forma.length !== b.forma.length || a.forma.some((x, k) => x !== b.forma[k])) {
    return { error: 'ValueError: all input arrays must have the same shape' };
  }
  const forma = [...a.forma.slice(0, eje), 2, ...a.forma.slice(eje)];
  const valores: number[] = [], origen: [number, number][] = [];
  for (let i = 0; i < tamano(forma); i++) {
    const idx = multiIndice(i, forma);
    const cual = idx[eje];
    const j = indicePlano(idx.filter((_, k) => k !== eje), a.forma);
    valores.push((cual === 0 ? a : b).datos[j]);
    origen.push([cual, j]);
  }
  return { forma, valores, origen };
}

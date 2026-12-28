/** Descenso del gradiente para una regresión lineal y = w·x + b. Todo puro y determinista. */
import { rng, type P } from './kmeans';

export type Modo = 'batch' | 'estocastico' | 'minilotes';

const TAM_MINILOTE = 8;

/** `n` puntos con x en [0,1] sobre la recta y = pendiente·x + ordenada, con ruido uniforme de amplitud ±ruido. */
export function generarDatos(semilla: number, n: number, pendiente: number, ordenada: number, ruido: number): P[] {
  const r = rng(semilla);
  return Array.from({ length: n }, () => {
    const x = r();
    return [x, pendiente * x + ordenada + ruido * (2 * r() - 1)];
  });
}

/** J = 1/(2m) · Σ (w·x + b − y)². Sin datos, 0. */
export function coste(datos: P[], w: number, b: number): number {
  if (datos.length === 0) return 0;
  let s = 0;
  for (const [x, y] of datos) s += (w * x + b - y) ** 2;
  return s / (2 * datos.length);
}

/** Gradiente de J respecto a w y b. */
export function gradiente(datos: P[], w: number, b: number): { dw: number; db: number } {
  if (datos.length === 0) return { dw: 0, db: 0 };
  let dw = 0, db = 0;
  for (const [x, y] of datos) {
    const e = w * x + b - y;
    dw += e * x;
    db += e;
  }
  return { dw: dw / datos.length, db: db / datos.length };
}

/** Un paso de descenso: batch usa todos los datos, estocástico uno al azar, minilotes 8 al azar. */
export function paso(datos: P[], w: number, b: number, alfa: number, modo: Modo, rnd: () => number): { w: number; b: number } {
  if (datos.length === 0) return { w, b };
  let lote = datos;
  if (modo !== 'batch') {
    const k = modo === 'estocastico' ? 1 : Math.min(TAM_MINILOTE, datos.length);
    lote = Array.from({ length: k }, () => datos[Math.floor(rnd() * datos.length)]);
  }
  const { dw, db } = gradiente(lote, w, b);
  return { w: w - alfa * dw, b: b - alfa * db };
}

/** Solución exacta de mínimos cuadrados. Si todas las x son iguales no hay pendiente: w = 0 y b = media de y. */
export function minimosCuadrados(datos: P[]): { w: number; b: number } {
  const m = datos.length;
  if (m === 0) return { w: 0, b: 0 };
  const mx = datos.reduce((s, p) => s + p[0], 0) / m;
  const my = datos.reduce((s, p) => s + p[1], 0) / m;
  let sxx = 0, sxy = 0;
  for (const [x, y] of datos) {
    sxx += (x - mx) ** 2;
    sxy += (x - mx) * (y - my);
  }
  if (sxx < 1e-12) return { w: 0, b: my };
  const w = sxy / sxx;
  return { w, b: my - w * mx };
}

/** Rejilla n×n de J: fila i ↔ b (de b[0] a b[1]), columna j ↔ w (de w[0] a w[1]). */
export function rejillaCoste(datos: P[], w: [number, number], b: [number, number], n: number): number[][] {
  const t = (rango: [number, number], i: number) => (n === 1 ? rango[0] : rango[0] + ((rango[1] - rango[0]) * i) / (n - 1));
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => coste(datos, t(w, j), t(b, i))));
}

/** Número con formato español, sin "-0" ni NaN/Infinity (esos se muestran como "—"). */
export function formatearNumero(v: number, dec = 3): string {
  if (!Number.isFinite(v)) return '—';
  const t = v.toLocaleString('es-ES', { maximumFractionDigits: dec });
  return /^-0(,0+)?$/.test(t) ? '0' : t;
}

/** Ecuación de la recta para mostrarla: "ŷ = w·x + b", o "ŷ = w·x − b" si b es negativa. */
export function formatearRecta(w: number, b: number): string {
  const nb = formatearNumero(b);
  const resto = nb.startsWith('-') ? `− ${nb.slice(1)}` : `+ ${nb}`;
  return `ŷ = ${formatearNumero(w)}·x ${resto}`;
}

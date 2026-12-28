/** Ajuste polinómico y sobreajuste, para el visualizador. Todo puro y determinista. */
import { rng, normal } from './kmeans';

export type Diagnostico = 'subajuste' | 'buen ajuste' | 'sobreajuste';
export interface ErrorGrado { grado: number; train: number; test: number }

/** `n` puntos con x uniforme en [0,1] (ordenados) e y = sin(2πx) + ruido·N(0,1). */
export function generarMuestra(semilla: number, n: number, ruido: number): { x: number[]; y: number[] } {
  const r = rng(semilla);
  const x = Array.from({ length: n }, () => r()).sort((a, b) => a - b);
  const y = x.map((v) => Math.sin(2 * Math.PI * v) + ruido * normal(r));
  return { x, y };
}

const aT = (x: number) => 2 * x - 1;

/** Resuelve min‖Ac − b‖ por Householder (A: filas × m). Las columnas sin pivote útil quedan a 0. */
function minimosCuadradosQR(A: number[][], b: number[], m: number): number[] {
  const filas = A.length;
  const R = A.map((f) => f.slice());
  const q = b.slice();
  for (let k = 0; k < Math.min(m, filas); k++) {
    let norma = 0;
    for (let i = k; i < filas; i++) norma += R[i][k] ** 2;
    norma = Math.sqrt(norma);
    if (norma < 1e-300) continue;
    const alfa = R[k][k] > 0 ? -norma : norma;
    const v = new Array(filas).fill(0);
    for (let i = k; i < filas; i++) v[i] = R[i][k];
    v[k] -= alfa;
    const vv = v.reduce((s, e) => s + e * e, 0);
    if (vv < 1e-300) continue;
    for (let j = k; j < m; j++) {
      let d = 0;
      for (let i = k; i < filas; i++) d += v[i] * R[i][j];
      const f = (2 * d) / vv;
      for (let i = k; i < filas; i++) R[i][j] -= f * v[i];
    }
    let d = 0;
    for (let i = k; i < filas; i++) d += v[i] * q[i];
    const f = (2 * d) / vv;
    for (let i = k; i < filas; i++) q[i] -= f * v[i];
  }
  let maxDiag = 0;
  for (let k = 0; k < Math.min(m, filas); k++) maxDiag = Math.max(maxDiag, Math.abs(R[k][k]));
  const c = new Array(m).fill(0);
  for (let k = Math.min(m, filas) - 1; k >= 0; k--) {
    if (!(Math.abs(R[k][k]) > 1e-12 * maxDiag)) continue; // dependiente (x repetidos): coeficiente 0
    let s = q[k];
    for (let j = k + 1; j < m; j++) s -= R[k][j] * c[j];
    c[k] = s / R[k][k];
  }
  return c.map((v) => (Number.isFinite(v) ? v : 0));
}

/**
 * Mínimos cuadrados de grado `grado` en la variable t = 2x − 1 (∈ [−1,1]); devuelve los coeficientes
 * c₀…c_grado de c₀ + c₁t + … Se resuelve por QR (no por ecuaciones normales). Si hay menos puntos que
 * coeficientes (grado ≥ n) se devuelve el polinomio interpolador de grado n − 1, con ceros detrás.
 */
export function ajustar(x: number[], y: number[], grado: number): number[] {
  const m = Math.max(0, Math.floor(grado)) + 1;
  // Con menos puntos que coeficientes hay infinitas soluciones: se toma el polinomio interpolador
  // de grado n − 1 (el de menor grado) y el resto de coeficientes valen 0.
  const mu = Math.min(m, Math.max(1, x.length));
  const A = x.map((v) => { const t = aT(v); return Array.from({ length: mu }, (_, j) => t ** j); });
  const c = minimosCuadradosQR(A, y, mu);
  return [...c, ...new Array(m - mu).fill(0)];
}

/** Evalúa el polinomio (Horner) en x ∈ [0,1] (internamente t = 2x − 1). */
export function evaluar(coefs: number[], x: number): number {
  const t = aT(x);
  let s = 0;
  for (let i = coefs.length - 1; i >= 0; i--) s = s * t + coefs[i];
  return s;
}

/** Error cuadrático medio; 0 si no hay puntos. */
export function mse(coefs: number[], x: number[], y: number[]): number {
  if (x.length === 0) return 0;
  return x.reduce((s, v, i) => s + (evaluar(coefs, v) - y[i]) ** 2, 0) / x.length;
}

/**
 * Sea g* el grado de menor error en test. Subajuste: grado < g* − 1. Sobreajuste: grado > g* y
 * test(grado) > 1,5·test(g*). En otro caso, buen ajuste.
 */
export function diagnostico(grado: number, errores: ErrorGrado[]): Diagnostico {
  const ok = errores.filter((e) => Number.isFinite(e.test));
  if (ok.length === 0) return 'buen ajuste';
  const mejor = ok.reduce((m, e) => (e.test < m.test ? e : m));
  if (grado < mejor.grado - 1) return 'subajuste';
  const actual = ok.find((e) => e.grado === grado);
  if (grado > mejor.grado && actual && actual.test > 1.5 * mejor.test) return 'sobreajuste';
  return 'buen ajuste';
}

/** Grado de menor error en test (null si no hay errores finitos). */
export function gradoOptimo(errores: ErrorGrado[]): number | null {
  const ok = errores.filter((e) => Number.isFinite(e.test));
  return ok.length ? ok.reduce((m, e) => (e.test < m.test ? e : m)).grado : null;
}

/** Cuántas veces es el error en test de `grado` el mínimo (null si no se puede calcular). */
export function razonSobreMinimo(grado: number, errores: ErrorGrado[]): number | null {
  const g = gradoOptimo(errores);
  const mejor = errores.find((e) => e.grado === g);
  const actual = errores.find((e) => e.grado === grado);
  if (!mejor || !actual || !(mejor.test > 0) || !Number.isFinite(actual.test)) return null;
  return actual.test / mejor.test;
}

/** Error para mostrar: "—" si no es finito, "< 0,0001" si es casi cero, notación "2,4 · 10⁸" si es enorme. */
export function formatearError(e: number): string {
  if (!Number.isFinite(e)) return '—';
  const f = (v: number, d: number) => v.toLocaleString('es-ES', { maximumFractionDigits: d });
  if (e < 1e-4) return '< 0,0001';
  if (e >= 1e6) {
    const exp = Math.floor(Math.log10(e));
    const sup = String(exp).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('');
    return `${f(e / 10 ** exp, 1)} · 10${sup}`;
  }
  return f(e, 4);
}

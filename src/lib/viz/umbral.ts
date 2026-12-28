/** Umbral de decisión, matriz de confusión y curva ROC para el visualizador. Todo puro y determinista. */
import { normal, rng } from './kmeans';

export type Puntuado = { puntuacion: number; real: 0 | 1 };
export type Confusion = { vp: number; fp: number; vn: number; fn: number };
export type PuntoRoc = { fpr: number; tpr: number; umbral: number };

const SIGMA = 0.12;
const MIN = 0.001;
const MAX = 0.999;

/**
 * `n` puntuaciones, mitad de la clase 0 y mitad de la 1. Las puntuaciones de cada clase son normales con la
 * misma desviación; `separacion` (0 = idénticas, 1 = muy separadas) aleja sus medias de 0,5. Se recortan a
 * [0,001; 0,999]: ninguna llega a 0 ni a 1, así que con umbral 1 nadie es positivo.
 */
export function generarPuntuaciones(semilla: number, n: number, separacion: number): Puntuado[] {
  const r = rng(semilla);
  const s = Number.isFinite(separacion) ? Math.max(0, separacion) : 0;
  return Array.from({ length: n }, (_, i) => {
    const real: 0 | 1 = i % 2 === 0 ? 0 : 1;
    const media = 0.5 + (real === 1 ? 1 : -1) * 0.35 * s;
    return { puntuacion: Math.min(MAX, Math.max(MIN, media + SIGMA * normal(r))), real };
  });
}

/** Positivo (predicho = 1) si puntuación ≥ umbral. Filas = real, columnas = predicho, como sklearn. */
export function matrizConfusion(datos: Puntuado[], umbral: number): Confusion {
  const m = { vp: 0, fp: 0, vn: 0, fn: 0 };
  for (const d of datos) {
    const pos = d.puntuacion >= umbral;
    if (d.real === 1) pos ? m.vp++ : m.fn++;
    else pos ? m.fp++ : m.vn++;
  }
  return m;
}

const razon = (a: number, den: number): number | null => (den === 0 ? null : a / den);

/** `null` cuando el denominador es 0 (la métrica no está definida). F1 = 2·vp / (2·vp + fp + fn). */
export function metricas(m: Confusion): { exactitud: number | null; precision: number | null; sensibilidad: number | null; especificidad: number | null; f1: number | null } {
  const n = m.vp + m.fp + m.vn + m.fn;
  return {
    exactitud: razon(m.vp + m.vn, n),
    precision: razon(m.vp, m.vp + m.fp),
    sensibilidad: razon(m.vp, m.vp + m.fn),
    especificidad: razon(m.vn, m.vn + m.fp),
    f1: razon(2 * m.vp, 2 * m.vp + m.fp + m.fn),
  };
}

/** Hay al menos un positivo y un negativo reales: sin ambos, la ROC no está definida. */
export function ambasClases(datos: Puntuado[]): boolean {
  return datos.some((d) => d.real === 1) && datos.some((d) => d.real === 0);
}

/**
 * Curva ROC de (0,0) a (1,1): un punto por cada puntuación distinta, de mayor a menor umbral (los empates
 * se agrupan, así que dan un tramo recto). El primer punto usa un umbral por encima de todas las
 * puntuaciones. Si falta una de las dos clases la ROC no está definida y devuelve una curva vacía.
 */
export function curvaRoc(datos: Puntuado[]): PuntoRoc[] {
  if (!ambasClases(datos)) return [];
  const pos = datos.filter((d) => d.real === 1).length;
  const neg = datos.length - pos;
  const valores = [...new Set(datos.map((d) => d.puntuacion))].sort((a, b) => b - a);
  const tope = Math.max(1, valores[0] + 1);
  const curva: PuntoRoc[] = [{ fpr: 0, tpr: 0, umbral: tope }];
  for (const u of valores) {
    const m = matrizConfusion(datos, u);
    curva.push({ fpr: m.fp / neg, tpr: m.vp / pos, umbral: u });
  }
  return curva;
}

/** Área bajo la curva por la regla del trapecio; `null` si la curva tiene menos de dos puntos (ROC no definida). */
export function auc(curva: PuntoRoc[]): number | null {
  if (curva.length < 2) return null;
  let a = 0;
  for (let i = 1; i < curva.length; i++) a += ((curva[i].fpr - curva[i - 1].fpr) * (curva[i].tpr + curva[i - 1].tpr)) / 2;
  return a;
}

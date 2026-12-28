/** k vecinos más próximos en 2D para el visualizador. Todo puro y determinista. */
import { normal, rng, type P } from './kmeans';

export type Etiquetado = { p: P; clase: 0 | 1 };

const recortar = (v: number) => Math.min(1, Math.max(0, v));
const d2 = (a: P, b: P) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/**
 * Dos lunas entrelazadas en [0,1]²; los puntos alternan de clase (el i-ésimo es de la clase i % 2).
 * `ruido` es la desviación típica del desplazamiento gaussiano. Se consumen siempre los mismos
 * números aleatorios, así que con la misma semilla cambiar el ruido solo desplaza los puntos.
 */
export function generarClases(semilla: number, n: number, ruido: number): Etiquetado[] {
  const r = rng(semilla);
  return Array.from({ length: n }, (_, i) => {
    const clase = (i % 2) as 0 | 1;
    const t = Math.PI * r();
    const [nx, ny] = [normal(r), normal(r)];
    const [u, v] = clase === 0 ? [Math.cos(t), Math.sin(t)] : [1 - Math.cos(t), 0.5 - Math.sin(t)];
    // u ∈ [−1, 2], v ∈ [−0,5; 1] → [0,1]² con margen.
    const x = 0.1 + (0.8 * (u + 1)) / 3;
    const y = 0.15 + (0.7 * (v + 0.5)) / 1.5;
    return { p: [recortar(x + ruido * nx), recortar(y + ruido * ny)], clase };
  });
}

/**
 * Los k puntos de entrenamiento más cercanos a `punto`, del más cercano al más lejano.
 * Regla de desempate (documentada y probada): a igual distancia (también distancia 0) va antes
 * el que aparece antes en `entrenamiento`. k > n devuelve los n; k ≤ 0, ninguno.
 */
export function vecinos(entrenamiento: Etiquetado[], punto: P, k: number): Etiquetado[] {
  const kk = Math.min(Math.max(0, Math.floor(k)), entrenamiento.length);
  return entrenamiento
    .map((q, i) => ({ q, i, d: d2(q.p, punto) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .slice(0, kk)
    .map((o) => o.q);
}

/**
 * Clase por mayoría entre los k vecinos; en empate, la del vecino más cercano. Sin datos: 0.
 * Ojo: scikit-learn (KNeighborsClassifier) resuelve los empates de votos eligiendo la clase de menor etiqueta,
 * no la del más cercano; aquí se sigue la regla del plan. Con k impar y dos clases no hay empates.
 */
export function predecir(entrenamiento: Etiquetado[], punto: P, k: number): 0 | 1 {
  const v = vecinos(entrenamiento, punto, k);
  if (v.length === 0) return 0;
  const unos = v.filter((q) => q.clase === 1).length;
  const ceros = v.length - unos;
  return unos === ceros ? v[0].clase : unos > ceros ? 1 : 0;
}

/** Proporción de aciertos (0–1) sobre `evaluacion`; null si no hay puntos que evaluar. */
export function exactitud(entrenamiento: Etiquetado[], evaluacion: Etiquetado[], k: number): number | null {
  if (evaluacion.length === 0) return null;
  const bien = evaluacion.filter((q) => predecir(entrenamiento, q.p, k) === q.clase).length;
  return bien / evaluacion.length;
}

/**
 * Clase predicha en el centro de cada celda de una rejilla `resolucion × resolucion` sobre [0,1]².
 * `mapa[fila][columna]`: la fila 0 es la de arriba (y alto), la columna 0 la de la izquierda.
 */
export function mapaFrontera(entrenamiento: Etiquetado[], k: number, resolucion: number): (0 | 1)[][] {
  return Array.from({ length: resolucion }, (_, f) =>
    Array.from({ length: resolucion }, (_, c) => predecir(entrenamiento, [(c + 0.5) / resolucion, 1 - (f + 0.5) / resolucion], k)),
  );
}

/** Nº de pares de celdas vecinas (horizontal o vertical) con distinta clase: mide lo irregular que es la frontera. */
export function cambiosFrontera(mapa: (0 | 1)[][]): number {
  let n = 0;
  for (let f = 0; f < mapa.length; f++)
    for (let c = 0; c < mapa[f].length; c++) {
      if (c + 1 < mapa[f].length && mapa[f][c] !== mapa[f][c + 1]) n++;
      if (f + 1 < mapa.length && mapa[f][c] !== mapa[f + 1][c]) n++;
    }
  return n;
}

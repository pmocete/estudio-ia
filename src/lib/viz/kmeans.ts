/** K-means paso a paso, en 2D, para el visualizador. Todo puro y determinista. */

export type P = [number, number];

/** Generador pseudoaleatorio determinista (mulberry32). */
export function rng(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normal estándar a partir de dos uniformes (Box-Muller). */
export function normal(r: () => number): number {
  const u = Math.max(r(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

const recortar = (v: number) => Math.min(1, Math.max(0, v));

/** `n` puntos repartidos en `centros` nubes gaussianas dentro de [0,1]². */
export function generarBlobs(semilla: number, centros: number, n: number): P[] {
  const r = rng(semilla);
  const cs: P[] = Array.from({ length: centros }, () => [0.15 + 0.7 * r(), 0.15 + 0.7 * r()]);
  const sigmas = cs.map(() => 0.045 + 0.045 * r());
  return Array.from({ length: n }, (_, i) => {
    const c = i % centros;
    return [recortar(cs[c][0] + sigmas[c] * normal(r)), recortar(cs[c][1] + sigmas[c] * normal(r))];
  });
}

/** k puntos distintos del dataset elegidos al azar (inicialización "Forgy"). */
export function inicializar(puntos: P[], k: number, semilla: number): P[] {
  const r = rng(semilla);
  const idx = puntos.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const elegidos: P[] = [];
  const vistos = new Set<string>();
  for (const i of idx) {
    const clave = puntos[i].join();
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    elegidos.push([puntos[i][0], puntos[i][1]]);
    if (elegidos.length === k) break;
  }
  return elegidos;
}

const d2 = (a: P, b: P) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

/** Paso de asignación: cada punto al centroide más cercano. */
export function asignar(puntos: P[], centroides: P[]): number[] {
  return puntos.map((p) => {
    let mejor = 0;
    for (let c = 1; c < centroides.length; c++) if (d2(p, centroides[c]) < d2(p, centroides[mejor])) mejor = c;
    return mejor;
  });
}

/** Paso de actualización: cada centroide a la media de sus puntos (si no tiene, se queda donde está). */
export function actualizar(puntos: P[], etiquetas: number[], centroides: P[]): P[] {
  const suma = centroides.map(() => [0, 0, 0]);
  puntos.forEach((p, i) => {
    const s = suma[etiquetas[i]];
    s[0] += p[0];
    s[1] += p[1];
    s[2]++;
  });
  return centroides.map((c, k) => (suma[k][2] === 0 ? [c[0], c[1]] : [suma[k][0] / suma[k][2], suma[k][1] / suma[k][2]]));
}

/** Suma de distancias al cuadrado de cada punto a su centroide. */
export function inercia(puntos: P[], etiquetas: number[], centroides: P[]): number {
  return puntos.reduce((s, p, i) => s + d2(p, centroides[etiquetas[i]]), 0);
}

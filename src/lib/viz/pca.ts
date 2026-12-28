/** PCA en 2D para el visualizador. Todo puro y determinista. */
import { rng, normal, type P } from './kmeans';

export interface Eje {
  direccion: P;
  varianza: number;
}

const DESV_BASE = 0.04;

/**
 * `n` puntos de una gaussiana centrada en (0,5; 0,5): desviación `alargamiento`·0,04 a lo largo
 * de la dirección `angulo` (radianes) y 0,04 en la perpendicular.
 */
export function generarNube(semilla: number, n: number, angulo: number, alargamiento: number): P[] {
  const r = rng(semilla);
  const [c, s] = [Math.cos(angulo), Math.sin(angulo)];
  return Array.from({ length: n }, () => {
    const a = alargamiento * DESV_BASE * normal(r);
    const b = DESV_BASE * normal(r);
    return [0.5 + a * c - b * s, 0.5 + a * s + b * c];
  });
}

/** Normaliza el signo: primera componente > 0 (o 0 con la segunda > 0). */
function signo([x, y]: P): P {
  const neg = x < 0 || (x === 0 && y < 0);
  return neg ? [-x || 0, -y || 0] : [x, y];
}

/**
 * Componentes principales de una nube 2D: se centra, se calcula la matriz de covarianza
 * (dividiendo por n−1) y se diagonaliza la matriz simétrica 2×2 [[a,b],[b,c]]:
 * λ = (a+c)/2 ± √(((a−c)/2)² + b²), con el eje principal a ángulo θ = ½·atan2(2b, a−c).
 */
export function pca2d(puntos: P[]): { media: P; ejes: [Eje, Eje] } {
  const n = puntos.length;
  // Todos iguales (o ninguno/uno solo): sin varianza. Se evita sumar y dividir para no arrastrar error de redondeo.
  const iguales = n === 0 || puntos.every((p) => p[0] === puntos[0][0] && p[1] === puntos[0][1]);
  const media: P = n === 0 ? [0, 0] : iguales ? [puntos[0][0], puntos[0][1]] : [puntos.reduce((s, p) => s + p[0], 0) / n, puntos.reduce((s, p) => s + p[1], 0) / n];
  let a = 0, b = 0, c = 0;
  if (n >= 2 && !iguales) {
    for (const [x, y] of puntos) {
      a += (x - media[0]) ** 2;
      b += (x - media[0]) * (y - media[1]);
      c += (y - media[1]) ** 2;
    }
    a /= n - 1; b /= n - 1; c /= n - 1;
  }
  const m = (a + c) / 2;
  const r = Math.hypot((a - c) / 2, b);
  const theta = 0.5 * Math.atan2(2 * b, a - c); // atan2(0, 0) = 0 → (1,0) y (0,1)
  const u = signo([Math.cos(theta), Math.sin(theta)]);
  const v = signo([-Math.sin(theta), Math.cos(theta)]);
  // Las ortogonalidades exactas (nube alineada con un eje) se limpian del ruido de coma flotante.
  const limpio = (p: P): P => [Math.abs(p[0]) < 1e-15 ? 0 : p[0], Math.abs(p[1]) < 1e-15 ? 0 : p[1]];
  return {
    media,
    ejes: [
      { direccion: limpio(u), varianza: Math.max(0, m + r) },
      { direccion: limpio(v), varianza: Math.max(0, m - r) },
    ],
  };
}

/** Fracción de la varianza total que explica cada eje; `null` si la nube no tiene varianza. */
export function varianzaExplicada(ejes: [Eje, Eje]): [number | null, number | null] {
  const total = ejes[0].varianza + ejes[1].varianza;
  if (!(total > 0) || !Number.isFinite(total)) return [null, null];
  return [ejes[0].varianza / total, ejes[1].varianza / total];
}

/** Proyección ortogonal de cada punto sobre la recta que pasa por `media` con dirección unitaria `direccion`. */
export function proyectar(puntos: P[], media: P, direccion: P): P[] {
  return puntos.map(([x, y]) => {
    const t = (x - media[0]) * direccion[0] + (y - media[1]) * direccion[1];
    return [media[0] + t * direccion[0], media[1] + t * direccion[1]];
  });
}

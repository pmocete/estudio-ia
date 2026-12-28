import type { Pregunta } from './schemas';
import { UMBRAL_VERDE } from './progress';

/** Convierte "0,5" o " 0.5 " en número; NaN si no es un número. */
export function aNumero(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string' || v.trim() === '') return NaN;
  return Number(v.trim().replace(',', '.'));
}

export function corregir(p: Pregunta, respuesta: unknown): boolean {
  switch (p.tipo) {
    case 'unica':
      return typeof respuesta === 'number' && respuesta === p.correcta;
    case 'vf':
      return typeof respuesta === 'boolean' && respuesta === p.correcta;
    case 'multiple': {
      if (!Array.isArray(respuesta)) return false;
      const dada = new Set(respuesta);
      const buena = new Set(p.correcta);
      return dada.size === buena.size && [...buena].every((i) => dada.has(i));
    }
    case 'numerica': {
      const n = aNumero(respuesta);
      // pequeño margen para errores de coma flotante en el límite de la tolerancia
      return Number.isFinite(n) && Math.abs(n - p.correcta) <= p.tolerancia + 1e-9;
    }
  }
}

/** Conceptos con menos del 80 % de acierto en este intento, en orden de aparición. */
export function conceptosFlojos(preguntas: Pregunta[], aciertos: Record<string, boolean>): string[] {
  const cuenta = new Map<string, { ok: number; total: number }>();
  for (const p of preguntas) {
    const c = cuenta.get(p.concepto) ?? { ok: 0, total: 0 };
    c.total++;
    if (aciertos[p.id]) c.ok++;
    cuenta.set(p.concepto, c);
  }
  return [...cuenta].filter(([, c]) => c.ok / c.total < UMBRAL_VERDE).map(([id]) => id);
}

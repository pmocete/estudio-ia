/** Progreso del estudiante, guardado en localStorage. Todo es puro salvo cargar/guardar. */

export type Color = 'verde' | 'amarillo' | 'rojo' | 'gris';
export type Intento = { ok: boolean; at: string; concepto: string };
export type Progreso = { version: 1; items: Record<string, Intento> };
export type Resultado = { itemId: string; concepto: string; ok: boolean };

export const STORAGE_KEY = 'estudio-ia:progreso:v1';
export const UMBRAL_VERDE = 0.8;
export const UMBRAL_AMARILLO = 0.5;

/** Evento que se emite en `window` cuando cambia el progreso (para refrescar otras islas). */
export const EVENTO_CAMBIO = 'estudio-ia:progreso';

export const vacio = (): Progreso => ({ version: 1, items: {} });

function almacenamiento(storage?: Storage): Storage | undefined {
  if (storage) return storage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

function esIntento(v: unknown): v is Intento {
  if (!v || typeof v !== 'object') return false;
  const i = v as Record<string, unknown>;
  return typeof i.ok === 'boolean' && typeof i.at === 'string' && typeof i.concepto === 'string';
}

export function cargarProgreso(storage?: Storage): Progreso {
  try {
    const raw = almacenamiento(storage)?.getItem(STORAGE_KEY);
    if (!raw) return vacio();
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !data.items || typeof data.items !== 'object' || Array.isArray(data.items)) {
      return vacio();
    }
    if (!Object.values(data.items).every(esIntento)) return vacio();
    return { version: 1, items: data.items };
  } catch {
    return vacio();
  }
}

export function guardarProgreso(p: Progreso, storage?: Storage): void {
  try {
    almacenamiento(storage)?.setItem(STORAGE_KEY, JSON.stringify(p));
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_CAMBIO));
  } catch {
    /* sin almacenamiento disponible: el progreso no se guarda, la web sigue funcionando */
  }
}

export function registrar(p: Progreso, tema: string, resultados: Resultado[], ahora: Date): Progreso {
  const items = { ...p.items };
  for (const r of resultados) {
    items[`${tema}#${r.itemId}`] = { ok: r.ok, at: ahora.toISOString(), concepto: r.concepto };
  }
  return { version: 1, items };
}

export function puntuacionConcepto(p: Progreso, tema: string, concepto: string): number | null {
  let total = 0;
  let ok = 0;
  const prefijo = `${tema}#`;
  for (const [clave, i] of Object.entries(p.items)) {
    if (!clave.startsWith(prefijo) || i.concepto !== concepto) continue;
    total++;
    if (i.ok) ok++;
  }
  return total === 0 ? null : ok / total;
}

export function colorDe(score: number | null): Color {
  if (score === null) return 'gris';
  if (score >= UMBRAL_VERDE) return 'verde';
  if (score >= UMBRAL_AMARILLO) return 'amarillo';
  return 'rojo';
}

export function resumenTema(p: Progreso, tema: string, conceptos: string[]) {
  const scores = conceptos.map((c) => puntuacionConcepto(p, tema, c)).filter((s): s is number => s !== null);
  const score = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  return { score, color: colorDe(score), evaluados: scores.length, total: conceptos.length };
}

export function borrarAsignatura(p: Progreso, asignatura: string): Progreso {
  const prefijo = `${asignatura}/`;
  return {
    version: 1,
    items: Object.fromEntries(Object.entries(p.items).filter(([k]) => !k.startsWith(prefijo))),
  };
}

/**
 * Quita del tema los intentos de preguntas (`q:`) o ejercicios (`ej:`) que ya no existen,
 * para que un id renombrado o borrado no siga contando en la puntuación.
 */
export function podar(p: Progreso, tema: string, tipo: 'q:' | 'ej:', vigentes: string[]): Progreso {
  const prefijo = `${tema}#${tipo}`;
  const validas = new Set(vigentes.map((id) => prefijo + id));
  return {
    version: 1,
    items: Object.fromEntries(Object.entries(p.items).filter(([k]) => !k.startsWith(prefijo) || validas.has(k))),
  };
}

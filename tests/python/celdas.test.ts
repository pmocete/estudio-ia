import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadPyodide, type PyodideInterface } from 'pyodide';
import { ejecutar } from '../../src/lib/python/runner';
import { celdasDe } from '../../src/lib/content-checks';
import { cargarTemas } from '../content/load';

const PUBLIC = join(import.meta.dirname, '../../public');
// En los tests los datasets se leen de public/ en lugar de por HTTP.
const leer = async (url: string) => new Uint8Array(readFileSync(join(PUBLIC, url.replace(/^\/estudio-ia\//, ''))));
// Mismo montaje que usePython.datasetsComoArchivos: el dataset queda como fichero con su nombre base.
const archivos = (ds: string[]) => ds.map((d) => ({ ruta: d.split('/').pop()!, url: `/estudio-ia/datasets/${d}` }));

interface ResultadoCelda { indice: number; ok: boolean; stderr: string; ms: number; error?: string }

/** Ejecuta cada PythonCell de un MDX como lo haría el navegador y mide cuánto tarda. */
async function ejecutarCeldas(py: PyodideInterface, mdx: string): Promise<ResultadoCelda[]> {
  const resultados: ResultadoCelda[] = [];
  for (const [indice, celda] of celdasDe(mdx).entries()) {
    const t0 = performance.now();
    const r = await ejecutar(py, { codigo: celda.codigo, archivos: archivos(celda.datasets) }, leer);
    resultados.push({ indice, ok: r.ok, stderr: r.stderr, ms: performance.now() - t0, ...(r.error ? { error: r.error } : {}) });
  }
  return resultados;
}

let py: PyodideInterface;
beforeAll(async () => { py = await loadPyodide(); }, 120_000);

describe('ejecutarCeldas', () => {
  it('devuelve ok / no ok por celda', async () => {
    const mdx = '<PythonCell client:visible codigo={`print(1)`} />\n\n<PythonCell client:visible codigo={`1/0`} />\n';
    const r = await ejecutarCeldas(py, mdx);
    expect(r.map((c) => c.ok)).toEqual([true, false]);
    expect(r.map((c) => c.indice)).toEqual([0, 1]);
  }, 60_000);
});

describe('celdas de todos los temas', { timeout: 600_000 }, () => {
  for (const t of cargarTemas()) {
    const n = celdasDe(t.mdx).length;
    it(`${t.tema}: ${n} celdas, todas ok, sin stderr y en menos de 15 s`, async () => {
      const r = await ejecutarCeldas(py, t.mdx);
      for (const c of r) {
        expect(c.error ?? '', `celda ${c.indice}: error`).toBe('');
        expect(c.ok, `celda ${c.indice}`).toBe(true);
        expect(c.stderr, `celda ${c.indice}: stderr`).toBe('');
        expect(c.ms, `celda ${c.indice}: tiempo`).toBeLessThan(15_000);
      }
    });
  }
});

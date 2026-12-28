import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadPyodide, type PyodideInterface } from 'pyodide';
import { ejecutar } from '../../src/lib/python/runner';
import { cargarTemas } from '../content/load';

const PUBLIC = join(import.meta.dirname, '../../public');
// En los tests los datasets se leen de public/ en lugar de por HTTP.
const leer = async (url: string) => new Uint8Array(readFileSync(join(PUBLIC, url.replace(/^\/estudio-ia\//, ''))));
const archivos = (ds: string[] = []) => ds.map((d) => ({ ruta: d.split('/').pop()!, url: `/estudio-ia/datasets/${d}` }));

let py: PyodideInterface;
beforeAll(async () => { py = await loadPyodide(); }, 120_000);

const ejercicios = cargarTemas().flatMap((t) => t.ejercicios.map((e) => ({ tema: t.tema, e })));

describe('ejercicios', { timeout: 300_000 }, () => {
  it('hay al menos un ejercicio', () => expect(ejercicios.length).toBeGreaterThan(0));

  for (const { tema, e } of ejercicios) {
    it(`${tema} › ${e.id}: la solución supera las comprobaciones`, async () => {
      const r = await ejecutar(py, { codigo: e.solucion, comprobaciones: e.comprobaciones, paquetes: e.paquetes, archivos: archivos(e.datasets) }, leer);
      expect(r.error ?? '').toBe('');
      expect(r.stderr).toBe('');
      expect(r.ok).toBe(true);
    });
    it(`${tema} › ${e.id}: el código inicial NO supera las comprobaciones`, async () => {
      const r = await ejecutar(py, { codigo: e.inicial, comprobaciones: e.comprobaciones, paquetes: e.paquetes, archivos: archivos(e.datasets) }, leer);
      expect(r.ok).toBe(false);
      // Falla en una comprobación (con su pista), no porque el código inicial se rompa.
      expect(r.fallo).toBe('comprobacion');
    });
  }
});

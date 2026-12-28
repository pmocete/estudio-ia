import { describe, it, expect } from 'vitest';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const ROOT = join(import.meta.dirname, '../..');
const CSV = join(ROOT, 'public/datasets/saa/clientes.csv');
const SCRIPT = join(ROOT, 'scripts/generar-clientes.py');

/** El CSV no tiene comillas ni comas dentro de los valores: basta con partir por comas. */
function leerCsv(texto: string): { cabecera: string[]; filas: Record<string, string>[] } {
  const lineas = texto.trimEnd().split('\n');
  const cabecera = lineas[0].split(',');
  const filas = lineas.slice(1).map((l) => {
    const v = l.split(',');
    return Object.fromEntries(cabecera.map((c, i) => [c, v[i]]));
  });
  return { cabecera, filas };
}

describe('saa/clientes.csv', () => {
  const { cabecera, filas } = leerCsv(readFileSync(CSV, 'utf8'));
  const ausentes = (col: string) => filas.filter((f) => f[col] === '').length;
  const distintos = (col: string) => [...new Set(filas.map((f) => f[col]))].sort();

  it('tiene exactamente las columnas esperadas', () => {
    expect(cabecera).toEqual(['id', 'edad', 'sexo', 'estudios', 'provincia', 'ingresos', 'horas_semana', 'compra']);
  });

  it('tiene 500 filas, todas con 8 campos', () => {
    expect(filas).toHaveLength(500);
    for (const f of filas) expect(Object.values(f).every((v) => v !== undefined)).toBe(true);
  });

  it('tiene valores ausentes en edad, ingresos y horas_semana, y ninguno en compra', () => {
    expect(ausentes('edad')).toBeGreaterThanOrEqual(1);
    expect(ausentes('ingresos')).toBeGreaterThanOrEqual(1);
    expect(ausentes('horas_semana')).toBeGreaterThanOrEqual(1);
    expect(ausentes('compra')).toBe(0);
  });

  it('las categorías son exactamente las esperadas', () => {
    expect(distintos('sexo')).toEqual(['H', 'M']);
    expect(distintos('estudios')).toEqual(['fp', 'grado', 'máster', 'primaria', 'secundaria']);
    expect(distintos('provincia')).toEqual(['Alicante', 'Barcelona', 'Castellón', 'Madrid', 'Valencia']);
    expect(distintos('compra')).toEqual(['0', '1']);
  });

  it('ejecutar el generador reproduce el CSV versionado byte a byte', () => {
    const dir = mkdtempSync(join(tmpdir(), 'clientes-'));
    try {
      const salida = join(dir, 'clientes.csv');
      execFileSync('python3', ['-I', SCRIPT, salida]);
      expect(readFileSync(salida).equals(readFileSync(CSV))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PYODIDE_VERSION, PYODIDE_CDN } from '../../src/lib/python/version';

it('la versión de Pyodide del CDN coincide con el paquete npm usado en los tests', () => {
  const pkg = JSON.parse(readFileSync('node_modules/pyodide/package.json', 'utf8'));
  expect(PYODIDE_VERSION).toBe(pkg.version);
  expect(PYODIDE_CDN).toBe(`https://cdn.jsdelivr.net/pyodide/v${pkg.version}/full/`);
});

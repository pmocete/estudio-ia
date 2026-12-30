import { describe, it, expect, beforeAll } from 'vitest';
import { loadPyodide, type PyodideInterface } from 'pyodide';
import { ejecutar } from '../../src/lib/python/runner';

let py: PyodideInterface;
const sinArchivos = async () => new Uint8Array();

beforeAll(async () => {
  py = await loadPyodide();
}, 120_000);

describe('ejecutar', { timeout: 180_000 }, () => {
  it('captura stdout', async () => {
    const r = await ejecutar(py, { codigo: 'print(2+3)' }, sinArchivos);
    expect(r).toMatchObject({ ok: true, stdout: '5\n' });
  });

  it('devuelve el traceback si el código lanza', async () => {
    const r = await ejecutar(py, { codigo: 'x = 1\n1/0' }, sinArchivos);
    expect(r.ok).toBe(false);
    expect(r.fallo).toBe('codigo');
    expect(r.error).toContain('ZeroDivisionError');
  });

  it('comprobación fallida → solo el mensaje del assert', async () => {
    const r = await ejecutar(py, { codigo: 'x = 1', comprobaciones: 'assert x == 2, "x debería valer 2"' }, sinArchivos);
    expect(r).toMatchObject({ ok: false, fallo: 'comprobacion', error: 'x debería valer 2' });
  });

  it('comprobación superada → ok', async () => {
    const r = await ejecutar(py, { codigo: 'x = 2', comprobaciones: 'assert x == 2, "x debería valer 2"' }, sinArchivos);
    expect(r.ok).toBe(true);
  });

  it('assert sin mensaje da un texto genérico', async () => {
    const r = await ejecutar(py, { codigo: 'x = 1', comprobaciones: 'assert x == 2' }, sinArchivos);
    expect(r.fallo).toBe('comprobacion');
    expect(r.error).toBeTruthy();
  });

  it('error dentro de las comprobaciones (no assert) cuenta como fallo de comprobación con su traceback', async () => {
    const r = await ejecutar(py, { codigo: 'y = 1', comprobaciones: 'assert x == 1' }, sinArchivos);
    expect(r.fallo).toBe('comprobacion');
    expect(r.error).toContain('NameError');
  });

  it('las ejecuciones no comparten variables', async () => {
    await ejecutar(py, { codigo: 'secreto = 42' }, sinArchivos);
    const r = await ejecutar(py, { codigo: 'print(secreto)' }, sinArchivos);
    expect(r.ok).toBe(false);
    expect(r.error).toContain('NameError');
  });

  it('un error al dibujar la figura se muestra y no rompe la siguiente ejecución', async () => {
    const r = await ejecutar(py, { codigo: 'import matplotlib.pyplot as plt\nplt.plot([1, 2])\nplt.title(r"$\\frac{1}{$")' }, sinArchivos);
    expect(r.ok).toBe(false);
    expect(r.fallo).toBe('codigo');
    expect(r.error).toMatch(/figura/i);
    const r2 = await ejecutar(py, { codigo: 'import matplotlib.pyplot as plt\nplt.plot([3, 1])\nprint("sigue")' }, sinArchivos);
    expect(r2.ok).toBe(true);
    expect(r2.stdout).toBe('sigue\n');
    expect(r2.imagenes).toHaveLength(1);
  });

  it('plt.show() muestra la figura sin avisos en stderr', async () => {
    const r = await ejecutar(py, { codigo: 'import matplotlib.pyplot as plt\nplt.plot([1, 2])\nplt.show()' }, sinArchivos);
    expect(r.ok).toBe(true);
    expect(r.imagenes).toHaveLength(1);
    expect(r.stderr).toBe('');
  });

  it('devuelve las figuras de matplotlib como PNG', async () => {
    const r = await ejecutar(py, { codigo: 'import matplotlib.pyplot as plt\nplt.plot([1, 2])\nplt.figure()\nplt.plot([3, 1])' }, sinArchivos);
    expect(r.ok).toBe(true);
    expect(r.imagenes).toHaveLength(2);
    expect(r.imagenes[0]).toMatch(/^data:image\/png;base64,/);
    const r2 = await ejecutar(py, { codigo: 'print("sin figuras")' }, sinArchivos);
    expect(r2.imagenes).toHaveLength(0);
  });

  it('monta archivos en el sistema de ficheros', async () => {
    const leer = async (url: string) => {
      expect(url).toBe('/estudio-ia/datasets/test/mini.csv');
      return new TextEncoder().encode('a,b\n1,2\n');
    };
    const r = await ejecutar(
      py,
      { codigo: 'import pandas as pd\nprint(pd.read_csv("mini.csv").shape)', archivos: [{ ruta: 'mini.csv', url: '/estudio-ia/datasets/test/mini.csv' }] },
      leer,
    );
    expect(r).toMatchObject({ ok: true, stdout: '(1, 2)\n' });
  });

  it('carga scikit-learn a partir de los imports', async () => {
    const r = await ejecutar(py, { codigo: 'from sklearn.cluster import KMeans\nprint(KMeans(n_clusters=2).n_clusters)' }, sinArchivos);
    expect(r).toMatchObject({ ok: true, stdout: '2\n' });
  });

  it('no muestra avisos internos de Pyodide al usar KMeans', async () => {
    const r = await ejecutar(py, { codigo: 'from sklearn.cluster import KMeans\nimport numpy as np\nKMeans(n_clusters=2, n_init=10).fit(np.array([[0.0], [1.0], [5.0], [6.0]]))' }, sinArchivos);
    expect(r.ok).toBe(true);
    expect(r.stderr).toBe('');
  });

  it('separa stderr de stdout', async () => {
    const r = await ejecutar(py, { codigo: 'import sys\nprint("a")\nprint("b", file=sys.stderr)' }, sinArchivos);
    expect(r.stdout).toBe('a\n');
    expect(r.stderr).toBe('b\n');
  });

  it('Parquet funciona aunque pandas se importara antes que pyarrow', async () => {
    await ejecutar(py, { codigo: 'import pandas as pd\nprint(pd.DataFrame({"a": [1]}).shape)' }, sinArchivos);
    const r = await ejecutar(py, { codigo: 'import io\nimport pandas as pd\nb = io.BytesIO()\npd.DataFrame({"a": [1, 2]}).to_parquet(b)\nprint(pd.read_parquet(io.BytesIO(b.getvalue()))["a"].sum())' }, sinArchivos);
    expect(r.error ?? '').toBe('');
    expect(r.stdout).toBe('3\n');
  });
});

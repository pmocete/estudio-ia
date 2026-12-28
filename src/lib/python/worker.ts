/// <reference lib="webworker" />
import type { PyodideInterface } from 'pyodide';
import { ejecutar, type PeticionPython, type ResultadoPython } from './runner';
import { PYODIDE_CDN } from './version';

export type MensajeAlWorker = { id: number; req: PeticionPython };
export type MensajeDelWorker =
  | { id: number; estado: 'ejecutando' }
  | { id: number; res: ResultadoPython };

let pyodide: Promise<PyodideInterface> | null = null;

function cargar(): Promise<PyodideInterface> {
  pyodide ??= (async () => {
    const mod = await import(/* @vite-ignore */ `${PYODIDE_CDN}pyodide.mjs`);
    return mod.loadPyodide({ indexURL: PYODIDE_CDN }) as Promise<PyodideInterface>;
  })();
  return pyodide;
}

const leer = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`No se pudo descargar ${url} (${r.status})`);
  return new Uint8Array(await r.arrayBuffer());
};

let cola: Promise<void> = Promise.resolve();

self.onmessage = (e: MessageEvent<MensajeAlWorker>) => {
  const { id, req } = e.data;
  cola = cola.then(async () => {
    let py: PyodideInterface;
    try {
      py = await cargar();
    } catch {
      pyodide = null; // permite reintentar más tarde
      const res: ResultadoPython = {
        ok: false, stdout: '', stderr: '', imagenes: [], fallo: 'carga',
        error: 'No se pudo cargar Python. Comprueba tu conexión a Internet y vuelve a intentarlo.',
      };
      self.postMessage({ id, res } satisfies MensajeDelWorker);
      return;
    }
    self.postMessage({ id, estado: 'ejecutando' } satisfies MensajeDelWorker);
    let res: ResultadoPython;
    try {
      res = await ejecutar(py, req, leer);
    } catch (err) {
      // Nunca dejar una celda esperando: cualquier fallo inesperado vuelve como error
      res = {
        ok: false, stdout: '', stderr: '', imagenes: [], fallo: 'codigo',
        error: `Error inesperado al ejecutar: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
    self.postMessage({ id, res } satisfies MensajeDelWorker);
  }).catch(() => {}); // la cola sigue viva pase lo que pase
};

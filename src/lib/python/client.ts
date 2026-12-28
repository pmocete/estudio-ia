import type { PeticionPython, ResultadoPython } from './runner';
import type { MensajeAlWorker, MensajeDelWorker } from './worker';
import { url } from '../url';

export type { PeticionPython, ResultadoPython };
export type EstadoPython = 'cargando' | 'ejecutando';

interface Pendiente {
  resolve: (r: ResultadoPython) => void;
  onEstado?: (e: EstadoPython) => void;
}

let worker: Worker | null = null;
let siguiente = 1;
const pendientes = new Map<number, Pendiente>();

function obtenerWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e: MessageEvent<MensajeDelWorker>) => {
    const p = pendientes.get(e.data.id);
    if (!p) return;
    if ('estado' in e.data) p.onEstado?.(e.data.estado);
    else {
      pendientes.delete(e.data.id);
      p.resolve(e.data.res);
    }
  };
  return worker;
}

/** Ejecuta código Python en un Web Worker. Pyodide se descarga en la primera llamada. */
export function ejecutarEnNavegador(req: PeticionPython, onEstado?: (e: EstadoPython) => void): Promise<ResultadoPython> {
  const id = siguiente++;
  const peticion: PeticionPython = {
    ...req,
    archivos: req.archivos?.map((a) => ({ ...a, url: /^https?:/.test(a.url) ? a.url : url(a.url) })),
  };
  onEstado?.('cargando');
  return new Promise((resolve) => {
    pendientes.set(id, { resolve, onEstado });
    obtenerWorker().postMessage({ id, req: peticion } satisfies MensajeAlWorker);
  });
}

/** Detiene todo lo que se esté ejecutando: termina el worker (la próxima ejecución crea otro). */
export function detener(): void {
  worker?.terminate();
  worker = null;
  for (const [id, p] of pendientes) {
    pendientes.delete(id);
    p.resolve({ ok: false, stdout: '', stderr: '', imagenes: [], fallo: 'codigo', error: 'Ejecución detenida.' });
  }
}

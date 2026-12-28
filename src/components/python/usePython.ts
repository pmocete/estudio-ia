import { useState } from 'preact/hooks';
import { ejecutarEnNavegador, detener, type PeticionPython, type ResultadoPython } from '../../lib/python/client';

export type Estado = 'inactivo' | 'cargando' | 'ejecutando';

/** Estado de ejecución compartido por celdas y ejercicios. */
export function usePython() {
  const [estado, setEstado] = useState<Estado>('inactivo');
  const [resultado, setResultado] = useState<ResultadoPython | null>(null);

  async function ejecutar(req: PeticionPython): Promise<ResultadoPython> {
    setResultado(null);
    const r = await ejecutarEnNavegador(req, (e) => setEstado(e));
    setEstado('inactivo');
    setResultado(r);
    return r;
  }

  return { estado, resultado, setResultado, ejecutar, detener, ocupado: estado !== 'inactivo' };
}

export const datasetsComoArchivos = (ds: string[] = []) =>
  ds.map((d) => ({ ruta: d.split('/').pop()!, url: `datasets/${d}` }));

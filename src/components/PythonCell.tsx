import { useRef } from 'preact/hooks';
import CodeEditor, { type EditorApi } from './python/CodeEditor';
import Salida from './python/Salida';
import EstadoPython from './python/Estado';
import { usePython, datasetsComoArchivos } from './python/usePython';
import './python/python.css';

interface Props {
  codigo: string;
  paquetes?: string[];
  datasets?: string[];
  titulo?: string;
}

export default function PythonCell({ codigo, paquetes, datasets, titulo }: Props) {
  const api = useRef<EditorApi | null>(null);
  const py = usePython();

  const ejecutar = () => {
    if (py.ocupado) return;
    py.ejecutar({ codigo: api.current?.get() ?? codigo, paquetes, archivos: datasetsComoArchivos(datasets) });
  };

  return (
    <div class="ei-cell ei-card not-content" data-python-cell>
      <div class="ei-cell__barra">
        <span class="ei-cell__lang"><span class="ei-cell__py" aria-hidden="true">Py</span>{titulo ?? 'Python · editable'}</span>
        <div class="ei-cell__acciones">
          <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" title="Restaurar el código original" onClick={() => { api.current?.set(codigo); py.setResultado(null); }} disabled={py.ocupado}>↺ Restaurar</button>
          {py.ocupado ? (
            <button type="button" class="ei-btn ei-btn--danger ei-btn--sm" onClick={py.detener}>■ Detener</button>
          ) : (
            <button type="button" class="ei-btn ei-btn--sm" onClick={ejecutar} title="Ctrl/⌘ + Enter">▶ Ejecutar</button>
          )}
        </div>
      </div>
      <CodeEditor codigo={codigo} api={api} onEjecutar={ejecutar} />
      <EstadoPython estado={py.estado} />
      <Salida r={py.resultado} />
    </div>
  );
}

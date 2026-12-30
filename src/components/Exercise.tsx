import { useRef, useState } from 'preact/hooks';
import CodeEditor, { type EditorApi } from './python/CodeEditor';
import Salida from './python/Salida';
import EstadoPython from './python/Estado';
import { usePython, datasetsComoArchivos } from './python/usePython';
import { cargarProgreso, guardarProgreso, podar, registrar } from '../lib/progress';
import type { ResultadoPython } from '../lib/python/client';
import { inlineMd } from '../lib/inline';
import './python/python.css';

interface Props {
  tema: string;
  /** Ids de todos los ejercicios actuales del tema (para olvidar intentos de ejercicios borrados). */
  idsTema: string[];
  id: string;
  concepto: string;
  conceptoNombre: string;
  titulo: string;
  enunciadoHtml: string;
  inicial: string;
  solucion: string;
  comprobaciones: string;
  paquetes?: string[];
  datasets?: string[];
  /** «Ejercicio 3» o «Práctica · Paso 2». */
  etiqueta: string;
}

type Veredicto = { tipo: 'ok' | 'ko' | 'error'; texto: string } | null;

function veredictoDe(r: ResultadoPython): Veredicto {
  if (r.ok) return { tipo: 'ok', texto: 'Correcto ✓ Todas las comprobaciones se cumplen.' };
  if (r.fallo === 'comprobacion') return { tipo: 'ko', texto: r.error ?? 'Alguna comprobación no se cumple todavía.' };
  if (r.fallo === 'codigo' && r.error !== 'Ejecución detenida.') return { tipo: 'ko', texto: 'Tu código lanza un error antes de llegar a las comprobaciones (míralo abajo).' };
  return { tipo: 'error', texto: r.error ?? 'No se pudo ejecutar.' };
}

export default function Exercise(p: Props) {
  const api = useRef<EditorApi | null>(null);
  const py = usePython();
  const [veredicto, setVeredicto] = useState<Veredicto>(null);
  const archivos = datasetsComoArchivos(p.datasets);
  const codigo = () => api.current?.get() ?? p.inicial;

  async function comprobar() {
    if (py.ocupado) return;
    setVeredicto(null);
    const r = await py.ejecutar({ codigo: codigo(), comprobaciones: p.comprobaciones, paquetes: p.paquetes, archivos });
    const v = veredictoDe(r);
    setVeredicto(v);
    if (v && v.tipo !== 'error') {
      const actual = podar(cargarProgreso(), p.tema, 'ej:', p.idsTema);
      guardarProgreso(registrar(actual, p.tema, [{ itemId: `ej:${p.id}`, concepto: p.concepto, ok: r.ok }], new Date()));
    }
  }

  function ejecutar() {
    if (py.ocupado) return;
    setVeredicto(null);
    py.ejecutar({ codigo: codigo(), paquetes: p.paquetes, archivos });
  }

  function verSolucion() {
    if (!confirm('¿Ver la solución? Intenta resolverlo antes: equivocarse es la parte en la que se aprende.')) return;
    api.current?.set(p.solucion);
    setVeredicto(null);
    py.setResultado(null);
  }

  return (
    <section class="ei-ex ei-card not-content" data-ejercicio={p.id} aria-label={`Ejercicio: ${p.titulo}`}>
      <header class="ei-ex__head">
        <span class="ei-ex__badge">{p.etiqueta}</span>
        <h4 class="ei-ex__titulo">{p.titulo}</h4>
        <a class="ei-chip" href={`#${p.concepto}`}>{p.conceptoNombre}</a>
      </header>
      <div class="ei-ex__enunciado" dangerouslySetInnerHTML={{ __html: p.enunciadoHtml }} />
      <div class="ei-cell" data-python-cell>
        <div class="ei-cell__barra">
          <span class="ei-cell__lang"><span class="ei-cell__py" aria-hidden="true">Py</span>Tu solución</span>
          <div class="ei-cell__acciones">
            <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" onClick={() => { api.current?.set(p.inicial); setVeredicto(null); py.setResultado(null); }} disabled={py.ocupado}>↺ Restaurar</button>
            <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" onClick={verSolucion} disabled={py.ocupado}>Ver solución</button>
            {py.ocupado ? (
              <button type="button" class="ei-btn ei-btn--danger ei-btn--sm" onClick={py.detener}>■ Detener</button>
            ) : (
              <>
                <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" onClick={ejecutar} title="Ejecutar sin comprobar">▶ Ejecutar</button>
                <button type="button" class="ei-btn ei-btn--sm" onClick={comprobar}>Comprobar</button>
              </>
            )}
          </div>
        </div>
        <CodeEditor codigo={p.inicial} api={api} onEjecutar={comprobar} etiqueta={`Editor del ejercicio ${p.titulo}`} />
        <EstadoPython estado={py.estado} />
        {veredicto && (
          <div class={`ei-veredicto ei-veredicto--${veredicto.tipo}`} data-veredicto role="status">
            {veredicto.tipo === 'ok' ? null : <strong>Aún no: </strong>}
            {veredicto.texto.includes('\n') ? <pre>{veredicto.texto}</pre> : <span dangerouslySetInnerHTML={{ __html: inlineMd(veredicto.texto) }} />}
          </div>
        )}
        <Salida r={py.resultado} ocultarErrorComprobacion />
      </div>
    </section>
  );
}

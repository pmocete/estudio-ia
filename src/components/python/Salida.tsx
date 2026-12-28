import type { ResultadoPython } from '../../lib/python/client';

/** Muestra la salida de una ejecución: stdout, stderr, error y figuras. */
export default function Salida({ r, ocultarErrorComprobacion = false }: { r: ResultadoPython | null; ocultarErrorComprobacion?: boolean }) {
  if (!r) return null;
  const error = r.error && !(ocultarErrorComprobacion && r.fallo === 'comprobacion') ? r.error : '';
  const vacio = !r.stdout && !r.stderr && !error && r.imagenes.length === 0;
  return (
    <div class="ei-salida" aria-live="polite">
      {r.stdout && <pre class="ei-salida__stdout" data-salida-stdout>{r.stdout.replace(/\n$/, '')}</pre>}
      {r.stderr && <pre class="ei-salida__stderr">{r.stderr.replace(/\n$/, '')}</pre>}
      {error && <pre class="ei-salida__error" data-salida-error>{error.replace(/\n$/, '')}</pre>}
      {r.imagenes.map((src, i) => <img class="ei-salida__img" src={src} alt={`Figura ${i + 1} generada por el código`} key={i} />)}
      {vacio && r.ok && <p class="ei-salida__vacio">✓ Ejecutado sin salida.</p>}
    </div>
  );
}

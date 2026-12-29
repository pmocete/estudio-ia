import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { buscar, celda, MAPAS, NOMBRES, parsearMapa, type Algoritmo } from '../../lib/viz/busqueda';
import './viz.css';

const ALGS: Algoritmo[] = ['anchura', 'profundidad', 'coste', 'voraz', 'aestrella'];

const EXPLICA: Record<Algoritmo, string> = {
  anchura: 'Frontera = cola (FIFO). Se expande por niveles: primero todo lo que está a 1 paso, luego a 2…',
  profundidad: 'Frontera = pila (LIFO). Sigue siempre por el último vecino descubierto, hasta el fondo.',
  coste: 'Frontera = cola de prioridad por g, el coste acumulado. Se expande lo más barato hasta ahora.',
  voraz: 'Frontera = cola de prioridad por h, la distancia Manhattan estimada a la meta. Ignora lo que ya ha costado.',
  aestrella: 'Frontera = cola de prioridad por f = g + h: lo que ha costado más lo que se estima que falta.',
};

interface Props {
  /** Algoritmo y mapa con los que empieza (para usarlo en varios apartados del tema). */
  algoritmo?: Algoritmo;
  mapa?: string;
}

export default function BusquedaViz({ algoritmo = 'anchura', mapa = 'muro' }: Props) {
  const [alg, setAlg] = useState<Algoritmo>(algoritmo);
  const [mapaId, setMapaId] = useState(mapa);
  const m = useMemo(() => parsearMapa(MAPAS.find((x) => x.id === mapaId)!.texto), [mapaId]);
  const resultados = useMemo(() => Object.fromEntries(ALGS.map((a) => [a, buscar(m, a)])) as Record<Algoritmo, ReturnType<typeof buscar>>, [m]);
  const r = resultados[alg];

  const [paso, setPaso] = useState(0); // nº de nodos expandidos mostrados
  const [auto, setAuto] = useState(false);
  const timer = useRef<number | null>(null);
  const total = r.pasos.length;
  const terminado = paso >= total;

  const reiniciar = () => { setPaso(0); setAuto(false); };
  useEffect(() => {
    if (!auto) return;
    timer.current = window.setInterval(() => setPaso((p) => Math.min(p + 1, total)), 45);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [auto, total]);
  useEffect(() => { if (terminado) setAuto(false); }, [terminado]);

  const expandidos = new Set(r.pasos.slice(0, paso).map((p) => p.expandido));
  const frontera = new Set(paso > 0 ? r.pasos[paso - 1].frontera : [m.inicio]);
  const camino = new Set(terminado && r.camino ? r.camino : []);
  const actual = paso > 0 ? r.pasos[paso - 1].expandido : null;

  const T = 4; // tamaño de celda en unidades SVG
  const W = m.cols * T;
  const H = m.filas * T;

  const estado = (i: number) =>
    m.muro[i] ? 'muro' : camino.has(i) ? 'camino' : i === actual ? 'actual' : expandidos.has(i) ? 'expandido' : frontera.has(i) ? 'frontera' : 'libre';

  return (
    <figure class="ei-viz ei-card not-content" data-viz="busqueda" aria-label="Visualizador de algoritmos de búsqueda en una cuadrícula">
      <div class="ei-viz__cab">
        <p class="ei-eyebrow">Visualizador · Búsqueda en una cuadrícula</p>
        <p class="ei-viz__fase" aria-live="polite" data-fase={terminado ? 'fin' : 'buscar'}>
          {terminado ? (
            <span data-terminado><b>{r.camino ? 'Meta encontrada ✓' : 'Sin solución'}</b> {r.camino ? `Camino de ${r.camino.length - 1} pasos con coste ${r.coste}, tras expandir ${r.expandidos} nodos.` : ''}</span>
          ) : (
            <><b>{NOMBRES[alg]}.</b> {EXPLICA[alg]}</>
          )}
        </p>
      </div>

      <svg class="ei-viz__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Cuadrícula de ${m.filas} por ${m.cols}: ${expandidos.size} nodos expandidos, ${frontera.size} en la frontera`}>
        {m.muro.map((_, i) => {
          const [f, c] = celda(m, i);
          return (
            <rect key={i} x={c * T + 0.15} y={f * T + 0.15} width={T - 0.3} height={T - 0.3} rx="0.5"
              class="ei-bq__celda" data-estado={estado(i)} data-barro={m.coste[i] > 1 ? '' : undefined} />
          );
        })}
        {[m.inicio, m.meta].map((i, k) => {
          const [f, c] = celda(m, i);
          return (
            <text key={k} x={c * T + T / 2} y={f * T + T / 2 + 1.1} class="ei-bq__marca">{k === 0 ? 'S' : 'G'}</text>
          );
        })}
      </svg>

      <div class="ei-bq__leyenda" aria-hidden="true">
        <span><i data-estado="frontera" /> frontera</span>
        <span><i data-estado="expandido" /> expandido</span>
        <span><i data-estado="camino" /> camino</span>
        <span><i data-barro="" /> barro (cuesta 5)</span>
        <span><i data-estado="muro" /> muro</span>
      </div>

      <div class="ei-viz__datos">
        <div><span class="ei-eyebrow">Expandidos</span><b data-expandidos>{expandidos.size}</b></div>
        <div><span class="ei-eyebrow">En la frontera</span><b data-frontera>{frontera.size}</b></div>
        <div><span class="ei-eyebrow">Coste del camino</span><b data-coste>{terminado && r.coste !== null ? r.coste : '—'}</b></div>
      </div>

      <div class="ei-viz__controles">
        <label class="ei-viz__slider">
          <span>Algoritmo</span>
          <select class="ei-viz__select" aria-label="Algoritmo" value={alg} onChange={(e) => { reiniciar(); setAlg((e.target as HTMLSelectElement).value as Algoritmo); }}>
            {ALGS.map((a) => <option key={a} value={a}>{NOMBRES[a]}</option>)}
          </select>
        </label>
        <label class="ei-viz__slider">
          <span>Mapa</span>
          <select class="ei-viz__select" aria-label="Mapa" value={mapaId} onChange={(e) => { reiniciar(); setMapaId((e.target as HTMLSelectElement).value); }}>
            {MAPAS.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
          </select>
        </label>
        <div class="ei-viz__botones">
          <button type="button" class="ei-btn ei-btn--sm" onClick={() => setPaso((p) => Math.min(p + 1, total))} disabled={terminado || auto}>Paso</button>
          <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" onClick={() => setAuto((a) => !a)} disabled={terminado}>{auto ? <><span aria-hidden="true">❚❚ </span>Pausa</> : <><span aria-hidden="true">▶ </span>Animar</>}</button>
          <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" onClick={() => { setAuto(false); setPaso(total); }} disabled={terminado}><span aria-hidden="true">⏭ </span>Hasta el final</button>
          <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" onClick={() => { setAuto(false); setPaso(0); }}><span aria-hidden="true">↺ </span>Reiniciar</button>
        </div>
      </div>

      <table class="ei-bq__tabla" data-comparativa>
        <caption>Los cinco algoritmos en este mapa</caption>
        <thead><tr><th scope="col">Algoritmo</th><th scope="col">Expandidos</th><th scope="col">Longitud del camino</th><th scope="col">Coste</th></tr></thead>
        <tbody>
          {ALGS.map((a) => {
            const x = resultados[a];
            return (
              <tr key={a} data-alg={a} aria-current={a === alg ? 'true' : undefined}>
                <th scope="row">{NOMBRES[a]}</th>
                <td>{x.expandidos}</td>
                <td>{x.camino ? x.camino.length - 1 : '—'}</td>
                <td>{x.coste ?? '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <figcaption class="ei-viz__pie">
        Moverse a una celda libre cuesta 1 y al barro, 5. La heurística de la voraz y de A* es la <b>distancia Manhattan</b> (filas + columnas hasta la meta), que nunca sobreestima. Prueba el mapa del barro: ¿quién lo atraviesa y quién lo rodea?
      </figcaption>
    </figure>
  );
}

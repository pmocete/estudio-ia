import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { generarBlobs, inicializar, asignar, actualizar, inercia, type P } from '../../lib/viz/kmeans';
import './viz.css';

type Fase = 'asignar' | 'mover';

const N = 180;
const W = 100;
const H = 72;
// Los datos viven en [0,1]²; se dibujan en un lienzo 100×72 con margen.
const sx = (x: number) => 4 + x * (W - 8);
const sy = (y: number) => 4 + (1 - y) * (H - 8);

export default function KMeansViz() {
  const [k, setK] = useState(3);
  const [centrosReales, setCentrosReales] = useState(3);
  const [semillaDatos, setSemillaDatos] = useState(7);
  const [semillaInit, setSemillaInit] = useState(1);
  const puntos = useMemo(() => generarBlobs(semillaDatos, centrosReales, N), [semillaDatos, centrosReales]);

  const [centroides, setCentroides] = useState<P[]>(() => inicializar(puntos, k, semillaInit));
  const [previos, setPrevios] = useState<P[] | null>(null);
  const [etiquetas, setEtiquetas] = useState<number[] | null>(null);
  const [fase, setFase] = useState<Fase>('asignar');
  const [iteracion, setIteracion] = useState(0);
  const [convergido, setConvergido] = useState(false);
  const [historial, setHistorial] = useState<number[]>([]);
  const [auto, setAuto] = useState(false);
  const timer = useRef<number | null>(null);

  // Reiniciar cuando cambian datos, k o inicialización
  useEffect(() => {
    setCentroides(inicializar(puntos, k, semillaInit));
    setPrevios(null);
    setEtiquetas(null);
    setFase('asignar');
    setIteracion(0);
    setConvergido(false);
    setHistorial([]);
    setAuto(false);
  }, [puntos, k, semillaInit]);

  function paso() {
    if (convergido) return;
    if (fase === 'asignar') {
      const nuevas = asignar(puntos, centroides);
      const cambian = !etiquetas || nuevas.some((e, i) => e !== etiquetas[i]);
      setEtiquetas(nuevas);
      setHistorial((h) => [...h, inercia(puntos, nuevas, centroides)]);
      setPrevios(null);
      if (!cambian) {
        setConvergido(true);
        setAuto(false);
        return;
      }
      setFase('mover');
    } else {
      setPrevios(centroides);
      setCentroides(actualizar(puntos, etiquetas!, centroides));
      setIteracion((i) => i + 1);
      setFase('asignar');
    }
  }

  // Modo automático: un paso cada 650 ms hasta converger
  const pasoRef = useRef(paso);
  pasoRef.current = paso;
  useEffect(() => {
    if (!auto) return;
    timer.current = window.setInterval(() => pasoRef.current(), 650);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [auto]);

  const inerciaActual = historial.at(-1);
  const maxHist = Math.max(...historial, 1e-9);

  return (
    <figure class="ei-viz ei-card not-content" data-viz="kmeans" aria-label="Visualizador interactivo de K-means">
      <div class="ei-viz__cab">
        <p class="ei-eyebrow">Visualizador · K-means paso a paso</p>
        <p class="ei-viz__fase" data-fase={convergido ? 'fin' : fase}>
          {convergido ? (
            <span data-convergido><b>Convergido ✓</b> Al reasignar, ningún punto cambia de cluster: el algoritmo ha terminado.</span>
          ) : fase === 'asignar' ? (
            <><b>Fase 1 · Asignar.</b> Cada punto se pinta del color de su centroide más cercano.</>
          ) : (
            <><b>Fase 2 · Mover.</b> Cada centroide se desplaza a la media de los puntos de su color.</>
          )}
        </p>
      </div>

      <svg class="ei-viz__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Nube de ${N} puntos y ${k} centroides`}>
        <rect x="0" y="0" width={W} height={H} rx="2" class="ei-viz__fondo" />
        {puntos.map((p, i) => (
          <circle
            key={i}
            cx={sx(p[0])}
            cy={sy(p[1])}
            r="0.95"
            class="ei-viz__punto"
            data-cluster={etiquetas ? etiquetas[i] : undefined}
          />
        ))}
        {previos?.map((c, j) => (
          <line key={`t${j}`} x1={sx(c[0])} y1={sy(c[1])} x2={sx(centroides[j][0])} y2={sy(centroides[j][1])} class="ei-viz__rastro" data-cluster={j} />
        ))}
        {centroides.map((c, j) => (
          <g key={`c${j}`} class="ei-viz__centroide" data-centroide data-cluster={j} style={{ transform: `translate(${sx(c[0])}px, ${sy(c[1])}px)` }}>
            <circle r="3.2" class="ei-viz__halo" />
            <path d="M-1.9,-1.9 L1.9,1.9 M1.9,-1.9 L-1.9,1.9" class="ei-viz__cruz" />
          </g>
        ))}
      </svg>

      <div class="ei-viz__datos">
        <div><span class="ei-eyebrow">Iteración</span><b data-iteracion>{iteracion}</b></div>
        <div>
          <span class="ei-eyebrow">Inercia</span>
          <b>{inerciaActual === undefined ? '—' : inerciaActual.toFixed(3)}</b>
        </div>
        <svg class="ei-viz__spark" viewBox="0 0 60 16" aria-hidden="true">
          {historial.length > 1 && (
            <polyline
              points={historial.map((v, i) => `${(i / (historial.length - 1)) * 58 + 1},${15 - (v / maxHist) * 13}`).join(' ')}
            />
          )}
        </svg>
      </div>

      <div class="ei-viz__controles">
        <label class="ei-viz__slider">
          <span>Número de clusters (k): <b>{k}</b></span>
          <input type="range" min="1" max="8" value={k} aria-label="Número de clusters (k)" onInput={(e) => setK(+(e.target as HTMLInputElement).value)} />
        </label>
        <label class="ei-viz__slider">
          <span>Grupos reales en los datos: <b>{centrosReales}</b></span>
          <input type="range" min="2" max="6" value={centrosReales} aria-label="Grupos reales en los datos" onInput={(e) => setCentrosReales(+(e.target as HTMLInputElement).value)} />
        </label>
        <div class="ei-viz__botones">
          <button type="button" class="ei-btn ei-btn--sm" onClick={paso} disabled={convergido || auto}>
            Paso → {fase === 'asignar' ? 'asignar' : 'mover'}
          </button>
          <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" onClick={() => setAuto((a) => !a)} disabled={convergido}>
            {auto ? '❚❚ Pausa' : '▶▶ Hasta converger'}
          </button>
          <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" onClick={() => setSemillaInit((s) => s + 1)}>↻ Otros centroides iniciales</button>
          <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" onClick={() => setSemillaDatos((s) => s + 1)}>⟳ Nuevos datos</button>
        </div>
      </div>
      <figcaption class="ei-viz__pie">
        Prueba a poner un <b>k</b> distinto del número real de grupos, o a cambiar los centroides iniciales: a veces K-means acaba en una solución peor (un <em>mínimo local</em>).
      </figcaption>
    </figure>
  );
}

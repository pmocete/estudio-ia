import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { rng } from '../../lib/viz/kmeans';
import { generarDatos, formatearNumero, formatearRecta, coste, paso, minimosCuadrados, rejillaCoste, type Modo } from '../../lib/viz/gradiente';
import './viz.css';

const ALFAS = [0.01, 0.05, 0.1, 0.3, 0.5, 1, 1.5, 2, 2.5];
const MODOS: { id: Modo; nombre: string }[] = [
  { id: 'batch', nombre: 'Batch (todos los datos)' },
  { id: 'estocastico', nombre: 'Estocástico (1 dato)' },
  { id: 'minilotes', nombre: 'Minilotes (8 datos)' },
];
const INICIO = { w: -0.8, b: 2.4 };
const RW: [number, number] = [-1, 4];
const RB: [number, number] = [-2, 3];
const YMIN = -0.5, YMAX = 4.5;
const RES = 28;
const LIMITE = 1e6;
const MAX_AUTO = 600;

// Panel de datos y panel del mapa de colores: lienzos 100×72 con margen.
const W = 100, H = 72, M = 4;
const dx = (x: number) => M + x * (W - 2 * M);
const dy = (y: number) => H - M - ((y - YMIN) / (YMAX - YMIN)) * (H - 2 * M);
const mw = (w: number) => M + ((w - RW[0]) / (RW[1] - RW[0])) * (W - 2 * M);
const mb = (b: number) => H - M - ((b - RB[0]) / (RB[1] - RB[0])) * (H - 2 * M);

const num = formatearNumero;
const fmtCoste = (v: number) => (!Number.isFinite(v) ? '—' : v >= 1e5 ? v.toExponential(2).replace('.', ',') : num(v, 4));

interface Estado {
  w: number;
  b: number;
  it: number;
  costes: number[];
  tray: [number, number][];
  diverge: boolean;
}

function inicial(datos: [number, number][]): Estado {
  return { w: INICIO.w, b: INICIO.b, it: 0, costes: [coste(datos, INICIO.w, INICIO.b)], tray: [[INICIO.w, INICIO.b]], diverge: false };
}

export default function GradienteViz() {
  const datos = useMemo(() => generarDatos(7, 40, 2, 1, 0.3), []);
  const optimo = useMemo(() => minimosCuadrados(datos), [datos]);
  const rejilla = useMemo(() => rejillaCoste(datos, RW, RB, RES), [datos]);
  const escala = useMemo(() => {
    const logs = rejilla.flat().map((v) => Math.log10(v + 1e-3));
    return { min: Math.min(...logs), max: Math.max(...logs) };
  }, [rejilla]);

  const [idxAlfa, setIdxAlfa] = useState(2);
  const [modo, setModo] = useState<Modo>('batch');
  const [est, setEst] = useState<Estado>(() => inicial(datos));
  const [auto, setAuto] = useState(false);
  const rnd = useRef(rng(1));
  const alfa = ALFAS[idxAlfa];

  function reiniciar() {
    rnd.current = rng(1);
    setEst(inicial(datos));
    setAuto(false);
  }
  useEffect(reiniciar, [modo]);

  function dar() {
    setEst((e) => {
      if (e.diverge) return e;
      const n = paso(datos, e.w, e.b, alfa, modo, rnd.current);
      const j = coste(datos, n.w, n.b);
      if (!Number.isFinite(j) || j > LIMITE) return { ...e, diverge: true };
      return { w: n.w, b: n.b, it: e.it + 1, costes: [...e.costes, j], tray: [...e.tray, [n.w, n.b]], diverge: false };
    });
  }
  const darRef = useRef(dar);
  darRef.current = dar;

  useEffect(() => {
    if (!auto) return;
    const t = window.setInterval(() => darRef.current(), 90);
    return () => window.clearInterval(t);
  }, [auto]);
  useEffect(() => {
    if (auto && (est.diverge || est.it >= MAX_AUTO)) setAuto(false);
  }, [auto, est.diverge, est.it]);

  const jActual = est.costes[est.costes.length - 1];
  // Curva de coste en escala logarítmica: el coste de un descenso sano cae por órdenes de magnitud.
  const logs = est.costes.map((v) => Math.log10(v + 1e-9));
  const lmin = Math.min(...logs), lmax = Math.max(...logs);
  const yc = (l: number) => H - M - (lmax === lmin ? 0.5 : (l - lmin) / (lmax - lmin)) * (H - 2 * M);
  // Las muestras de la rejilla están en los extremos (i/(RES−1)): cada celda se centra en su muestra.
  const celda = (W - 2 * M) / (RES - 1);
  const celdaH = (H - 2 * M) / (RES - 1);
  const agotado = est.it >= MAX_AUTO;

  return (
    <figure class="ei-viz ei-card not-content" data-viz="gradiente" aria-label="Visualizador interactivo del descenso del gradiente">
      <div class="ei-viz__cab">
        <p class="ei-eyebrow">Visualizador · Descenso del gradiente</p>
        <p class="ei-viz__fase" data-fase={est.diverge ? 'diverge' : 'ok'}>
          {est.diverge ? (
            <span data-diverge role="status"><b>α demasiado grande: el coste se dispara.</b> Cada paso salta al otro lado del valle y acaba más lejos que antes. Reinicia y prueba con una α menor.</span>
          ) : (
            <>Cada paso mueve <b>w</b> y <b>b</b> un poco en la dirección que más reduce el coste <b>J</b>. El tamaño del paso lo marca α.</>
          )}
        </p>
      </div>

      <div class="ei-viz__paneles">
        <figure class="ei-viz__panel">
          <svg class="ei-viz__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Puntos de datos y recta actual">
            <defs><clipPath id="gv-clip-datos"><rect x="0" y="0" width={W} height={H} rx="2" /></clipPath></defs>
            <rect x="0" y="0" width={W} height={H} rx="2" class="ei-viz__fondo" />
            <g clip-path="url(#gv-clip-datos)">
              <line class="ei-viz__optima" x1={dx(0)} y1={dy(optimo.b)} x2={dx(1)} y2={dy(optimo.w + optimo.b)} />
              {datos.map(([x, y], i) => <circle key={i} cx={dx(x)} cy={dy(y)} r="0.95" class="ei-viz__punto" />)}
              <line data-recta class="ei-viz__recta" x1={dx(0)} y1={dy(est.b)} x2={dx(1)} y2={dy(est.w + est.b)} />
            </g>
          </svg>
          <figcaption class="ei-viz__leyenda">Datos y recta {formatearRecta(est.w, est.b)}. Línea discontinua: la mejor recta (mínimos cuadrados)</figcaption>
        </figure>

        <figure class="ei-viz__panel">
          <svg class="ei-viz__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Coste en cada iteración, en escala logarítmica">
            <rect x="0" y="0" width={W} height={H} rx="2" class="ei-viz__fondo" />
            {est.costes.length > 1 && (
              <polyline
                class="ei-viz__curva"
                points={est.costes.map((_, i) => `${M + (i / (est.costes.length - 1)) * (W - 2 * M)},${yc(logs[i])}`).join(' ')}
              />
            )}
          </svg>
          <figcaption class="ei-viz__leyenda">Coste J por iteración (escala log)</figcaption>
        </figure>

        <figure class="ei-viz__panel">
          <svg class="ei-viz__svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Mapa de colores del coste según w y b, con la trayectoria del descenso">
            <defs><clipPath id="gv-clip-mapa"><rect x={M} y={M} width={W - 2 * M} height={H - 2 * M} /></clipPath></defs>
            <rect x="0" y="0" width={W} height={H} rx="2" class="ei-viz__fondo" />
            <g clip-path="url(#gv-clip-mapa)">
              {rejilla.map((fila, i) =>
                fila.map((v, j) => {
                  const t = (Math.log10(v + 1e-3) - escala.min) / (escala.max - escala.min || 1);
                  return (
                    <rect key={`${i}-${j}`} class="ei-viz__celda" x={M + (j - 0.5) * celda} y={H - M - (i + 0.5) * celdaH} width={celda} height={celdaH} style={{ fillOpacity: (0.04 + 0.8 * (1 - t) ** 1.5).toFixed(3) }} />
                  );
                }),
              )}
            </g>
            <g clip-path="url(#gv-clip-mapa)">
              <polyline class="ei-viz__trayectoria" points={est.tray.map(([w, b]) => `${mw(w)},${mb(b)}`).join(' ')} />
              <circle data-posicion class="ei-viz__posicion" cx={mw(est.w)} cy={mb(est.b)} r="1.3" />
              <path data-minimo class="ei-viz__minimo" d={`M${mw(optimo.w) - 1.6},${mb(optimo.b) - 1.6} l3.2,3.2 m0,-3.2 l-3.2,3.2`} />
            </g>
            <text x={W / 2} y={H - 0.8} class="ei-viz__eje">w</text>
            <text x="1.2" y={H / 2} class="ei-viz__eje">b</text>
          </svg>
          <figcaption class="ei-viz__leyenda">Mapa de J(w, b): color más intenso = menos coste. ✕ = mínimo</figcaption>
        </figure>
      </div>

      <div class="ei-viz__datos">
        <div><span class="ei-eyebrow">Iteración</span><b data-iteracion>{est.it}</b></div>
        <div><span class="ei-eyebrow">Coste J</span><b data-coste>{fmtCoste(jActual)}</b></div>
        <div><span class="ei-eyebrow">w · b</span><b>{num(est.w)} · {num(est.b)}</b></div>
      </div>

      <div class="ei-viz__controles">
        <label class="ei-viz__slider">
          <span>Tasa de aprendizaje (α): <b>{num(alfa)}</b></span>
          <input type="range" min="0" max={ALFAS.length - 1} step="1" value={idxAlfa} aria-label="Tasa de aprendizaje (α)" aria-valuetext={num(alfa)} onInput={(e) => setIdxAlfa(+(e.target as HTMLInputElement).value)} />
        </label>
        <label class="ei-viz__slider">
          <span>Variante</span>
          <select class="ei-viz__select" value={modo} aria-label="Variante" onChange={(e) => setModo((e.target as HTMLSelectElement).value as Modo)}>
            {MODOS.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
          </select>
        </label>
        <div class="ei-viz__botones">
          <button type="button" class="ei-btn ei-btn--sm" onClick={dar} disabled={est.diverge || auto}>Paso</button>
          <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" aria-pressed={auto} onClick={() => setAuto((a) => !a)} disabled={est.diverge || agotado}>
            {auto ? '⏸ Pausa' : '▶ Animar'}
          </button>
          <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" onClick={reiniciar}>↻ Reiniciar</button>
        </div>
      </div>
      {agotado && !est.diverge && (
        <p class="ei-viz__aviso" data-limite role="status">Has llegado a {MAX_AUTO} pasos: la animación se detiene. Pulsa Reiniciar para empezar de nuevo.</p>
      )}
      <p class="ei-viz__pie">
        Con α muy pequeña el descenso es lento; con α grande oscila; pasada cierta α diverge. En la variante estocástica la trayectoria es ruidosa porque cada paso mira un solo dato.
      </p>
    </figure>
  );
}

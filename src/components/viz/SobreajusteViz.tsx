import { useId, useMemo, useState } from 'preact/hooks';
import { formatearNumero } from '../../lib/viz/gradiente';
import { ajustar, diagnostico, evaluar, generarMuestra, gradoOptimo, mse, razonSobreMinimo, formatearError, type Diagnostico, type ErrorGrado } from '../../lib/viz/polinomio';
import './viz.css';

const N_TRAIN = 15;
const N_TEST = 60;
const RUIDO = 0.25;
const GRADO_MAX = 15;
const TRAIN = generarMuestra(7, N_TRAIN, RUIDO);
const TEST = generarMuestra(8, N_TEST, RUIDO);
const ERRORES: ErrorGrado[] = Array.from({ length: GRADO_MAX }, (_, i) => {
  const c = ajustar(TRAIN.x, TRAIN.y, i + 1);
  return { grado: i + 1, train: mse(c, TRAIN.x, TRAIN.y), test: mse(c, TEST.x, TEST.y) };
});
const G_OPT = gradoOptimo(ERRORES);

const L = 100;
// Gráfico de la curva: x ∈ [0,1], y ∈ [−1,6 ; 1,6]. Lo que se sale del recuadro se recorta.
const Y0 = -1.6, Y1 = 1.6;
const px = (x: number) => x * L;
const py = (y: number) => L - ((y - Y0) / (Y1 - Y0)) * L;
// Gráfico de errores: grado 1…15 en x; error en escala logarítmica entre 10⁻² y 10³ (se recorta fuera).
const E0 = -2, E1 = 3;
const ex = (g: number) => 6 + ((g - 1) / (GRADO_MAX - 1)) * 90;
const ey = (e: number) => {
  const l = Math.log10(Math.max(e, 1e-300));
  return L - ((Math.min(E1, Math.max(E0, l)) - E0) / (E1 - E0)) * L;
};
const MUESTRAS = 200;
const num = formatearNumero;
const pot = (k: number) => (k < 0 ? `0,${'0'.repeat(-k - 1)}1` : num(10 ** k, 0));

const TEXTO: Record<Diagnostico, { titulo: string; resto: (g: number | null, grado: number, razon: number | null) => string }> = {
  subajuste: { titulo: 'Subajuste', resto: () => 'el polinomio es demasiado simple y no llega a seguir la forma de los datos.' },
  'buen ajuste': {
    titulo: 'Buen ajuste',
    resto: (g, grado, razon) => {
      if (g === null || razon === null) return 'no se puede comparar con el mejor grado.';
      if (grado === g) return `es el grado con menor error en test.`;
      const rz = `su error en test es ${num(razon, 2)} veces el del mejor grado (${num(g, 0)})`;
      return grado < g
        ? `${rz}; solo se habla de subajuste a partir de dos grados por debajo del mejor.`
        : `${rz}, sin pasar de 1,5 veces, que es donde empezaría el sobreajuste.`;
    },
  },
  sobreajuste: { titulo: 'Sobreajuste', resto: () => 'el polinomio se ajusta al ruido de los puntos de entrenamiento y generaliza peor: su error en test supera en más de 1,5 veces el del mejor grado.' },
};

export default function SobreajusteViz() {
  const uid = useId();
  const [grado, setGrado] = useState(1);
  const [real, setReal] = useState(false);

  const coefs = useMemo(() => ajustar(TRAIN.x, TRAIN.y, grado), [grado]);
  const err = ERRORES[grado - 1];
  const diag = diagnostico(grado, ERRORES);
  const t = TEXTO[diag];

  // La curva se corta en trozos donde no es finita; los valores enormes se acotan (el clip hace el resto).
  const trozos = useMemo(() => {
    const out: string[] = [];
    let actual: string[] = [];
    for (let i = 0; i <= MUESTRAS; i++) {
      const x = i / MUESTRAS;
      const y = evaluar(coefs, x);
      if (!Number.isFinite(y)) { if (actual.length > 1) out.push(actual.join(' ')); actual = []; continue; }
      actual.push(`${px(x).toFixed(2)},${py(Math.max(-1e3, Math.min(1e3, y))).toFixed(2)}`);
    }
    if (actual.length > 1) out.push(actual.join(' '));
    return out;
  }, [coefs]);
  const real_ = useMemo(
    () => Array.from({ length: MUESTRAS + 1 }, (_, i) => `${px(i / MUESTRAS).toFixed(2)},${py(Math.sin((2 * Math.PI * i) / MUESTRAS)).toFixed(2)}`).join(' '),
    [],
  );
  const linea = (k: 'train' | 'test') => ERRORES.map((e) => `${ex(e.grado).toFixed(2)},${ey(e[k]).toFixed(2)}`).join(' ');
  
  return (
    <figure class="ei-viz ei-card not-content" data-viz="sobreajuste" aria-label="Visualizador interactivo del sobreajuste al subir el grado de un polinomio">
      <div class="ei-viz__cab">
        <p class="ei-eyebrow">Visualizador · Sobreajuste y grado del polinomio</p>
        <p class="ei-viz__fase" data-diagnostico={diag} role="status">
          <b>{t.titulo}</b>: {t.resto(G_OPT, grado, razonSobreMinimo(grado, ERRORES))}
        </p>
      </div>

      <div class="ei-viz__paneles ei-viz__paneles--sobre">
        <figure class="ei-viz__panel">
          <svg class="ei-viz__svg" viewBox={`0 0 ${L} ${L}`} role="img" aria-label={`Puntos de entrenamiento y de test con el polinomio de grado ${num(grado, 0)}`}>
            <defs><clipPath id={`${uid}-clip`}><rect x="0" y="0" width={L} height={L} rx="2" /></clipPath></defs>
            <rect x="0" y="0" width={L} height={L} rx="2" class="ei-viz__fondo" />
            <g clip-path={`url(#${uid}-clip)`}>
              {real && <polyline data-real class="ei-viz__real" points={real_} />}
              {trozos.map((p, i) => <polyline key={i} data-curva class="ei-viz__ajuste" points={p} />)}
              {TEST.x.map((x, i) => <circle key={i} data-test class="ei-viz__ptest" cx={px(x)} cy={py(TEST.y[i])} r="1.3" />)}
              {TRAIN.x.map((x, i) => <circle key={i} data-train class="ei-viz__ptrain" cx={px(x)} cy={py(TRAIN.y[i])} r="1.5" />)}
            </g>
            {[-1, 0, 1].map((v) => <text key={v} class="ei-viz__eje ei-viz__eje--izq" x="1" y={py(v) - 1}>{v < 0 ? '−1' : v}</text>)}
          </svg>
          <figcaption class="ei-viz__leyenda">
            Puntos rellenos naranjas: los {N_TRAIN} de entrenamiento, con los que se ajusta el polinomio. Puntos huecos violetas: los {N_TEST} de test, que el modelo no ve al ajustar. Curva azul: el polinomio ajustado. {real && 'Línea discontinua gris: la función real, sin ruido. '}El eje vertical va de −1,6 a 1,6 (marcas en −1, 0 y 1). El gráfico recorta lo que se sale del recuadro: con grados altos la curva se dispara fuera de él y no se ve entera.
          </figcaption>
        </figure>

        <figure class="ei-viz__panel">
          <svg class="ei-viz__svg" viewBox={`0 0 ${L} ${L}`} role="img" aria-label="Error en entrenamiento y en test frente al grado, en escala logarítmica">
            <defs><clipPath id={`${uid}-clip2`}><rect x="0" y="0" width={L} height={L} rx="2" /></clipPath></defs>
            <rect x="0" y="0" width={L} height={L} rx="2" class="ei-viz__fondo" />
            <g clip-path={`url(#${uid}-clip2)`}>
              {[-2, -1, 0, 1, 2, 3].map((k) => <line key={k} class="ei-viz__rejilla" x1="0" x2={L} y1={ey(10 ** k)} y2={ey(10 ** k)} />)}
              <line data-grado-actual class="ei-viz__marca" x1={ex(grado)} x2={ex(grado)} y1="0" y2={L} />
              <polyline data-linea="train" class="ei-viz__lin-train" points={linea('train')} />
              <polyline data-linea="test" class="ei-viz__lin-test" points={linea('test')} />
              {ERRORES.map((e) => <circle key={`a${e.grado}`} class="ei-viz__mk-train" cx={ex(e.grado)} cy={ey(e.train)} r={e.grado === grado ? 2.2 : 1.2} />)}
              {ERRORES.map((e) => <circle key={`b${e.grado}`} class="ei-viz__mk-test" cx={ex(e.grado)} cy={ey(e.test)} r={e.grado === grado ? 2.2 : 1.2} />)}
            </g>
            {[-1, 0, 1, 2].map((k) => <text key={k} class="ei-viz__eje ei-viz__eje--izq" x="1" y={ey(10 ** k) - 1}>{pot(k)}</text>)}
            {[1, 5, 10, 15].map((g) => <text key={g} class="ei-viz__eje" x={ex(g)} y={L - 1.5}>{g}</text>)}
          </svg>
          <figcaption class="ei-viz__leyenda">
            Error cuadrático medio (eje vertical, escala logarítmica) según el grado (eje horizontal). Línea naranja con puntos rellenos: error en entrenamiento. Línea violeta con puntos huecos: error en test. El recuadro llega de 0,01 a 1.000: un error menor se dibuja pegado al borde inferior (el de entrenamiento baja casi a 0 con grados altos) y uno mayor, pegado al borde superior (el de test se dispara). La barra vertical discontinua marca el grado elegido.
          </figcaption>
        </figure>
      </div>

      <div class="ei-viz__datos">
        <div><span class="ei-eyebrow">Error en entrenamiento</span><b data-error-train>{formatearError(err.train)}</b></div>
        <div><span class="ei-eyebrow">Error en test</span><b data-error-test>{formatearError(err.test)}</b></div>
      </div>
      {grado >= N_TRAIN && (
        <p class="ei-viz__aviso" data-nota role="status">
          Con grado {num(grado, 0)} hay tantos coeficientes como puntos de entrenamiento o más: infinitas curvas pasan por todos ellos. Aquí se dibuja la de grado {N_TRAIN - 1}, la de menor grado que los interpola, así que la curva es idéntica a la del grado {N_TRAIN - 1}.
        </p>
      )}

      <div class="ei-viz__controles">
        <label class="ei-viz__slider">
          <span>Grado del polinomio: <b data-grado>{num(grado, 0)}</b></span>
          <input type="range" min="1" max={GRADO_MAX} step="1" value={grado} aria-label="Grado del polinomio" aria-valuetext={`grado ${num(grado, 0)}`} onInput={(e) => setGrado(+(e.target as HTMLInputElement).value)} />
        </label>
        <label class="ei-viz__check">
          <input type="checkbox" checked={real} onChange={(e) => setReal((e.target as HTMLInputElement).checked)} />
          <span>Función real</span>
        </label>
      </div>
      <p class="ei-viz__pie">
        Los datos salen de una onda (seno) más ruido. Con grado bajo la curva es demasiado rígida; al subir el grado el error en entrenamiento solo puede bajar, pero el de test baja hasta un mínimo y después sube: ahí empieza el sobreajuste. Criterio del diagnóstico: con g* el grado de menor error en test, hay subajuste si el grado es menor que g* − 1, y sobreajuste si es mayor que g* y su error en test supera 1,5 veces el de g*.
      </p>
    </figure>
  );
}

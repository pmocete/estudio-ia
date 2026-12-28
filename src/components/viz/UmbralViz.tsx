import { useId, useMemo, useState } from 'preact/hooks';
import { formatearNumero } from '../../lib/viz/gradiente';
import { auc, curvaRoc, generarPuntuaciones, matrizConfusion, metricas } from '../../lib/viz/umbral';
import './viz.css';

const N = 200;
const SEMILLA = 11;
const BINS = 20;
const L = 100;
// Histograma: puntuación 0…1 en x (de 3 a 97), recuento en y (el eje se ajusta al mayor recuento).
const hx = (s: number) => 3 + s * 94;
const HY0 = 90; // línea base
const HALTO = 78;
// ROC: FPR y TPR en 0…1 dentro de un recuadro con margen para las marcas.
const rx = (f: number) => 9 + f * 86;
const ry = (t: number) => 90 - t * 84;

const num = formatearNumero;
const pct = (f: number | null) => (f === null ? '—' : `${num(f * 100, 1)} %`);

export default function UmbralViz() {
  const uid = useId();
  const [umbral, setUmbral] = useState(0.5);
  const [sep, setSep] = useState(0.6);

  const datos = useMemo(() => generarPuntuaciones(SEMILLA, N, sep), [sep]);
  const curva = useMemo(() => curvaRoc(datos), [datos]);
  const area = useMemo(() => auc(curva), [curva]); // null si la ROC no está definida
  const bins = useMemo(() => {
    const c = [Array(BINS).fill(0), Array(BINS).fill(0)] as number[][];
    for (const d of datos) c[d.real][Math.min(BINS - 1, Math.floor(d.puntuacion * BINS))]++;
    return c;
  }, [datos]);
  const maxBin = Math.max(1, ...bins[0], ...bins[1]);

  const m = matrizConfusion(datos, umbral);
  const met = metricas(m);
  const fpr = met.especificidad === null ? null : 1 - met.especificidad;
  const predPos = m.vp + m.fp;
  const nPos = m.vp + m.fn;
  const nNeg = m.vn + m.fp;
  const polilinea = curva.map((q) => `${rx(q.fpr).toFixed(2)},${ry(q.tpr).toFixed(2)}`).join(' ');
  const relleno = `${rx(0)},${ry(0)} ${polilinea} ${rx(1)},${ry(0)}`;
  const anchoBin = 94 / BINS;
  const alto = (c: number) => (c / maxBin) * HALTO;

  const cualidad = area === null ? '' : area >= 0.99 ? 'casi perfecta' : area >= 0.9 ? 'muy buena' : area >= 0.7 ? 'aceptable' : Math.abs(area - 0.5) < 0.05 ? 'cercana a la de lanzar una moneda' : area > 0.5 ? 'débil' : 'peor que el azar';

  return (
    <figure class="ei-viz ei-card not-content" data-viz="umbral" aria-label="Visualizador interactivo del umbral de decisión, la matriz de confusión y la curva ROC">
      <div class="ei-viz__cab">
        <p class="ei-eyebrow">Visualizador · Umbral, matriz de confusión y curva ROC</p>
        <p class="ei-viz__fase" role="status">
          Con umbral <b>{num(umbral, 2)}</b> el modelo predice positivos a {num(predPos, 0)} de {num(N, 0)} ejemplos: acierta {num(m.vp, 0)} de los {num(nPos, 0)} positivos reales (sensibilidad <b>{pct(met.sensibilidad)}</b>) y falla con {num(m.fp, 0)} de los {num(nNeg, 0)} negativos reales (tasa de falsos positivos <b>{pct(fpr)}</b>).
        </p>
      </div>

      <div class="ei-viz__paneles ei-viz__paneles--umbral">
        <figure class="ei-viz__panel">
          <svg class="ei-viz__svg" viewBox={`0 0 ${L} ${L}`} role="img" aria-label={`Histograma de las puntuaciones de las dos clases con el umbral en ${num(umbral, 2)}`}>
            <defs>
              <pattern id={`${uid}-rayas`} width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="1.6" height="1.6" class="ei-viz__raya-fondo" />
                <line x1="0" y1="0" x2="0" y2="1.6" class="ei-viz__raya" />
              </pattern>
            </defs>
            <rect x="0" y="0" width={L} height={L} rx="2" class="ei-viz__fondo" />
            {bins[0].map((c0, i) => (
              <g key={i}>
                <rect data-barra="0" class="ei-viz__barra-0" x={hx(0) + i * anchoBin + 0.2} y={HY0 - alto(c0)} width={anchoBin / 2 - 0.2} height={alto(c0)} />
                <rect data-barra="1" class="ei-viz__barra-1" style={{ fill: `url(#${uid}-rayas)` }} x={hx(0) + i * anchoBin + anchoBin / 2} y={HY0 - alto(bins[1][i])} width={anchoBin / 2 - 0.2} height={alto(bins[1][i])} />
              </g>
            ))}
            <line x1={hx(0)} x2={hx(1)} y1={HY0} y2={HY0} class="ei-viz__base" />
            <line data-umbral-linea class="ei-viz__umbral" x1={hx(umbral)} x2={hx(umbral)} y1="4" y2={HY0} />
            {[0, 0.5, 1].map((v) => <text key={v} class="ei-viz__eje" x={hx(v)} y={L - 3}>{num(v, 1)}</text>)}
          </svg>
          <figcaption class="ei-viz__leyenda">
            Histograma de las {num(N, 0)} puntuaciones del modelo (eje horizontal, de 0 a 1; el vertical es el número de ejemplos en cada tramo de {num(1 / BINS, 2)}, sin marcas: la escala se ajusta al tramo más alto, así que al cambiar la separación la altura de las barras no es comparable entre un ajuste y otro). Cada tramo tiene dos barras: la lisa verde azulada es la clase 0 (negativos reales) y la rayada naranja, la clase 1 (positivos reales). La línea vertical de trazo grueso (negra en el tema claro, blanca en el oscuro) es el umbral: se predice positivo si la puntuación es ≥ umbral, es decir, a su derecha (la línea incluida).
          </figcaption>
        </figure>

        <figure class="ei-viz__panel">
          <svg class="ei-viz__svg" viewBox={`0 0 ${L} ${L}`} role="img" aria-label={`Curva ROC con AUC ${area === null ? 'no definida' : num(area, 3)}; el umbral actual está en tasa de falsos positivos ${pct(fpr)} y sensibilidad ${pct(met.sensibilidad)}`}>
            <rect x="0" y="0" width={L} height={L} rx="2" class="ei-viz__fondo" />
            {[0, 0.5, 1].map((v) => <line key={v} class="ei-viz__rejilla" x1={rx(0)} x2={rx(1)} y1={ry(v)} y2={ry(v)} />)}
            <polygon class="ei-viz__roc-area" points={relleno} />
            <line data-diagonal class="ei-viz__roc-diag" x1={rx(0)} y1={ry(0)} x2={rx(1)} y2={ry(1)} />
            <polyline data-roc class="ei-viz__roc" points={polilinea} />
            {fpr !== null && met.sensibilidad !== null && (
              <rect data-punto-roc class="ei-viz__roc-punto" x={rx(fpr) - 2} y={ry(met.sensibilidad) - 2} width="4" height="4" transform={`rotate(45 ${rx(fpr)} ${ry(met.sensibilidad)})`} />
            )}
            {[0, 0.5, 1].map((v) => <text key={`x${v}`} class="ei-viz__eje" x={rx(v)} y={L - 3}>{num(v, 1)}</text>)}
            <text class="ei-viz__eje" x={rx(0.75)} y={L - 3}>FPR</text>
            <text class="ei-viz__eje ei-viz__eje--izq" x="1" y={ry(0.75)}>TPR</text>
            {[0, 0.5, 1].map((v) => <text key={`y${v}`} class="ei-viz__eje ei-viz__eje--izq" x="1" y={ry(v) - 1}>{num(v, 1)}</text>)}
          </svg>
          <figcaption class="ei-viz__leyenda">
            Curva ROC: cada punto es un umbral posible. Eje horizontal: tasa de falsos positivos (FPR = 1 − especificidad); eje vertical: sensibilidad (TPR, también llamada recall). La línea azul gruesa es el modelo y el área sombreada bajo ella es el AUC. La diagonal discontinua gris es un clasificador aleatorio (AUC = 0,5). El rombo blanco con borde negro es el umbral actual: se mueve por la curva al deslizar el umbral. Arriba a la izquierda es lo ideal (todos los positivos sin ningún falso positivo).
          </figcaption>
        </figure>
      </div>

      <ul class="ei-viz__clases" aria-label="Leyenda de clases">
        <li><svg viewBox="-3 -3 6 6" width="14" height="14" aria-hidden="true"><rect class="ei-viz__barra-0" x="-2.5" y="-2.5" width="5" height="5" /></svg> Clase 0, negativa (barras lisas verde azuladas)</li>
        <li>
          <svg viewBox="-3 -3 6 6" width="14" height="14" aria-hidden="true">
            <defs><pattern id={`${uid}-ley`} width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.6" height="1.6" class="ei-viz__raya-fondo" /><line x1="0" y1="0" x2="0" y2="1.6" class="ei-viz__raya" /></pattern></defs>
            <rect class="ei-viz__barra-1" style={{ fill: `url(#${uid}-ley)` }} x="-2.5" y="-2.5" width="5" height="5" />
          </svg> Clase 1, positiva (barras rayadas naranjas)
        </li>
      </ul>

      <table class="ei-viz__matriz" data-matriz>
        <caption>Matriz de confusión con umbral {num(umbral, 2)} (filas: clase real; columnas: clase predicha, como en scikit-learn). Celdas con ✓ y borde continuo grueso: aciertos (VN y VP, la diagonal). Celdas con ✗ y borde discontinuo: errores (FP y FN). Estos bordes no tienen relación con los colores de las clases.</caption>
        <thead>
          <tr><td></td><th scope="col">Predicho 0 (negativo)</th><th scope="col">Predicho 1 (positivo)</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">Real 0 (negativo)</th><td data-celda="vn" class="ei-viz__celda--ok"><span>✓ VN, verdadero negativo</span><b>{num(m.vn, 0)}</b></td><td data-celda="fp" class="ei-viz__celda--mal"><span>✗ FP, falso positivo</span><b>{num(m.fp, 0)}</b></td></tr>
          <tr><th scope="row">Real 1 (positivo)</th><td data-celda="fn" class="ei-viz__celda--mal"><span>✗ FN, falso negativo</span><b>{num(m.fn, 0)}</b></td><td data-celda="vp" class="ei-viz__celda--ok"><span>✓ VP, verdadero positivo</span><b>{num(m.vp, 0)}</b></td></tr>
        </tbody>
      </table>

      <div class="ei-viz__datos ei-viz__datos--umbral">
        <div><span class="ei-eyebrow">Exactitud</span><b data-metrica="exactitud">{pct(met.exactitud)}</b></div>
        <div><span class="ei-eyebrow">Precisión</span><b data-metrica="precision">{pct(met.precision)}</b></div>
        <div><span class="ei-eyebrow">Sensibilidad (recall, TPR)</span><b data-metrica="sensibilidad">{pct(met.sensibilidad)}</b></div>
        <div><span class="ei-eyebrow">Especificidad</span><b data-metrica="especificidad">{pct(met.especificidad)}</b></div>
        <div><span class="ei-eyebrow">F1</span><b data-metrica="f1">{pct(met.f1)}</b></div>
        <div><span class="ei-eyebrow">FPR (1 − especificidad)</span><b data-metrica="fpr">{pct(fpr)}</b></div>
        <div><span class="ei-eyebrow">AUC</span><b data-auc>{area === null ? '—' : num(area, 3)}</b></div>
      </div>
      {met.precision === null && (
        <p class="ei-viz__aviso" data-nota role="status">
          Con este umbral el modelo no predice ningún positivo (VP = FP = 0), así que la precisión, VP / (VP + FP), tiene denominador 0 y no está definida: se muestra «—».
        </p>
      )}
      <p class="ei-viz__aviso ei-viz__aviso--neutro" role="status">
        {area === null
          ? 'AUC no definida: hace falta al menos un positivo y un negativo reales.'
          : <>En esta muestra, AUC = <b>{num(area, 3)}</b>: curva {cualidad}. Es la probabilidad de que un positivo elegido al azar reciba más puntuación que un negativo elegido al azar (los empates cuentan la mitad). Con otra muestra de las mismas distribuciones saldría un valor algo distinto.</>}
      </p>
      {m.vp === 0 && met.f1 !== null && (
        <p class="ei-viz__aviso ei-viz__aviso--neutro" data-nota-f1 role="status">
          F1 = 2·VP / (2·VP + FP + FN) = 0 porque VP = 0: el modelo no acierta ningún positivo real, así que F1 vale 0 aunque la precisión no esté definida o sea 0.
        </p>
      )}

      <div class="ei-viz__controles">
        <label class="ei-viz__slider">
          <span>Umbral: <b data-umbral>{num(umbral, 2)}</b></span>
          <input type="range" min="0" max="1" step="0.01" value={umbral} aria-label="Umbral" aria-valuetext={`umbral ${num(umbral, 2)}`} onInput={(e) => setUmbral(+(e.target as HTMLInputElement).value)} />
        </label>
        <label class="ei-viz__slider">
          <span>Separación entre clases: <b>{num(sep, 2)}</b></span>
          <input type="range" min="0" max="1" step="0.01" value={sep} aria-label="Separación entre clases" aria-valuetext={`separación ${num(sep, 2)}`} onInput={(e) => setSep(+(e.target as HTMLInputElement).value)} />
        </label>
      </div>
      <p class="ei-viz__pie">
        Un clasificador da una puntuación entre 0 y 1 y se predice positivo (clase 1) si puntuación ≥ umbral. Bajar el umbral captura más positivos reales (sube la sensibilidad) a costa de más falsos positivos; subirlo hace lo contrario. Precisión es VP / (VP + FP): de lo que predice positivo, cuánto lo es de verdad. Exactitud es (VP + VN) / total: la proporción de aciertos de cualquier clase. Sensibilidad (recall, TPR) es VP / (VP + FN). Especificidad es VN / (VN + FP) y FPR = 1 − especificidad. F1 = 2·VP / (2·VP + FP + FN) es la media armónica de precisión y sensibilidad. Cada métrica muestra «—» cuando su denominador es 0. La curva ROC resume todos los umbrales a la vez; con separación 0 las dos clases tienen la misma distribución y la curva sigue la diagonal, y con separación 1 casi no se solapan.
      </p>
    </figure>
  );
}

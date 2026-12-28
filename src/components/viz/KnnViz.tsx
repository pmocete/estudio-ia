import { useId, useMemo, useState } from 'preact/hooks';
import type { P } from '../../lib/viz/kmeans';
import { formatearNumero } from '../../lib/viz/gradiente';
import { cambiosFrontera, exactitud, generarClases, mapaFrontera, predecir, vecinos } from '../../lib/viz/knn';
import './viz.css';

const N_TRAIN = 80;
const N_TEST = 60;
const SEMILLA_TRAIN = 5;
const SEMILLA_TEST = 6;
const RES = 40;
const L = 100;
const KS = Array.from({ length: 26 }, (_, i) => 2 * i + 1); // 1, 3, …, 51
const ERR_MAX = 0.5;
// Los datos viven en [0,1]²; y crece hacia arriba.
const px = (x: number) => x * L;
const py = (y: number) => L - y * L;
const ex = (k: number) => 6 + ((k - 1) / (KS[KS.length - 1] - 1)) * 90;
const ey = (e: number) => L - (Math.min(ERR_MAX, Math.max(0, e)) / ERR_MAX) * L;

const num = formatearNumero;
const pct = (f: number | null) => (f === null ? '—' : `${num(f * 100, 1)} %`);
const NOMBRE = ['verde azulado', 'naranja'] as const;

/** Marca de un punto: clase 0 = círculo, clase 1 = cuadrado (además del color). */
function Marca({ dato, tipo, clase, x, y }: { dato: string; tipo: 'train' | 'test'; clase: 0 | 1; x: number; y: number }) {
  const c = `ei-viz__knn-${tipo} ei-viz__knn-${tipo}--${clase}`;
  const attr = { [dato]: true };
  return clase === 0
    ? <circle {...attr} class={c} cx={x} cy={y} r={tipo === 'train' ? 1.5 : 1.4} />
    : <rect {...attr} class={c} x={x - 1.4} y={y - 1.4} width="2.8" height="2.8" />;
}

export default function KnnViz() {
  const uid = useId();
  const [ik, setIk] = useState(0);
  const [ruido, setRuido] = useState(0.12);
  const [consulta, setConsulta] = useState<P | null>(null);
  const k = KS[ik];

  const train = useMemo(() => generarClases(SEMILLA_TRAIN, N_TRAIN, ruido), [ruido]);
  const test = useMemo(() => generarClases(SEMILLA_TEST, N_TEST, ruido), [ruido]);
  const mapa = useMemo(() => mapaFrontera(train, k, RES), [train, k]);
  const cambios = cambiosFrontera(mapa);
  const cambiosK1 = useMemo(() => cambiosFrontera(mapaFrontera(train, 1, RES)), [train]);
  const errores = useMemo(
    () => KS.map((kk) => ({ k: kk, train: exactitud(train, train, kk), test: exactitud(train, test, kk) })),
    [train, test],
  );
  const accK1 = errores[0].train;
  const accTrain = errores[ik].train;
  const accTest = errores[ik].test;
  const linea = (campo: 'train' | 'test') =>
    errores.map((e) => `${ex(e.k).toFixed(2)},${ey(e[campo] === null ? 0 : 1 - e[campo]!).toFixed(2)}`).join(' ');

  const vec = useMemo(() => (consulta ? vecinos(train, consulta, k) : []), [train, consulta, k]);
  const clasePred = consulta ? predecir(train, consulta, k) : null;
  const votos1 = vec.filter((v) => v.clase === 1).length;
  const votos = [vec.length - votos1, votos1];
  const radio = consulta && vec.length ? Math.hypot(vec[vec.length - 1].p[0] - consulta[0], vec[vec.length - 1].p[1] - consulta[1]) : 0;

  const clic = (ev: MouseEvent) => {
    const r = (ev.currentTarget as SVGSVGElement).getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return;
    const x = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, 1 - (ev.clientY - r.top) / r.height));
    setConsulta([x, y]);
  };

  return (
    <figure class="ei-viz ei-card not-content" data-viz="knn" aria-label="Visualizador interactivo de los k vecinos más próximos (KNN)">
      <div class="ei-viz__cab">
        <p class="ei-eyebrow">Visualizador · Vecinos más próximos (KNN)</p>
        <p class="ei-viz__fase" role="status">
          Con <b>k = {num(k, 0)}</b> {k === 1 ? 'vecino' : 'vecinos'}: exactitud <b>{pct(accTrain)}</b> en entrenamiento y <b>{pct(accTest)}</b> en test. La frontera tiene <b>{num(cambios, 0)}</b> cambios de clase entre celdas vecinas{k !== 1 && <> (con k = 1 tendría {num(cambiosK1, 0)})</>}.
        </p>
      </div>

      <div class="ei-viz__paneles ei-viz__paneles--knn">
        <figure class="ei-viz__panel">
          <svg class="ei-viz__svg ei-viz__svg--clic" viewBox={`0 0 ${L} ${L}`} role="img" aria-label="Plano con los puntos de las dos clases y la frontera que predice KNN; haz clic para marcar un punto nuevo" onClick={clic}>
            <defs><clipPath id={`${uid}-clip`}><rect x="0" y="0" width={L} height={L} rx="2" /></clipPath></defs>
            <rect x="0" y="0" width={L} height={L} rx="2" class="ei-viz__fondo" />
            <g clip-path={`url(#${uid}-clip)`}>
              {mapa.map((fila, f) => fila.map((c, col) => (
                <rect key={`${f}-${col}`} class={`ei-viz__mapa ei-viz__mapa--${c}`} x={(col * L) / RES} y={(f * L) / RES} width={L / RES + 0.05} height={L / RES + 0.05} />
              )))}
              {consulta && <circle data-radio class="ei-viz__radio" cx={px(consulta[0])} cy={py(consulta[1])} r={radio * L} />}
              {consulta && vec.map((v, i) => (
                <line key={i} data-vecino class="ei-viz__lin-vecino" x1={px(consulta[0])} y1={py(consulta[1])} x2={px(v.p[0])} y2={py(v.p[1])} />
              ))}
              {test.map((t, i) => <Marca key={`t${i}`} dato="data-test" tipo="test" clase={t.clase} x={px(t.p[0])} y={py(t.p[1])} />)}
              {train.map((t, i) => <Marca key={`e${i}`} dato="data-train" tipo="train" clase={t.clase} x={px(t.p[0])} y={py(t.p[1])} />)}
              {consulta && vec.map((v, i) => (
                <g key={`a${i}`} class="ei-viz__anillo"><circle class="ei-viz__anillo-borde" cx={px(v.p[0])} cy={py(v.p[1])} r="2.6" /><circle class="ei-viz__anillo-luz" cx={px(v.p[0])} cy={py(v.p[1])} r="2.6" /></g>
              ))}
              {consulta && <rect data-consulta class="ei-viz__consulta" x={px(consulta[0]) - 2} y={py(consulta[1]) - 2} width="4" height="4" transform={`rotate(45 ${px(consulta[0])} ${py(consulta[1])})`} />}
            </g>
          </svg>
          <figcaption class="ei-viz__leyenda">
            Puntos rellenos: los {N_TRAIN} de entrenamiento, con los que KNN decide; puntos huecos: los {N_TEST} de test, que no usa. Las dos clases se distinguen por color y por forma: círculos verde azulado y cuadrados naranjas. El fondo, en cuadrícula de {RES}×{RES}, pinta cada celda del color de la clase que KNN predeciría ahí: el borde entre colores es la frontera. Haz clic en el plano para marcar un punto nuevo (rombo blanco con borde negro): se dibujan líneas hasta sus k vecinos más próximos (cada uno con un anillo blanco de borde negro), la circunferencia pasa por el más lejano de ellos, y su clase será la que gane entre esos k.
          </figcaption>
        </figure>

        <figure class="ei-viz__panel">
          <svg class="ei-viz__svg" viewBox={`0 0 ${L} ${L}`} role="img" aria-label="Error en entrenamiento y en test frente a k">
            <defs><clipPath id={`${uid}-clip2`}><rect x="0" y="0" width={L} height={L} rx="2" /></clipPath></defs>
            <rect x="0" y="0" width={L} height={L} rx="2" class="ei-viz__fondo" />
            <g clip-path={`url(#${uid}-clip2)`}>
              {[0, 0.1, 0.2, 0.3, 0.4].map((v) => <line key={v} class="ei-viz__rejilla" x1="0" x2={L} y1={ey(v)} y2={ey(v)} />)}
              <line data-k-actual class="ei-viz__marca" x1={ex(k)} x2={ex(k)} y1="0" y2={L} />
              <polyline data-linea="train" class="ei-viz__lin-knn-train" points={linea('train')} />
              <polyline data-linea="test" class="ei-viz__lin-knn-test" points={linea('test')} />
              {errores.map((e) => <circle key={`a${e.k}`} class="ei-viz__mk-knn-train" cx={ex(e.k)} cy={ey(e.train === null ? 0 : 1 - e.train)} r={e.k === k ? 2.2 : 1.1} />)}
              {errores.map((e) => <circle key={`b${e.k}`} class="ei-viz__mk-knn-test" cx={ex(e.k)} cy={ey(e.test === null ? 0 : 1 - e.test)} r={e.k === k ? 2.2 : 1.1} />)}
            </g>
            {[0, 0.2, 0.4].map((v) => <text key={v} class="ei-viz__eje ei-viz__eje--izq" x="1" y={ey(v) - 1}>{num(v * 100, 0)} %</text>)}
            {[1, 11, 21, 31, 41, 51].map((v) => <text key={v} class="ei-viz__eje" x={ex(v)} y={L - 1.5}>{v}</text>)}
          </svg>
          <figcaption class="ei-viz__leyenda">
            Error (100 % − exactitud, eje vertical de 0 a 50 %; lo que pase de 50 % se recorta) según k (eje horizontal, solo valores impares). Línea naranja con puntos rellenos: error en entrenamiento. Línea violeta con puntos huecos: error en test. La barra vertical discontinua marca el k elegido.
          </figcaption>
        </figure>
      </div>

      <ul class="ei-viz__clases" aria-label="Leyenda de clases">
        <li><svg viewBox="-3 -3 6 6" width="14" height="14" aria-hidden="true"><circle class="ei-viz__knn-train ei-viz__knn-train--0" r="2" /></svg> Clase verde azulado (círculos)</li>
        <li><svg viewBox="-3 -3 6 6" width="14" height="14" aria-hidden="true"><rect class="ei-viz__knn-train ei-viz__knn-train--1" x="-2" y="-2" width="4" height="4" /></svg> Clase naranja (cuadrados)</li>
      </ul>
      <div class="ei-viz__datos ei-viz__datos--knn">
        <div><span class="ei-eyebrow">Exactitud en entrenamiento</span><b data-exactitud="entrenamiento">{pct(accTrain)}</b></div>
        <div><span class="ei-eyebrow">Exactitud en test</span><b data-exactitud="test">{pct(accTest)}</b></div>
        <div><span class="ei-eyebrow">Cambios de frontera</span><b data-cambios>{num(cambios, 0)}</b></div>
      </div>

      <p class="ei-viz__aviso ei-viz__aviso--neutro" data-consulta-texto role="status">
        {consulta === null || clasePred === null
          ? 'Aún no has marcado ningún punto: haz clic en el plano o pulsa «Punto de ejemplo».'
          : <>Punto marcado en ({num(consulta[0], 2)}; {num(consulta[1], 2)}): de sus {num(vec.length, 0)} {vec.length === 1 ? 'vecino' : 'vecinos'}, {num(votos[0], 0)} son verde azulado y {num(votos[1], 0)} naranjas. Predicción: <b data-prediccion={clasePred}>{NOMBRE[clasePred]}</b>.</>}
      </p>

      <div class="ei-viz__controles">
        <label class="ei-viz__slider">
          <span>Vecinos (k): <b data-k>{num(k, 0)}</b></span>
          <input type="range" min="0" max={KS.length - 1} step="1" value={ik} aria-label="Vecinos (k)" aria-valuetext={`${num(k, 0)} ${k === 1 ? 'vecino' : 'vecinos'}`} onInput={(e) => setIk(+(e.target as HTMLInputElement).value)} />
        </label>
        <label class="ei-viz__slider">
          <span>Ruido: <b>{num(ruido, 2)}</b></span>
          <input type="range" min="0" max="0.25" step="0.01" value={ruido} aria-label="Ruido" aria-valuetext={`ruido ${num(ruido, 2)}`} onInput={(e) => setRuido(+(e.target as HTMLInputElement).value)} />
        </label>
        <div class="ei-viz__botones">
          <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" onClick={() => setConsulta([0.5, 0.5])}>Punto de ejemplo</button>
          <button type="button" class="ei-btn ei-btn--ghost ei-btn--sm" disabled={consulta === null} onClick={() => setConsulta(null)}>Quitar punto</button>
        </div>
      </div>
      <p class="ei-viz__pie">
        KNN no aprende ningún parámetro: para clasificar un punto busca los k más cercanos del entrenamiento y vota. Aquí k es siempre impar y hay dos clases, así que nunca hay empate (con k par o con más de dos clases sí podría haberlo: esta librería lo resuelve dando la clase del vecino más cercano, mientras que scikit-learn elegiría la de menor etiqueta). {accK1 === 1
          ? 'Con k = 1 cada punto de entrenamiento se acierta a sí mismo, pero la frontera sigue hasta el último ruido; '
          : 'Con k = 1 no todos los puntos de entrenamiento se aciertan: con este ruido hay puntos de clases distintas que coinciden en el mismo sitio, y la frontera sigue hasta el último ruido; '}al subir k se suaviza, hasta que con k grande el modelo se vuelve demasiado simple. Mira dónde el error en test es menor.
      </p>
    </figure>
  );
}

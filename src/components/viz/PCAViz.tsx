import { useId, useMemo, useState } from 'preact/hooks';
import type { P } from '../../lib/viz/kmeans';
import { formatearNumero } from '../../lib/viz/gradiente';
import { generarNube, pca2d, proyectar, varianzaExplicada } from '../../lib/viz/pca';
import './viz.css';

const N = 80;
const SEMILLA = 11;
const L = 100;
// Los datos viven en [0,1]²; el lienzo enseña todo [0,1]²; lo que se sale (colas de una nube muy alargada) se recorta.
const V0 = 0, V1 = 1;
const sx = (x: number) => ((x - V0) / (V1 - V0)) * L;
const sy = (y: number) => L - ((y - V0) / (V1 - V0)) * L;

const num = formatearNumero;
const pct = (f: number | null) => (f === null ? '—' : `${num(f * 100, 1)} %`);

/** Flecha de `desde` a `hasta` (en coordenadas de datos); nada si no tiene longitud. */
function Flecha({ desde, hasta, clase, dato }: { desde: P; hasta: P; clase: string; dato: string }) {
  const [x1, y1, x2, y2] = [sx(desde[0]), sy(desde[1]), sx(hasta[0]), sy(hasta[1])];
  const largo = Math.hypot(x2 - x1, y2 - y1);
  if (!(largo > 1e-6)) return null;
  const [ux, uy] = [(x2 - x1) / largo, (y2 - y1) / largo];
  const h = Math.min(3.2, largo * 0.5);
  const punta = `${x2},${y2} ${x2 - h * ux + h * 0.45 * uy},${y2 - h * uy - h * 0.45 * ux} ${x2 - h * ux - h * 0.45 * uy},${y2 - h * uy + h * 0.45 * ux}`;
  return (
    <g class={clase} data-flecha={dato}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <polygon points={punta} />
    </g>
  );
}

export default function PCAViz() {
  const uid = useId();
  const [grados, setGrados] = useState(35);
  const [alarg, setAlarg] = useState(3);
  const [proy, setProy] = useState(false);

  const puntos = useMemo(() => generarNube(SEMILLA, N, (grados * Math.PI) / 180, alarg), [grados, alarg]);
  const { media, ejes } = useMemo(() => pca2d(puntos), [puntos]);
  const [r1, r2] = varianzaExplicada(ejes);
  const sombras = useMemo(() => proyectar(puntos, media, ejes[0].direccion), [puntos, media, ejes]);
  const punta = (e: (typeof ejes)[number]): P => [
    media[0] + 2 * Math.sqrt(e.varianza) * e.direccion[0],
    media[1] + 2 * Math.sqrt(e.varianza) * e.direccion[1],
  ];

  return (
    <figure class="ei-viz ei-card not-content" data-viz="pca" aria-label="Visualizador interactivo del análisis de componentes principales">
      <div class="ei-viz__cab">
        <p class="ei-eyebrow">Visualizador · Análisis de componentes principales (PCA)</p>
        <p class="ei-viz__fase">
          {r1 === null ? (
            <span data-sin-varianza role="status"><b>La nube no tiene varianza</b>: todos los puntos coinciden y no hay una dirección que destaque.</span>
          ) : (
            <>La <b>PC1</b> es la dirección en la que la nube más se estira: conserva <b>{pct(r1)}</b> de la varianza. La <b>PC2</b> es perpendicular y recoge el resto.</>
          )}
        </p>
      </div>

      <div class="ei-viz__paneles ei-viz__paneles--pca">
        <figure class="ei-viz__panel">
          <svg class="ei-viz__svg" viewBox={`0 0 ${L} ${L}`} role="img" aria-label="Nube de puntos con las dos componentes principales">
            <defs><clipPath id={`${uid}-clip`}><rect x="0" y="0" width={L} height={L} rx="2" /></clipPath></defs>
            <rect x="0" y="0" width={L} height={L} rx="2" class="ei-viz__fondo" />
            <g clip-path={`url(#${uid}-clip)`}>
              {proy && puntos.map(([x, y], i) => (
                <line key={i} data-proyeccion class="ei-viz__proy" x1={sx(x)} y1={sy(y)} x2={sx(sombras[i][0])} y2={sy(sombras[i][1])} />
              ))}
              {puntos.map(([x, y], i) => <circle key={i} cx={sx(x)} cy={sy(y)} r="1.1" class="ei-viz__punto" />)}
              {proy && sombras.map(([x, y], i) => <circle key={i} data-sombra class="ei-viz__sombra" cx={sx(x)} cy={sy(y)} r="0.9" />)}
              <Flecha dato="2" clase="ei-viz__pc ei-viz__pc--2" desde={media} hasta={punta(ejes[1])} />
              <Flecha dato="1" clase="ei-viz__pc ei-viz__pc--1" desde={media} hasta={punta(ejes[0])} />
              <circle class="ei-viz__media" cx={sx(media[0])} cy={sy(media[1])} r="1.2" />
            </g>
          </svg>
          <figcaption class="ei-viz__leyenda">
            Puntos grises: los datos. Flecha azul: PC1. Flecha naranja: PC2. Cada flecha mide dos desviaciones típicas en su dirección y sale de la media (círculo con borde). Los puntos que se salen del recuadro no se dibujan, pero cuentan en la varianza.
            {proy && ' Segmentos finos: cada punto se proyecta perpendicularmente sobre PC1 y cae en un punto azul de la recta de PC1.'}
          </figcaption>
        </figure>

        <div class="ei-viz__panel ei-viz__barras" role="group" aria-label="Varianza explicada por componente">
          <span class="ei-eyebrow">Varianza explicada</span>
          {[{ k: 1, r: r1 }, { k: 2, r: r2 }].map(({ k, r }) => (
            <div key={k} class={`ei-viz__barra ei-viz__barra--${k}`} data-varianza={k} role="meter" aria-label={`Varianza explicada por PC${k}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={r === null ? undefined : Math.round(r * 1000) / 10} aria-valuetext={pct(r)}>
              <span class="ei-viz__barra-nombre">PC{k}</span>
              <span class="ei-viz__barra-pista"><span class="ei-viz__barra-relleno" style={{ width: `${r === null ? 0 : r * 100}%` }} /></span>
              <b class="ei-viz__barra-valor">{pct(r)}</b>
            </div>
          ))}
          <p class="ei-viz__leyenda">
            {r1 === null
              ? 'Sin varianza no hay porcentajes: se muestra «—».'
              : <>Si te quedas solo con PC1 (de 2 dimensiones a 1) pierdes <b data-perdida>{pct(r2)}</b> de la varianza. Barra más larga = más varianza.</>}
          </p>
        </div>
      </div>

      <div class="ei-viz__controles">
        <label class="ei-viz__slider">
          <span>Ángulo de la nube: <b>{num(grados, 0)}°</b></span>
          <input type="range" min="0" max="180" step="5" value={grados} aria-label="Ángulo de la nube" aria-valuetext={`${num(grados, 0)} grados`} onInput={(e) => setGrados(+(e.target as HTMLInputElement).value)} />
        </label>
        <label class="ei-viz__slider">
          <span>Alargamiento: <b>{num(alarg, 1)}</b></span>
          <input type="range" min="1" max="5" step="0.1" value={alarg} aria-label="Alargamiento" aria-valuetext={num(alarg, 1)} onInput={(e) => setAlarg(+(e.target as HTMLInputElement).value)} />
        </label>
        <label class="ei-viz__check">
          <input type="checkbox" checked={proy} onChange={(e) => setProy((e.target as HTMLInputElement).checked)} />
          <span>Mostrar proyección sobre PC1</span>
        </label>
      </div>
      <p class="ei-viz__pie">
        Gira la nube y la PC1 la sigue, porque PCA no mira los ejes originales sino la dirección de máxima varianza. Con alargamiento 1 la nube es redonda y ninguna dirección destaca: PC1 y PC2 se reparten la varianza casi a partes iguales. Cuanto más alargada, más información conserva una sola componente.
      </p>
    </figure>
  );
}

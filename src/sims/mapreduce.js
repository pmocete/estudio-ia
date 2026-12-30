// Simuladores del tema 4 de SBD: el contador de palabras paso a paso (con o sin combinador) y disco frente a memoria.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const TEXTOS = {
  red: ['el dato viaja al nodo y el nodo calcula', 'el shuffle mueve el dato por la red', 'la red es lenta y el disco también'],
  envios: ['valencia madrid valencia valencia', 'alicante valencia madrid', 'madrid madrid valencia alicante alicante'],
};
export const REDUCTORES = 2;
/** Reductor al que va una clave: un hash (FNV-1a) de la palabra, módulo el número de reductores. */
export const reductor = (clave) => {
  let h = 2166136261;
  for (const c of clave) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 20) % REDUCTORES;
};

/** Pares que emite cada nodo en el Map, con o sin combinador (agregación parcial local). */
export function mapear(textos, combinar) {
  return textos.map((t) => {
    const pares = t.split(/\s+/).filter(Boolean).map((p) => [p, 1]);
    if (!combinar) return pares;
    const m = new Map();
    for (const [k, v] of pares) m.set(k, (m.get(k) ?? 0) + v);
    return [...m];
  });
}
/** Shuffle: para cada reductor, {clave: [valores]}. */
export function barajar(mapeado) {
  const r = Array.from({ length: REDUCTORES }, () => new Map());
  for (const pares of mapeado) for (const [k, v] of pares) {
    const g = r[reductor(k)];
    g.set(k, [...(g.get(k) ?? []), v]);
  }
  return r;
}

// ---------- 1. Contador de palabras ----------

registerTopic({
  id: 'mapreduce',
  simTab: 'Contador de palabras',
  simTitle: 'MapReduce paso a paso: contar palabras en tres nodos',
  initSim(el, SIM) {
    const S = { texto: 'red', paso: 0, comb: false };
    const ETAPAS = ['Entrada', 'Map', 'Shuffle', 'Reduce'];
    const row = SIM.row(el);
    SIM.select(row, 'Texto', [['red', 'Frases sobre la red'], ['envios', 'Ciudades de destino de los envíos']], (v) => { S.texto = v; S.paso = 0; pintar(); });
    const cb = document.createElement('label'); cb.className = 'ctrl ei-sim__check';
    cb.innerHTML = '<input type="checkbox"><span>Combinador (agregación parcial en cada nodo)</span>';
    cb.querySelector('input').addEventListener('change', (e) => { S.comb = e.target.checked; pintar(); });
    row.appendChild(cb);
    const row2 = SIM.row(el);
    SIM.button(row2, '◀ Anterior', () => { S.paso = Math.max(0, S.paso - 1); pintar(); });
    SIM.button(row2, 'Siguiente etapa ▶', () => { S.paso = Math.min(3, S.paso + 1); pintar(); }, 'sig');
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    const expl = SIM.note(el, '');
    SIM.note(el, 'En el <b>Map</b> cada nodo trabaja con su texto sin moverlo. En el <b>Shuffle</b> cada par viaja al reductor que se encarga de su clave (lo decide un hash de la palabra): son datos que cruzan la red de un nodo a otro, y por eso esta etapa suele ser la más cara. Con el <b>combinador</b>, cada nodo suma primero sus propias apariciones y manda menos pares; el resultado final es el mismo.');
    function pintar() {
      const textos = TEXTOS[S.texto], map = mapear(textos, S.comb), bar = barajar(map);
      const red = map.reduce((s, p) => s + p.length, 0);
      ro.innerHTML = `<span>Etapa <b data-etapa>${ETAPAS[S.paso]}</b></span><span>Pares que cruzan la red en el Shuffle <b data-red>${red}</b></span>`;
      const td = (x) => `<td class="ei-largo">${x}</td>`;
      let html;
      if (S.paso === 0) html = `<table class="ei-tabla"><thead><tr><th>Nodo</th><th>Su trozo de texto</th></tr></thead><tbody>${textos.map((t, i) => `<tr><td>Nodo ${i + 1}</td>${td(esc(t))}</tr>`).join('')}</tbody></table>`;
      else if (S.paso === 1) html = `<table class="ei-tabla"><thead><tr><th>Nodo</th><th>Pares (clave, valor) que emite</th></tr></thead><tbody>${map.map((p, i) => `<tr><td>Nodo ${i + 1}</td>${td(p.map(([k, v]) => `<code>(${esc(k)}, ${v})</code>`).join(' '))}</tr>`).join('')}</tbody></table>`;
      else if (S.paso === 2) html = `<table class="ei-tabla"><thead><tr><th>Reductor</th><th>Claves que le llegan, con sus valores</th></tr></thead><tbody>${bar.map((g, i) => `<tr><td>Reductor ${String.fromCharCode(65 + i)}</td>${td([...g].sort().map(([k, vs]) => `<code>${esc(k)}: [${vs.join(', ')}]</code>`).join(' '))}</tr>`).join('')}</tbody></table>`;
      else html = `<table class="ei-tabla"><thead><tr><th>Reductor</th><th>Resultado: suma de los valores de cada clave</th></tr></thead><tbody>${bar.map((g, i) => `<tr><td>Reductor ${String.fromCharCode(65 + i)}</td>${td([...g].sort((a, b) => b[1].reduce((s, x) => s + x, 0) - a[1].reduce((s, x) => s + x, 0)).map(([k, vs]) => `<code>${esc(k)} = ${vs.reduce((s, x) => s + x, 0)}</code>`).join(' '))}</tr>`).join('')}</tbody></table>`;
      caja.innerHTML = html;
      expl.innerHTML = ['Cada nodo tiene <b>su</b> trozo de los datos, en su disco. Nadie los ha movido.', 'Map: cada nodo convierte su texto en pares <code>(palabra, 1)</code>' + (S.comb ? ', y el combinador ya suma las repetidas dentro del nodo.' : '. Si una palabra se repite, emite un par por cada aparición.'), 'Shuffle: todos los pares con la misma clave van al mismo reductor, vengan del nodo que vengan.', 'Reduce: cada reductor suma los valores de sus claves. Juntos, los dos reductores tienen la cuenta de todas las palabras.'][S.paso];
    }
    pintar();
  },
});

// ---------- 2. Disco frente a memoria ----------

/** Segundos de un trabajo iterativo: Hadoop lee de disco en cada pasada; Spark lee de disco una vez y luego de memoria. */
export function tiempos({ tb, nodos, pasadas, disco = 200, ram = 10000 }) {
  const porNodo = (tb * 1e6) / nodos; // MB
  return { hadoop: (pasadas * porNodo) / disco, spark: porNodo / disco + ((pasadas - 1) * porNodo) / ram };
}

addSims('mapreduce', [{
  tab: 'Disco o memoria',
  title: 'Hadoop MapReduce (disco) frente a Spark (memoria) en un cálculo que repite pasadas',
  init(el, SIM) {
    const C = SIM.col();
    const S = { tb: 1, nodos: 20, pasadas: 10 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Datos', min: 0.1, max: 10, step: 0.1, value: S.tb, fmt: (v) => `${String(v).replace('.', ',')} TB` }, (v) => { S.tb = v; pintar(); });
    SIM.slider(row, { label: 'Nodos', min: 1, max: 100, step: 1, value: S.nodos }, (v) => { S.nodos = v; pintar(); });
    SIM.slider(row, { label: 'Pasadas sobre los datos', min: 1, max: 50, step: 1, value: S.pasadas }, (v) => { S.pasadas = v; pintar(); });
    const cv = SIM.canvas(el, 0.3, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Tiempo de Hadoop y de Spark según las pasadas');
    const ro = SIM.readout(el);
    SIM.note(el, 'Se supone que el disco lee a 200 MB/s y la memoria a 10 000 MB/s, que cada nodo lee su parte a la vez que los demás y que los datos caben en la memoria del clúster y se cachean tras la primera lectura. Con <b>una</b> pasada, los dos leen de disco y tardan lo mismo: la ventaja de Spark aparece al <b>repetir</b> pasadas, como en el machine learning. Solo se cuenta la lectura, no el cálculo ni la red.');
    const fmt = (s) => (s < 10 ? `${s.toFixed(1).replace('.', ',')} s` : s < 120 ? `${s.toFixed(0)} s` : s < 7200 ? `${(s / 60).toFixed(1).replace('.', ',')} min` : `${(s / 3600).toFixed(1).replace('.', ',')} h`);
    function pintar() {
      const t = tiempos({ tb: S.tb, nodos: S.nodos, pasadas: S.pasadas });
      ro.innerHTML = `<span>Hadoop <b data-hadoop>${fmt(t.hadoop)}</b></span><span>Spark <b data-spark>${fmt(t.spark)}</b></span>${t.hadoop / t.spark < 1.05 ? '<span>Tardan <b>lo mismo</b></span>' : `<span>Spark es <b>×${(t.hadoop / t.spark).toFixed(1).replace('.', ',')}</b> más rápido</span>`}`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const t = tiempos({ tb: S.tb, nodos: S.nodos, pasadas: S.pasadas }), max = Math.max(t.hadoop, t.spark), x0 = 140, bh = (h - 20) / 2;
      ctx.font = '13px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      [['Hadoop (disco)', t.hadoop, C.c2], ['Spark (memoria)', t.spark, C.c1]].forEach(([n, v, c], i) => {
        const y = 10 + i * bh;
        ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.fillText(n, 8, y + bh / 2);
        ctx.fillStyle = c; ctx.fillRect(x0, y + 8, Math.max(2, (v / max) * (w - x0 - 90)), bh - 16);
        ctx.fillStyle = C.ink; ctx.fillText(fmt(v), x0 + (v / max) * (w - x0 - 90) + 6, y + bh / 2);
      });
    }
    pintar();
  },
}]);

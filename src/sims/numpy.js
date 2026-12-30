// Simuladores del tema 9 de PIA·A (NumPy): reshape, vistas y copias, axis en 3D, concatenate/stack y números aleatorios.
// La indexación 2D y el broadcasting se reutilizan del tema 1 de SAA (introml).
import { registerTopic, addSims } from './registro.js';
import { reshape, reducir, concatenar, apilar, textoForma } from '../lib/viz/ndarray.ts';

const color = (g, alfa = 0.38) => `background: hsl(${(g * 137.5 + 210) % 360} 70% 55% / ${alfa})`;
/** Número como lo escribiría NumPy de forma compacta: 7.75, 12.5, 16.0 → 16. */
const num = (x) => (Number.isInteger(x) ? String(x) : String(+x.toFixed(2)));
const listaPy = (vs) => `[${vs.map(num).join(', ')}]`;

/**
 * Dibuja un array de 0 a 3 dimensiones como tablas HTML.
 * celda(i) → { cls, style } para el elemento de índice plano i.
 */
function tablas(forma, valores, celda = () => ({}), titulo = '', nombres = null) {
  const td = (i) => {
    const c = celda(i) || {};
    return `<td${c.cls ? ` class="${c.cls}"` : ''}${c.style ? ` style="${c.style}"` : ''}>${num(valores[i])}</td>`;
  };
  const tabla = (filas, cols, base, etiquetaFila) => {
    let html = '<table><tbody>';
    if (nombres) html += `<tr><th></th>${Array.from({ length: cols }, (_, j) => `<th>${nombres.col}${j}</th>`).join('')}</tr>`;
    for (let i = 0; i < filas; i++) {
      html += `<tr>${nombres ? `<th>${etiquetaFila}${i}</th>` : ''}${Array.from({ length: cols }, (_, j) => td(base + i * cols + j)).join('')}</tr>`;
    }
    return html + '</tbody></table>';
  };
  const t = titulo ? `<div class="ei-np__t">${titulo}</div>` : '';
  if (forma.length === 0) return `<div class="ei-np">${t}<table><tbody><tr>${td(0)}</tr></tbody></table></div>`;
  if (forma.length === 1) return `<div class="ei-np">${t}${tabla(1, forma[0], 0, '')}</div>`;
  if (forma.length === 2) return `<div class="ei-np">${t}${tabla(forma[0], forma[1], 0, nombres?.fila ?? '')}</div>`;
  const [p, f, c] = forma;
  const bloques = Array.from({ length: p }, (_, k) =>
    `<div><div class="ei-np__t">${nombres?.bloque ? `${nombres.bloque} ${k}` : `[${k}]`}</div>${tabla(f, c, k * f * c, nombres?.fila ?? '')}</div>`).join('');
  return `<div class="ei-np">${t}<div class="ei-sim__dos" style="gap:14px">${bloques}</div></div>`;
}

// ---------- 1. reshape ----------

const FORMAS_RESHAPE = [
  [12], [3, 4], [4, 3], [2, 6], [6, 2], [12, 1], [1, 12], [2, 2, 3], [3, 2, 2],
  [2, -1], [-1, 3], [2, -1, 3], [5, 2], [5, -1], [-1, -1],
];

registerTopic({
  id: 'numpy',
  simTab: 'reshape',
  simTitle: 'Los mismos 12 números, con otra forma',
  initSim(el, SIM) {
    const datos = Array.from({ length: 12 }, (_, i) => i);
    const S = { k: 1 };
    const row = SIM.row(el);
    const sel = SIM.select(row, 'Nueva forma', FORMAS_RESHAPE.map((f, i) => [String(i), `reshape(${f.join(', ')})`]), (v) => { S.k = +v; pintar(); });
    sel.value = String(S.k);
    const caja = document.createElement('div');
    el.appendChild(caja);
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    SIM.note(el, 'Cada número conserva su color, así se ve por dónde va. <code>reshape</code> no cambia los datos ni su orden: los va colocando <b>en orden de lectura</b>, llenando primero la última dimensión (las columnas), luego la anterior, y así. El total tiene que coincidir: 12 = 3 × 4 = 2 × 2 × 3, pero 5 × 2 = 10 no vale. Con <code>-1</code> NumPy calcula esa dimensión, si la división es exacta. Solo puede haber un <code>-1</code>.');
    function pintar() {
      const pedida = FORMAS_RESHAPE[S.k];
      const r = reshape(datos.length, pedida);
      const estilo = (i) => ({ style: color(i, 0.42) });
      let html = tablas([12], datos, estilo, 'datos = np.arange(12), forma (12,)');
      if (r.forma) html += tablas(r.forma, datos, estilo, `datos.reshape(${pedida.join(', ')}) →`);
      caja.innerHTML = html;
      ro.innerHTML = r.forma
        ? `<span>shape <b data-forma>${textoForma(r.forma)}</b></span><span>ndim <b>${r.forma.length}</b></span><span>size <b>${datos.length}</b></span>`
        : `<span><b data-forma style="color:var(--bad)">${r.error}</b></span>`;
    }
    pintar();
  },
});

// ---------- 2. Vistas y copias ----------

const A0 = [10, 20, 30, 40, 50, 60];
const EXPRS = [
  { expr: 'a[1:4]', vista: true, pos: [1, 2, 3], por: 'un troceado' },
  { expr: 'a[::2]', vista: true, pos: [0, 2, 4], por: 'un troceado' },
  { expr: 'a[-2:]', vista: true, pos: [4, 5], por: 'un troceado' },
  { expr: 'a[1:4].copy()', vista: false, pos: [1, 2, 3], por: '.copy()' },
  { expr: 'a[[1, 2, 3]]', vista: false, pos: [1, 2, 3], por: 'indexar con una lista' },
  { expr: 'a[a > 25]', vista: false, pos: [2, 3, 4, 5], por: 'indexar con una máscara' },
];
const npPrint = (vs) => `[${vs.join(' ')}]`;

addSims('numpy', [{
  tab: 'Vistas y copias',
  title: '¿Cambia a si cambio b?',
  init(el, SIM) {
    const S = { k: 0, a: [...A0], b: [], ligada: true, log: [] };
    const row = SIM.row(el);
    const sel = SIM.select(row, 'b =', EXPRS.map((e, i) => [String(i), e.expr]), (v) => { S.k = +v; reiniciar(); });
    sel.value = '0';
    const row2 = SIM.row(el);
    SIM.button(row2, 'b[0] = 99', () => { S.b[0] = 99; if (vista()) S.a[EXPRS[S.k].pos[0]] = 99; S.log.push('b[0] = 99'); pintar(); });
    SIM.button(row2, 'b += 1', () => { S.b = S.b.map((x) => x + 1); if (vista()) EXPRS[S.k].pos.forEach((p, j) => { S.a[p] = S.b[j]; }); S.log.push('b += 1'); pintar(); });
    SIM.button(row2, 'b = b + 1', () => { S.b = S.b.map((x) => x + 1); S.ligada = false; S.log.push('b = b + 1'); pintar(); });
    SIM.button(row2, 'Empezar de nuevo', () => reiniciar());
    const log = document.createElement('pre'); log.className = 'ei-codigo'; el.appendChild(log);
    const caja = document.createElement('div'); caja.className = 'ei-sim__dos'; el.appendChild(caja);
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    SIM.note(el, 'Un <b>troceado</b> devuelve una <b>vista</b>: otra forma de mirar la misma memoria. Lo que cambies en <code>b</code> cambia en <code>a</code> (las casillas con borde son las que comparten). <code>.copy()</code>, indexar con una lista o con una máscara crean una <b>copia</b>, independiente. Ojo también a la diferencia entre <code>b += 1</code>, que modifica <code>b</code> en su sitio (y por tanto <code>a</code>, si es una vista), y <code>b = b + 1</code>, que crea un array nuevo y lo llama <code>b</code>: a partir de ahí, <code>b</code> ya no tiene nada que ver con <code>a</code>.');
    function vista() { return EXPRS[S.k].vista && S.ligada; }
    function reiniciar() { S.a = [...A0]; S.b = EXPRS[S.k].pos.map((p) => A0[p]); S.ligada = true; S.log = []; pintar(); }
    function pintar() {
      const e = EXPRS[S.k];
      log.innerHTML = `<span class="ei-codigo__hecha">a = np.array(${listaPy(A0)})</span>\n<span class="ei-codigo__hecha">b = ${e.expr}</span>${S.log.map((l) => `\n<span class="ei-codigo__hecha">${l}</span>`).join('')}`;
      const compartidas = vista() ? new Set(e.pos) : new Set();
      const cambiada = (i) => S.a[i] !== A0[i];
      caja.innerHTML = tablas([6], S.a, (i) => ({ cls: cambiada(i) ? 'sel' : '', style: compartidas.has(i) ? 'outline: 3px solid var(--c1); outline-offset: -3px' : '' }), 'a')
        + tablas([S.b.length], S.b, () => ({ style: vista() ? 'outline: 3px solid var(--c1); outline-offset: -3px' : '' }), 'b');
      const motivo = !e.vista ? `copia (${e.por})` : S.ligada ? `vista (${e.por})` : 'array nuevo (b = b + 1 creó otro)';
      ro.innerHTML = `<span>b es una <b data-tipo>${motivo}</b></span><span><code>np.shares_memory(a, b)</code> → <b data-comparte>${vista() ? 'True' : 'False'}</b></span><span>print(a) → <b data-a>${npPrint(S.a)}</b></span>`;
    }
    reiniciar();
  },
}]);

// ---------- 3. axis en 3D ----------

export const VENTAS = {
  forma: [2, 4, 3],
  datos: [12, 5, 8, 15, 7, 6, 9, 4, 10, 14, 8, 7, 20, 3, 5, 18, 6, 4, 22, 2, 6, 25, 5, 3],
};
const EJES = ['tiendas', 'semanas', 'productos'];
const OPCIONES_AXIS = [['none', 'sin axis'], ['0', 'axis=0'], ['1', 'axis=1'], ['2', 'axis=2'], ['0,1', 'axis=(0, 1)'], ['1,2', 'axis=(1, 2)'], ['0,2', 'axis=(0, 2)']];

addSims('numpy', [{
  tab: 'axis en 3D',
  title: 'El eje que indicas desaparece',
  init(el, SIM) {
    const S = { f: 'sum', axis: '1' };
    const row = SIM.row(el);
    SIM.select(row, 'Función', ['sum', 'mean', 'max', 'argmax'].map((k) => [k, k]), (v) => { S.f = v; pintar(); });
    const sa = SIM.select(row, 'axis', OPCIONES_AXIS, (v) => { S.axis = v; pintar(); });
    sa.value = S.axis;
    const caja = document.createElement('div'); el.appendChild(caja);
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    SIM.note(el, '<code>ventas</code> tiene forma (2, 4, 3): <b>tiendas</b> × <b>semanas</b> × <b>productos</b>. Las casillas del mismo color se resumen juntas en una casilla del resultado, del mismo color. Los ejes que pones en <code>axis</code> desaparecen de la forma; los demás se quedan en el mismo orden. <code>argmax</code> solo admite un eje (o ninguno): con una tupla, NumPy da <code>TypeError</code>.');
    function pintar() {
      const ejes = S.axis === 'none' ? null : S.axis.split(',').map(Number);
      const r = reducir(VENTAS, S.f, ejes);
      const expr = `ventas.${S.f}(${ejes === null ? '' : `axis=${ejes.length === 1 ? ejes[0] : `(${ejes.join(', ')})`}`})`;
      if (r.error) {
        caja.innerHTML = tablas(VENTAS.forma, VENTAS.datos, () => ({}), 'ventas, forma (2, 4, 3)', { bloque: 'tienda', fila: 's', col: 'p' });
        ro.innerHTML = `<span><code>${expr}</code></span><span><b data-resultado style="color:var(--bad)">${r.error}</b></span>`;
        return;
      }
      const quedan = [0, 1, 2].filter((k) => !(ejes === null || ejes.includes(k)));
      const nombres = quedan.length === 2 ? { fila: EJES[quedan[0]][0], col: EJES[quedan[1]][0] } : null;
      caja.innerHTML = tablas(VENTAS.forma, VENTAS.datos, (i) => ({ style: color(r.grupo[i]) }), 'ventas, forma (2, 4, 3)', { bloque: 'tienda', fila: 's', col: 'p' })
        + tablas(r.forma, r.valores, (g) => ({ style: color(g, 0.6) }), `${expr} →`, nombres);
      const queda = quedan.length ? `(${quedan.map((k) => EJES[k]).join(', ')})` : 'un solo número';
      ro.innerHTML = `<span>Desaparece: <b>${ejes === null ? 'todo' : ejes.map((k) => EJES[k]).join(' y ')}</b></span><span>Queda: <b>${queda}</b></span><span>Forma <b data-forma>${textoForma(r.forma)}</b></span><span>Resultado <b data-resultado>${r.forma.length ? listaPy(r.valores) : num(r.valores[0])}</b></span>`;
    }
    pintar();
  },
}]);

// ---------- 4. concatenate y stack ----------

const A_UNION = { forma: [2, 3], datos: [1, 2, 3, 4, 5, 6] };
const B_FORMAS = { '2,3': [2, 3], '1,3': [1, 3], '2,2': [2, 2] };
const OPS_UNION = [['c0', 'np.concatenate([a, b], axis=0)'], ['c1', 'np.concatenate([a, b], axis=1)'], ['s0', 'np.stack([a, b], axis=0)'], ['s1', 'np.stack([a, b], axis=1)'], ['s2', 'np.stack([a, b], axis=2)']];

addSims('numpy', [{
  tab: 'Unir arrays',
  title: 'concatenate alarga un eje; stack crea uno nuevo',
  init(el, SIM) {
    const S = { op: 'c0', b: '2,3' };
    const row = SIM.row(el);
    SIM.select(row, 'Operación', OPS_UNION, (v) => { S.op = v; pintar(); });
    SIM.select(row, 'Forma de b', Object.keys(B_FORMAS).map((k) => [k, textoForma(B_FORMAS[k])]), (v) => { S.b = v; pintar(); });
    const caja = document.createElement('div'); caja.className = 'ei-sim__dos'; el.appendChild(caja);
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    SIM.note(el, 'Azul, lo que viene de <code>a</code>; naranja, lo que viene de <code>b</code>. <code>concatenate</code> pega por un eje que ya existe, que se alarga (2 + 2 filas = 4 filas); las demás dimensiones tienen que coincidir. <code>stack</code> pone los arrays uno «encima» de otro en un eje <b>nuevo</b> de tamaño 2, en la posición que dice <code>axis</code>, así que los dos tienen que tener exactamente la misma forma. Cambia la forma de <code>b</code> para ver cuándo falla cada una.');
    function pintar() {
      const fb = B_FORMAS[S.b];
      const b = { forma: fb, datos: Array.from({ length: fb[0] * fb[1] }, (_, i) => 7 + i) };
      const eje = +S.op[1];
      const r = S.op[0] === 'c' ? concatenar(A_UNION, b, eje) : apilar(A_UNION, b, eje);
      let html = tablas(A_UNION.forma, A_UNION.datos, () => ({ cls: 'g0' }), 'a, forma (2, 3)') + tablas(b.forma, b.datos, () => ({ cls: 'g1' }), `b, forma ${textoForma(b.forma)}`);
      if (r.forma) html += tablas(r.forma, r.valores, (i) => ({ cls: `g${r.origen[i][0]}` }), 'resultado →');
      caja.innerHTML = html;
      ro.innerHTML = r.forma
        ? `<span>Forma del resultado <b data-forma>${textoForma(r.forma)}</b></span><span>${S.op[0] === 'c' ? `el eje ${eje} se alarga` : `eje nuevo en la posición ${eje}`}</span>`
        : `<span><b data-forma style="color:var(--bad)">${r.error}</b></span>`;
    }
    pintar();
  },
}]);

// ---------- 5. Números aleatorios ----------

/** Función de distribución de la normal estándar (aproximación de Abramowitz y Stegun, error < 1e-7). */
function phi(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989422804014327 * Math.exp(-x * x / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x > 0 ? 1 - p : p;
}

const DISTRIB = {
  rand: {
    codigo: 'np.random.rand(n)', etiquetas: Array.from({ length: 10 }, (_, k) => `${(k / 10).toFixed(1)}–${((k + 1) / 10).toFixed(1)}`.replace(/\./g, ',')),
    muestra: (r) => r(), caja: (x) => Math.min(9, Math.floor(x * 10)), teorica: () => Array(10).fill(0.1), media: 0.5, desv: Math.sqrt(1 / 12),
  },
  normal: {
    codigo: 'np.random.normal(0, 1, size=n)', etiquetas: Array.from({ length: 16 }, (_, k) => String(-4 + k * 0.5).replace('.', ',')),
    muestra: (r, SIM) => SIM.gauss(r), caja: (x) => Math.max(0, Math.min(15, Math.floor((x + 4) * 2))),
    teorica: () => Array.from({ length: 16 }, (_, k) => {
      const a = k === 0 ? -Infinity : -4 + k * 0.5, b = k === 15 ? Infinity : -4 + (k + 1) * 0.5;
      return (b === Infinity ? 1 : phi(b)) - (a === -Infinity ? 0 : phi(a));
    }), media: 0, desv: 1,
  },
  dado: {
    codigo: 'np.random.randint(1, 7, size=n)', etiquetas: ['1', '2', '3', '4', '5', '6'],
    muestra: (r) => 1 + Math.floor(r() * 6), caja: (x) => x - 1, teorica: () => Array(6).fill(1 / 6), media: 3.5, desv: Math.sqrt(35 / 12),
  },
  choice: {
    codigo: 'np.random.choice(["sol", "nubes", "lluvia"], size=n, p=[0.5, 0.3, 0.2])', etiquetas: ['sol', 'nubes', 'lluvia'],
    muestra: (r) => { const u = r(); return u < 0.5 ? 0 : u < 0.8 ? 1 : 2; }, caja: (x) => x, teorica: () => [0.5, 0.3, 0.2], media: null, desv: null,
  },
};

addSims('numpy', [{
  tab: 'Aleatorios',
  title: 'Muestras al azar: con pocas, ruido; con muchas, la distribución',
  init(el, SIM) {
    const C = SIM.col();
    const S = { d: 'dado', n: 100, semilla: 42, cuentas: [], xs: [] };
    const row = SIM.row(el);
    SIM.select(row, 'Distribución', [['dado', 'randint(1, 7): un dado'], ['rand', 'rand: uniforme en [0, 1)'], ['normal', 'normal(0, 1)'], ['choice', 'choice con probabilidades']], (v) => { S.d = v; generar(); });
    const sn = SIM.select(row, 'n (cuántas)', [10, 100, 1000, 10000, 100000].map((v) => [String(v), v.toLocaleString('es-ES')]), (v) => { S.n = +v; generar(); });
    sn.value = String(S.n);
    const ss = SIM.slider(row, { label: 'semilla', min: 0, max: 99, value: S.semilla }, (v) => { S.semilla = v; generar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Otra semilla', () => { S.semilla = (S.semilla + 1) % 100; ss.set(S.semilla); generar(); });
    const cod = document.createElement('pre'); cod.className = 'ei-codigo'; el.appendChild(cod);
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Histograma de la muestra comparado con la distribución teórica');
    const ro = SIM.readout(el);
    SIM.note(el, 'Las barras son la proporción de la muestra que cae en cada valor o intervalo; los puntos naranjas, lo que dice la distribución teórica. Con la <b>misma semilla</b> sale siempre la misma muestra (mueve la semilla y vuelve a ponerla). Con <b>n</b> grande las barras se pegan a los puntos: es la ley de los grandes números, y es lo que aprovecha el método de Montecarlo. (Este simulador usa su propio generador, así que sus números no son los que daría NumPy con la misma semilla: la idea es la misma.)');
    function generar() {
      const D = DISTRIB[S.d], r = SIM.rng(S.semilla * 7919 + 17);
      S.cuentas = Array(D.etiquetas.length).fill(0); S.xs = [];
      let suma = 0, suma2 = 0;
      for (let i = 0; i < S.n; i++) {
        const x = D.muestra(r, SIM);
        S.cuentas[D.caja(x)]++;
        if (S.xs.length < 8) S.xs.push(x);
        suma += x; suma2 += x * x;
      }
      const media = suma / S.n, desv = Math.sqrt(Math.max(0, suma2 / S.n - media * media));
      const fmt = (x) => (typeof x === 'number' ? (Number.isInteger(x) ? String(x) : x.toFixed(3)) : D.etiquetas[x]);
      const primeros = S.d === 'choice' ? S.xs.map((x) => `'${D.etiquetas[x]}'`).join(' ') : S.xs.map(fmt).join(' ');
      cod.innerHTML = `<span class="ei-codigo__hecha">np.random.seed(${S.semilla})</span>\n<span class="ei-codigo__hecha">muestra = ${D.codigo.replace('n)', `${S.n})`).replace('size=n', `size=${S.n}`)}</span>\n<span>primeros (con el generador propio del simulador, no el de NumPy): [${primeros}${S.n > 8 ? ' …' : ''}]</span>`;
      ro.innerHTML = D.media === null
        ? D.etiquetas.map((e, k) => `<span>${e}: <b>${(S.cuentas[k] / S.n * 100).toFixed(1)} %</b> (teórico ${(D.teorica()[k] * 100).toFixed(0)} %)</span>`).join('')
        : `<span>media de la muestra <b data-media>${media.toFixed(3)}</b> (teórica ${D.media.toFixed(3)})</span><span>desviación típica <b>${desv.toFixed(3)}</b> (teórica ${D.desv.toFixed(3)})</span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const D = DISTRIB[S.d], k = D.etiquetas.length, teo = D.teorica();
      const props = S.cuentas.map((c) => c / S.n);
      const maxY = Math.max(...props, ...teo) * 1.15 || 1;
      const x0 = 44, y0 = 12, an = w - x0 - 12, al = h - y0 - 30, paso = an / k;
      ctx.font = '11px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = C.line; ctx.fillStyle = C.muted; ctx.textAlign = 'right';
      for (let t = 0; t <= 4; t++) {
        const v = maxY * t / 4, y = y0 + al - al * t / 4;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + an, y); ctx.stroke();
        ctx.fillText(`${(v * 100).toFixed(v < 0.1 ? 1 : 0).replace('.', ',')} %`, x0 - 4, y);
      }
      ctx.textAlign = 'center';
      for (let i = 0; i < k; i++) {
        const bh = al * props[i] / maxY, x = x0 + i * paso;
        ctx.fillStyle = C.c1; ctx.globalAlpha = 0.8; ctx.fillRect(x + paso * 0.12, y0 + al - bh, paso * 0.76, bh); ctx.globalAlpha = 1;
        const ty = y0 + al - al * teo[i] / maxY;
        ctx.fillStyle = C.c2; ctx.beginPath(); ctx.arc(x + paso / 2, ty, 4.5, 0, 2 * Math.PI); ctx.fill();
        if (k <= 10 || i % 2 === 0) { ctx.fillStyle = C.muted; ctx.fillText(D.etiquetas[i], S.d === 'normal' ? x : x + paso / 2, y0 + al + 14); }
      }
    }
    generar();
  },
}]);


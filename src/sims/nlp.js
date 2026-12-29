// Simuladores del tema 7 de MIA (procesamiento del lenguaje natural).
import { registerTopic, addSims } from './registro.js';

const fmt = (x, d = 2) => x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mezcla = (color, t) => `color-mix(in srgb, ${color} ${Math.round(Math.max(0, Math.min(1, t)) * 85)}%, transparent)`;

function campoTexto(parent, label, value, onInput, { ancho = '100%' } = {}) {
  const w = document.createElement('div');
  w.className = 'ctrl';
  const id = 't' + Math.random().toString(36).slice(2, 8);
  w.innerHTML = `<label for="${id}"><span>${label}</span></label><input type="text" id="${id}" autocomplete="off" spellcheck="false">`;
  parent.appendChild(w);
  const inp = w.querySelector('input');
  inp.value = value;
  inp.style.width = ancho;
  inp.addEventListener('input', () => onInput(inp.value));
  return inp;
}

// ---------- Lógica pura (exportada para poder probarla) ----------

/** Un paso de BPE: devuelve el par más frecuente (empates: el mayor en orden alfabético, como max() de Python). */
export function parMasFrecuente(seqs) {
  const cuenta = new Map();
  for (const s of seqs) for (let i = 0; i + 1 < s.length; i++) {
    const k = s[i] + '\u0000' + s[i + 1];
    cuenta.set(k, (cuenta.get(k) || 0) + 1);
  }
  let mejor = null, n = 0;
  for (const [k, c] of cuenta) {
    const [a, b] = k.split('\u0000');
    if (!mejor || c > n || (c === n && (a > mejor[0] || (a === mejor[0] && b > mejor[1])))) { mejor = [a, b]; n = c; }
  }
  return mejor ? { par: mejor, veces: n } : null;
}

export function fusionar(seqs, [a, b]) {
  return seqs.map((s) => {
    const r = [];
    for (let i = 0; i < s.length; i++) {
      if (i + 1 < s.length && s[i] === a && s[i + 1] === b) { r.push(a + b); i++; } else r.push(s[i]);
    }
    return r;
  });
}

export const tokenizar = (t) => t.toLowerCase().match(/[a-záéíóúüñç]+/g) || [];

/** Recuentos y TF-IDF con las opciones por defecto de scikit-learn (idf suavizado y norma L2). */
export function tfidf(docs) {
  const toks = docs.map(tokenizar);
  const vocab = [...new Set(toks.flat())].sort();
  const X = toks.map((t) => vocab.map((w) => t.filter((x) => x === w).length));
  const n = docs.length;
  const idf = vocab.map((_, j) => Math.log((1 + n) / (1 + X.filter((f) => f[j] > 0).length)) + 1);
  const T = X.map((f) => {
    const v = f.map((c, j) => c * idf[j]);
    const norma = Math.hypot(...v) || 1;
    return v.map((x) => x / norma);
  });
  return { vocab, X, idf, T };
}

/** Distancia de Levenshtein con la tabla completa y el camino de operaciones. */
export function levenshtein(a, b) {
  const D = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  const camino = [], ops = [];
  let i = a.length, j = b.length;
  camino.push([i, j]);
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
      ops.unshift(a[i - 1] === b[j - 1] ? { t: 'igual', txt: `${a[i - 1]} = ${b[j - 1]}` } : { t: 'cambio', txt: `${a[i - 1]} → ${b[j - 1]}` });
      i--; j--;
    } else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { ops.unshift({ t: 'borrar', txt: `− ${a[i - 1]}` }); i--; }
    else { ops.unshift({ t: 'insertar', txt: `+ ${b[j - 1]}` }); j--; }
    camino.push([i, j]);
  }
  return { D, d: D[a.length][b.length], camino, ops };
}

export const LEXICO = {
  bueno: 1, buena: 1, genial: 1, encanta: 1, divertida: 1, ilusión: 1, gusta: 1, preciosa: 1, excelente: 1, excelentes: 1, geniales: 1, gana: 1,
  malo: -1, mala: -1, aburrida: -1, horrible: -1, crisis: -1, odio: -1, lenta: -1, triste: -1, pierde: -1, peor: -1,
};
export const NEGACIONES = new Set(['no', 'nunca', 'nada', 'ni', 'tampoco']);

/** Polaridad por léxico: cada negación invierte las `alcance` palabras siguientes. */
export function polaridad(frase, { negacion = true, alcance = 3 } = {}) {
  let invertir = 0, total = 0;
  const filas = [];
  for (const w of frase.toLowerCase().split(/\s+/).filter(Boolean)) {
    const limpia = w.replace(/[^a-záéíóúüñç]/g, '');
    if (NEGACIONES.has(limpia)) { invertir = alcance; filas.push({ w, neg: true, base: 0, v: 0 }); continue; }
    const base = LEXICO[limpia] || 0;
    const inv = negacion && invertir > 0;
    const v = inv ? -base : base;
    invertir--;
    total += v;
    filas.push({ w, base, v, inv });
  }
  return { total, filas };
}

/** Modelo de bigramas: recuentos a partir de frases (una por línea). */
export function bigramas(texto) {
  const uni = new Map(), bi = new Map(), vocab = new Set();
  for (const linea of texto.split('\n')) {
    const t = linea.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!t.length) continue;
    const f = ['<s>', ...t, '</s>'];
    f.forEach((w) => vocab.add(w));
    for (let i = 0; i + 1 < f.length; i++) {
      uni.set(f[i], (uni.get(f[i]) || 0) + 1);
      const k = f[i] + ' ' + f[i + 1];
      bi.set(k, (bi.get(k) || 0) + 1);
    }
  }
  const V = [...vocab].sort();
  const siguientes = (a) => V.filter((b) => bi.has(a + ' ' + b)).map((b) => [b, bi.get(a + ' ' + b) / uni.get(a)]);
  return { V, siguientes };
}

// ---------- 0. Tokenización con BPE ----------

const CORPUS_BPE = 'juega juegan jugar jugamos jugador jugadores bajar bajamos trabajar trabajador';

registerTopic({
  id: 'nlp',
  simTab: 'Tokenizador BPE',
  simTitle: 'BPE: aprender subpalabras fusionando los pares más frecuentes',
  initSim(el, SIM) {
    const S = { texto: CORPUS_BPE, seqs: [], fusiones: [] };
    const row = SIM.row(el);
    campoTexto(row, 'Corpus (palabras separadas por espacios)', S.texto, (v) => { S.texto = v; reiniciar(); });
    const row2 = SIM.row(el);
    const bSig = SIM.button(row2, 'Siguiente fusión', () => paso(), 'pri');
    SIM.button(row2, '5 fusiones', () => { for (let k = 0; k < 5; k++) paso(false); pintar(); });
    SIM.button(row2, 'Reiniciar', () => reiniciar());
    const ro = SIM.readout(el);
    const caja = document.createElement('div');
    caja.className = 'ei-sim__dos';
    el.appendChild(caja);
    const palabras = document.createElement('div');
    palabras.style.flex = '1 1 300px';
    const tabla = document.createElement('div');
    tabla.className = 'tblw';
    tabla.style.flex = '1 1 220px';
    caja.append(palabras, tabla);
    SIM.note(el, 'Se empieza con cada palabra partida en <b>letras</b> (más <code>_</code>, que marca el final). En cada paso se cuentan todos los pares de símbolos vecinos y se <b>fusiona el más frecuente</b> en un símbolo nuevo. Tras unas pocas fusiones aparecen trozos con sentido, como <code>juga</code> o <code>baja</code>, que sirven para palabras que el tokenizador nunca vio. Los modelos reales repiten esto decenas de miles de veces sobre corpus enormes.');

    function reiniciar() {
      S.seqs = tokenizar(S.texto).map((w) => [...w, '_']);
      S.fusiones = [];
      pintar();
    }
    function paso(redibujar = true) {
      const m = parMasFrecuente(S.seqs);
      if (!m) return;
      S.seqs = fusionar(S.seqs, m.par);
      S.fusiones.push(m);
      if (redibujar) pintar();
    }
    function pintar() {
      const simbolos = new Set(S.seqs.flat());
      const total = S.seqs.reduce((s, x) => s + x.length, 0);
      const ult = S.fusiones.at(-1);
      ro.innerHTML = `<span>Fusiones <b data-fusiones>${S.fusiones.length}</b></span><span>Símbolos distintos en uso <b data-vocab>${simbolos.size}</b></span><span>Tokens en total <b data-tokens>${total}</b></span><span>Última <b data-ultima>${ult ? `${esc(ult.par[0])} + ${esc(ult.par[1])} (${ult.veces})` : '—'}</b></span>`;
      const nuevo = ult ? ult.par.join('') : null;
      palabras.innerHTML = S.seqs.map((s) => `<div class="ei-hechos" style="margin:4px 0">${s.map((t) => `<span${t === nuevo ? ' data-nuevo' : ''} style="font-family:ui-monospace,monospace;${t === nuevo ? '' : 'background:var(--card);border:1px solid var(--line)'}">${esc(t)}</span>`).join('')}</div>`).join('');
      tabla.innerHTML = `<table data-fusiones-tabla><thead><tr><th>#</th><th>Fusión</th><th>Veces</th></tr></thead><tbody>${S.fusiones.map((f, k) => `<tr><td>${k + 1}</td><td><code>${esc(f.par[0])}</code> + <code>${esc(f.par[1])}</code> → <code>${esc(f.par.join(''))}</code></td><td>${f.veces}</td></tr>`).join('') || '<tr><td colspan="3">Aún no hay fusiones</td></tr>'}</tbody></table>`;
      bSig.disabled = !parMasFrecuente(S.seqs);
    }
    reiniciar();
  },
});

addSims('nlp', [
  // ---------- 1. Bolsa de palabras y TF-IDF ----------
  {
    tab: 'BoW y TF-IDF',
    title: 'De frases a números: recuentos y TF-IDF',
    init(el, SIM) {
      const C = SIM.col();
      const S = { docs: ['el gato come pescado', 'el perro come carne', 'el gato y el perro juegan'], modo: 'tfidf' };
      const row = SIM.row(el);
      S.docs.forEach((d, k) => campoTexto(row, `Documento ${k + 1}`, d, (v) => { S.docs[k] = v; pintar(); }));
      const row2 = SIM.row(el);
      const sel = SIM.select(row2, 'Qué mostrar', [['tfidf', 'TF-IDF (como TfidfVectorizer)'], ['bow', 'Recuento (bolsa de palabras)'], ['onehot', 'One-hot (aparece o no)']], (v) => { S.modo = v; pintar(); });
      sel.value = S.modo;
      const ro = SIM.readout(el);
      const tw = document.createElement('div');
      tw.className = 'tblw';
      el.appendChild(tw);
      SIM.note(el, 'Cada documento es una <b>fila</b> y cada palabra del vocabulario, una <b>columna</b>. Con TF-IDF, una palabra que sale en todos los documentos (como <code>el</code>) tiene el idf mínimo, 1, y pesa menos; las que solo salen en uno (<code>pescado</code>, <code>juegan</code>) pesan más. Cambia las frases: si una palabra pasa a salir en todos los documentos, baja su peso en todas las filas. Fíjate también en que el orden de las palabras desaparece.');
      function pintar() {
        const { vocab, X, idf, T } = tfidf(S.docs);
        const M = S.modo === 'tfidf' ? T : S.modo === 'bow' ? X : X.map((f) => f.map((c) => (c > 0 ? 1 : 0)));
        const max = Math.max(1e-9, ...M.flat());
        const dec = S.modo === 'tfidf' ? 2 : 0;
        const cab = `<tr><th></th>${vocab.map((w) => `<th>${esc(w)}</th>`).join('')}</tr>`;
        const filas = M.map((f, i) => `<tr><th>doc ${i + 1}</th>${f.map((v, j) => `<td data-celda="${i}-${esc(vocab[j])}" style="background:${mezcla(C.c1, v / max)}">${v ? fmt(v, dec) : '·'}</td>`).join('')}</tr>`).join('');
        const fidf = S.modo === 'tfidf' ? `<tr><th>idf</th>${idf.map((v, j) => `<td data-idf="${esc(vocab[j])}" class="est">${fmt(v, 3)}</td>`).join('')}</tr>` : '';
        tw.innerHTML = `<div class="ei-np"><table data-matriz-tfidf><thead>${cab}</thead><tbody>${filas}${fidf}</tbody></table></div>`;
        ro.innerHTML = `<span>Documentos <b>${S.docs.length}</b></span><span>Vocabulario <b data-vocab>${vocab.length}</b> palabras</span><span>Celdas a cero <b>${M.flat().filter((v) => !v).length} de ${M.flat().length}</b></span>`;
      }
      pintar();
    },
  },

  // ---------- 2. Mapa de embeddings ----------
  {
    tab: 'Embeddings',
    title: 'Palabras como vectores: coseno y analogías',
    init(el, SIM) {
      const C = SIM.col();
      // Vectores de juguete en 2D, colocados a mano para que se vean las ideas (los reales tienen cientos de dimensiones).
      const E = {
        hombre: [1.0, 2.0], mujer: [-1.0, 2.0], rey: [1.6, 3.4], reina: [-0.5, 3.3], niño: [0.8, 1.2], niña: [-1.1, 1.2],
        gato: [-2.2, -1.2], perro: [-2.0, -1.6], pez: [-1.5, -2.1],
        coche: [2.4, -0.9], moto: [2.2, -1.3], camión: [2.7, -0.5],
        leche: [0.2, -2.3], agua: [0.5, -2.5],
      };
      const P = Object.keys(E);
      const grupo = (w) => (['hombre', 'mujer', 'rey', 'reina', 'niño', 'niña'].includes(w) ? 0 : ['gato', 'perro', 'pez'].includes(w) ? 1 : ['coche', 'moto', 'camión'].includes(w) ? 2 : 3);
      const cos = (a, b) => (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b));
      const S = { modo: 'sim', a: 'gato', b: 'perro', c: 'mujer', turno: 0 };
      const row = SIM.row(el);
      SIM.select(row, 'Modo', [['sim', 'Similitud del coseno'], ['ana', 'Analogía: A − B + C']], (v) => {
        S.modo = v;
        S.turno = 0;
        if (v === 'ana') { S.a = 'rey'; S.b = 'hombre'; S.c = 'mujer'; } else { S.a = 'gato'; S.b = 'perro'; }
        sync(); pintar();
      });
      const sA = SIM.select(row, 'Palabra A', P.map((w) => [w, w]), (v) => { S.a = v; pintar(); });
      const sB = SIM.select(row, 'Palabra B', P.map((w) => [w, w]), (v) => { S.b = v; pintar(); });
      const sC = SIM.select(row, 'Palabra C', P.map((w) => [w, w]), (v) => { S.c = v; pintar(); });
      const sync = () => { sA.value = S.a; sB.value = S.b; sC.value = S.c; sC.parentElement.style.display = S.modo === 'ana' ? '' : 'none'; };
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.62, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Mapa de palabras en dos dimensiones; haz clic en una palabra para elegirla');
      cv.cv.style.cursor = 'pointer';
      const nota = SIM.note(el, '');
      const esc2 = (w, h) => { const s = Math.min(w, h) / 8.2; return [(x) => w / 2 + x * s, (y) => h / 2 - y * s, s]; };
      cv.cv.addEventListener('click', (e) => {
        const [x, y] = cv.pos(e);
        const [X, Y] = esc2(cv.w, cv.h);
        let mejor = null, d = 30;
        for (const p of P) { const dd = Math.hypot(X(E[p][0]) - x, Y(E[p][1]) - y); if (dd < d) { d = dd; mejor = p; } }
        if (!mejor) return;
        if (S.modo === 'sim') { if (S.turno === 0) S.a = mejor; else S.b = mejor; S.turno ^= 1; }
        else { const k = ['a', 'b', 'c'][S.turno % 3]; S[k] = mejor; S.turno++; }
        sync(); pintar();
      });
      function analogia() {
        const r = [E[S.a][0] - E[S.b][0] + E[S.c][0], E[S.a][1] - E[S.b][1] + E[S.c][1]];
        let mejor = null, m = -2;
        for (const p of P) if (![S.a, S.b, S.c].includes(p)) { const c = cos(r, E[p]); if (c > m) { m = c; mejor = p; } }
        return { r, mejor, m };
      }
      function pintar() {
        if (S.modo === 'sim') {
          const c = cos(E[S.a], E[S.b]);
          const ang = (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
          const vec = P.filter((p) => p !== S.a).map((p) => [p, cos(E[S.a], E[p])]).sort((x, y) => y[1] - x[1]);
          ro.innerHTML = `<span>coseno(${S.a}, ${S.b}) <b data-coseno>${fmt(c)}</b></span><span>Ángulo <b data-angulo>${fmt(ang, 0)}°</b></span><span>Más parecida a ${S.a} <b data-vecina>${vec[0][0]}</b> (${fmt(vec[0][1])})</span>`;
          nota.innerHTML = 'El coseno solo mira el <b>ángulo</b> entre las flechas, no su longitud: 1 si apuntan igual, 0 si son perpendiculares y −1 si son opuestas. Las palabras que se usan en contextos parecidos acaban apuntando hacia el mismo lado. Haz clic en dos palabras para compararlas. <b>Ojo:</b> estos vectores están colocados a mano en 2 dimensiones para que se vea la idea; los de verdad salen del entrenamiento y tienen cientos.';
        } else {
          const { mejor, m } = analogia();
          ro.innerHTML = `<span>${S.a} − ${S.b} + ${S.c} ≈ <b data-analogia>${mejor}</b></span><span>coseno con el resultado <b>${fmt(m)}</b></span>`;
          nota.innerHTML = 'La diferencia <b>A − B</b> es una flecha que captura una relación (de <i>hombre</i> a <i>rey</i>: «realeza»). Si se la sumas a <b>C</b>, aterrizas cerca de la palabra que guarda esa misma relación con C. Como en gensim, el resultado nunca puede ser A, B ni C. En embeddings reales funciona a veces, no siempre, y arrastra los sesgos del corpus.';
        }
        cv.redraw();
      }
      function flecha(ctx, x1, y1, x2, y2, color, ancho = 2.5, disc = false) {
        ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = ancho;
        ctx.setLineDash(disc ? [6, 5] : []);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.setLineDash([]);
        const a = Math.atan2(y2 - y1, x2 - x1);
        ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 11 * Math.cos(a - 0.4), y2 - 11 * Math.sin(a - 0.4)); ctx.lineTo(x2 - 11 * Math.cos(a + 0.4), y2 - 11 * Math.sin(a + 0.4)); ctx.closePath(); ctx.fill();
      }
      function dibujar(ctx, w, h) {
        const [X, Y] = esc2(w, h);
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(w, Y(0)); ctx.moveTo(X(0), 0); ctx.lineTo(X(0), h); ctx.stroke();
        if (S.modo === 'sim') {
          flecha(ctx, X(0), Y(0), X(E[S.a][0]), Y(E[S.a][1]), C.c2, 3);
          flecha(ctx, X(0), Y(0), X(E[S.b][0]), Y(E[S.b][1]), C.c1, 3);
          const a1 = Math.atan2(E[S.a][1], E[S.a][0]), a2 = Math.atan2(E[S.b][1], E[S.b][0]);
          let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
          ctx.strokeStyle = C.acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(0), Y(0), 34, -a1, -(a1 + d), d > 0); ctx.stroke();
        } else {
          const { r, mejor } = analogia();
          flecha(ctx, X(E[S.b][0]), Y(E[S.b][1]), X(E[S.a][0]), Y(E[S.a][1]), C.c2, 3);
          flecha(ctx, X(E[S.c][0]), Y(E[S.c][1]), X(r[0]), Y(r[1]), C.c2, 3, true);
          ctx.strokeStyle = C.good; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(E[mejor][0]), Y(E[mejor][1]), 14, 0, 2 * Math.PI); ctx.stroke();
          ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(X(r[0]) - 6, Y(r[1]) - 6); ctx.lineTo(X(r[0]) + 6, Y(r[1]) + 6); ctx.moveTo(X(r[0]) + 6, Y(r[1]) - 6); ctx.lineTo(X(r[0]) - 6, Y(r[1]) + 6); ctx.stroke();
        }
        ctx.font = '600 13px system-ui, sans-serif'; ctx.textBaseline = 'middle';
        for (const p of P) {
          const x = X(E[p][0]), y = Y(E[p][1]);
          const activo = [S.a, S.b].includes(p) || (S.modo === 'ana' && p === S.c);
          ctx.fillStyle = C.cls[grupo(p)];
          ctx.beginPath(); ctx.arc(x, y, activo ? 7 : 5, 0, 2 * Math.PI); ctx.fill();
          ctx.fillStyle = activo ? C.ink : C.muted;
          ctx.textAlign = E[p][0] < 0 ? 'right' : 'left';
          ctx.fillText(p, x + (E[p][0] < 0 ? -10 : 10), y);
        }
      }
      sync();
      pintar();
    },
  },

  // ---------- 3. Distancia de edición ----------
  {
    tab: 'Levenshtein',
    title: 'Distancia de edición: la tabla de Levenshtein',
    init(el, SIM) {
      const C = SIM.col();
      const S = { a: 'casa', b: 'cosas' };
      const row = SIM.row(el);
      campoTexto(row, 'Palabra de origen', S.a, (v) => { S.a = v.slice(0, 14); pintar(); });
      campoTexto(row, 'Palabra de destino', S.b, (v) => { S.b = v.slice(0, 14); pintar(); });
      const ro = SIM.readout(el);
      const tw = document.createElement('div');
      tw.className = 'tblw';
      el.appendChild(tw);
      const ops = document.createElement('div');
      ops.className = 'ei-hechos';
      el.appendChild(ops);
      SIM.note(el, 'La casilla de la fila <i>i</i> y la columna <i>j</i> dice cuántas ediciones hacen falta para convertir las <i>i</i> primeras letras del origen en las <i>j</i> primeras del destino. Cada casilla es el mínimo entre venir de <b>arriba</b> (borrar, +1), de la <b>izquierda</b> (insertar, +1) o de la <b>diagonal</b> (sustituir, +1, o nada si las letras coinciden). La esquina de abajo a la derecha es la distancia. Las casillas marcadas son un camino óptimo.');
      function pintar() {
        const { D, d, camino, ops: op } = levenshtein(S.a, S.b);
        const en = new Set(camino.map(([i, j]) => i + ',' + j));
        let html = `<div class="ei-np"><table data-levenshtein><thead><tr><th></th><th>ε</th>${[...S.b].map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>`;
        for (let i = 0; i <= S.a.length; i++) {
          html += `<tr><th>${i === 0 ? 'ε' : esc(S.a[i - 1])}</th>${D[i].map((v, j) => `<td class="${en.has(i + ',' + j) ? (i === S.a.length && j === S.b.length ? 'res' : 'sel') : ''}">${v}</td>`).join('')}</tr>`;
        }
        tw.innerHTML = html + '</tbody></table></div>';
        const col = { igual: C.mist, cambio: C.c2, borrar: C.bad, insertar: C.good };
        ops.innerHTML = op.map((o) => `<span style="background:${col[o.t]};${o.t === 'igual' ? '' : 'color:#fff'}">${esc(o.txt)}</span>`).join('');
        const n = { cambio: 0, borrar: 0, insertar: 0 };
        op.forEach((o) => { if (o.t in n) n[o.t]++; });
        ro.innerHTML = `<span>Distancia <b data-distancia>${d}</b></span><span>Sustituciones <b>${n.cambio}</b></span><span>Borrados <b>${n.borrar}</b></span><span>Inserciones <b>${n.insertar}</b></span>`;
      }
      pintar();
    },
  },

  // ---------- 4. Sentimiento con un léxico ----------
  {
    tab: 'Léxico y negación',
    title: 'Análisis de sentimientos con un léxico de palabras',
    init(el, SIM) {
      const C = SIM.col();
      const S = { frase: 'el barça no está en crisis', negacion: true, alcance: 3 };
      const row = SIM.row(el);
      const inp = campoTexto(row, 'Frase', S.frase, (v) => { S.frase = v; pintar(); });
      const row2 = SIM.row(el);
      SIM.select(row2, 'Regla de negación', [['si', 'Sí: invierte las palabras siguientes'], ['no', 'No: suma el léxico tal cual']], (v) => { S.negacion = v === 'si'; pintar(); });
      SIM.slider(row2, { label: 'Alcance de la negación (palabras)', min: 1, max: 6, value: S.alcance }, (v) => { S.alcance = v; pintar(); });
      const row3 = SIM.row(el);
      for (const f of ['el barça no está en crisis', 'la película no es nada divertida', 'no es mala pero el final es triste', 'no me gusta nada aunque los actores son excelentes']) {
        SIM.button(row3, f, () => { S.frase = f; inp.value = f; pintar(); });
      }
      const ro = SIM.readout(el);
      const tw = document.createElement('div');
      tw.className = 'tblw';
      el.appendChild(tw);
      SIM.note(el, `El léxico solo conoce ${Object.keys(LEXICO).length} palabras (positivas: <i>${Object.keys(LEXICO).filter((k) => LEXICO[k] > 0).join(', ')}</i>; negativas: <i>${Object.keys(LEXICO).filter((k) => LEXICO[k] < 0).join(', ')}</i>). Cada negación (<i>no, nunca, nada, ni, tampoco</i>) <b>invierte</b> las palabras que vienen detrás. Prueba la última frase: con alcance 3 sale neutra (0), porque la negación que abre «nada» no llega a «excelentes»; con alcance 6 sí llega, y la frase pasa a negativa sin motivo. Es el problema de las reglas: siempre hay un caso que no prevén.`);
      function pintar() {
        const { total, filas } = polaridad(S.frase, { negacion: S.negacion, alcance: S.alcance });
        const ver = total > 0 ? 'positiva' : total < 0 ? 'negativa' : 'neutra';
        ro.innerHTML = `<span>Puntuación <b data-polaridad>${total > 0 ? '+' : ''}${total}</b></span><span>Veredicto <b data-veredicto style="color:${total > 0 ? C.good : total < 0 ? C.bad : C.muted}">${ver}</b></span>`;
        const celda = (v) => (v ? `<b style="color:${v > 0 ? C.good : C.bad}">${v > 0 ? '+1' : '−1'}</b>` : '<span style="color:var(--muted)">0</span>');
        tw.innerHTML = `<table data-lexico><thead><tr><th>Palabra</th><th>En el léxico</th><th>Cuenta</th><th></th></tr></thead><tbody>${filas.map((f) => `<tr><td>${esc(f.w)}</td><td>${f.neg ? '<i>negación</i>' : celda(f.base)}</td><td>${f.neg ? '' : celda(f.v)}</td><td>${f.inv && f.base ? 'invertida' : f.inv ? '<span style="color:var(--muted)">en alcance</span>' : ''}</td></tr>`).join('')}</tbody></table>`;
      }
      pintar();
    },
  },

  // ---------- 5. Modelo de lenguaje de bigramas ----------
  {
    tab: 'Modelo de lenguaje',
    title: 'Un modelo de bigramas que predice la siguiente palabra',
    init(el, SIM) {
      const C = SIM.col();
      const CORPUS = ['el barça está en crisis', 'el barça está en forma', 'el barça está en crisis', 'el madrid está en forma', 'el barça gana la liga', 'el madrid gana la copa', 'el barça está en casa'].join('\n');
      const S = { texto: CORPUS, frase: ['<s>'], prob: 1, temp: 1, modelo: null };
      let rnd = SIM.rng(7);
      const w = document.createElement('div');
      w.className = 'ctrl';
      w.innerHTML = '<label><span>Corpus de entrenamiento (una frase por línea)</span></label><textarea rows="5" spellcheck="false"></textarea>';
      el.appendChild(w);
      const ta = w.querySelector('textarea');
      ta.value = S.texto;
      ta.addEventListener('input', () => { S.texto = ta.value; reiniciar(); });
      const row = SIM.row(el);
      const bMax = SIM.button(row, 'Añadir la más probable', () => { const o = opciones(); if (o.length) elegir(o.reduce((m, x) => (x[1] > m[1] ? x : m))); }, 'pri');
      const bMu = SIM.button(row, 'Muestrear una', () => {
        const o = opciones(); if (!o.length) return;
        let u = rnd(), acc = 0;
        for (const x of o) { acc += x[2]; if (u <= acc) return elegir(x); }
        elegir(o.at(-1));
      });
      SIM.button(row, 'Empezar de nuevo', () => reiniciar());
      const row2 = SIM.row(el);
      SIM.slider(row2, { label: 'Temperatura al muestrear', min: 0.1, max: 3, step: 0.1, value: 1, fmt: (v) => fmt(v, 1) }, (v) => { S.temp = v; pintar(); });
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.42, (ctx, W, H) => dibujar(ctx, W, H));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Barras con la probabilidad de cada posible palabra siguiente; haz clic en una para añadirla');
      cv.cv.style.cursor = 'pointer';
      SIM.note(el, 'El modelo solo mira la <b>última palabra</b>: P(siguiente | anterior) = veces que aparece el par ÷ veces que aparece la anterior. Las barras de color son esas probabilidades; las grises, las que se usan al muestrear con la temperatura elegida. Con temperatura baja casi siempre sale la más probable (texto repetitivo); con temperatura alta las opciones se igualan (texto más variado y más raro). Haz clic en una barra para elegir tú. Las palabras que nunca siguen a la última no salen como opción: su probabilidad es 0, y por eso se suaviza.');
      cv.cv.addEventListener('click', (e) => {
        const o = opciones(); if (!o.length) return;
        const [x] = cv.pos(e);
        const k = Math.floor((x - 10) / ((cv.w - 20) / o.length));
        if (o[k]) elegir(o[k]);
      });
      function opciones() {
        const s = S.modelo.siguientes(S.frase.at(-1));
        if (S.frase.at(-1) === '</s>') return [];
        const pw = s.map(([, p]) => p ** (1 / S.temp));
        const z = pw.reduce((a, b) => a + b, 0) || 1;
        return s.map(([wd, p], k) => [wd, p, pw[k] / z]);
      }
      function elegir([wd, p]) { S.frase.push(wd); S.prob *= p; pintar(); }
      function reiniciar() { S.modelo = bigramas(S.texto); S.frase = ['<s>']; S.prob = 1; rnd = SIM.rng(7); pintar(); }
      function pintar() {
        const o = opciones();
        const fin = S.frase.at(-1) === '</s>';
        const txt = S.frase.filter((x) => x !== '<s>' && x !== '</s>').join(' ');
        ro.innerHTML = `<span>Frase <b data-frase>${esc(txt) || '—'}</b>${fin ? ' (terminada)' : ''}</span><span>P(frase) <b data-prob>${fmt(S.prob, 4)}</b></span><span>Opciones para seguir <b data-opciones>${o.length}</b></span>`;
        bMax.disabled = bMu.disabled = !o.length;
        cv.redraw();
      }
      function dibujar(ctx, W, H) {
        const o = opciones();
        ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center';
        if (!o.length) {
          ctx.fillStyle = C.muted; ctx.textBaseline = 'middle';
          ctx.fillText(S.frase.at(-1) === '</s>' ? 'La frase ha terminado (</s>). Empieza de nuevo.' : `«${S.frase.at(-1)}» no va seguida de nada en el corpus`, W / 2, H / 2);
          return;
        }
        const ancho = (W - 20) / o.length, base = H - 40;
        ctx.fillStyle = C.muted; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
        ctx.fillText(`Después de «${S.frase.at(-1)}»:`, 10, 6);
        ctx.textAlign = 'center';
        o.forEach(([wd, p, pt], k) => {
          const x = 10 + k * ancho;
          const hp = p * (base - 40), ht = pt * (base - 40);
          ctx.fillStyle = C.mist; ctx.fillRect(x + ancho * 0.55, base - ht, ancho * 0.3, ht);
          ctx.fillStyle = C.c1; ctx.fillRect(x + ancho * 0.15, base - hp, ancho * 0.4, hp);
          ctx.fillStyle = C.ink; ctx.textBaseline = 'bottom';
          ctx.fillText(fmt(p), x + ancho * 0.35, base - hp - 3);
          ctx.textBaseline = 'top';
          ctx.fillText(wd, x + ancho / 2, base + 6);
          ctx.fillStyle = C.muted;
          ctx.fillText(fmt(pt), x + ancho / 2, base + 22);
        });
        ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(10, base); ctx.lineTo(W - 10, base); ctx.stroke();
      }
      reiniciar();
    },
  },

  // ---------- 6. Desvanecimiento del gradiente ----------
  {
    tab: 'Gradiente RNN vs LSTM',
    title: 'Por qué una RNN olvida: el gradiente que se desvanece',
    init(el, SIM) {
      const C = SIM.col();
      const S = { w: 0.9, f: 0.99, T: 50 };
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Peso recurrente de la RNN (w)', min: 0.5, max: 1.2, step: 0.01, value: S.w, fmt: (v) => fmt(v) }, (v) => { S.w = v; pintar(); });
      SIM.slider(row, { label: 'Puerta de olvido de la LSTM (f)', min: 0.8, max: 1, step: 0.005, value: S.f, fmt: (v) => fmt(v, 3) }, (v) => { S.f = v; pintar(); });
      SIM.slider(row, { label: 'Pasos hacia atrás', min: 10, max: 100, step: 5, value: S.T }, (v) => { S.T = v; pintar(); });
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.5, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Curvas en escala logarítmica de la señal que llega t pasos atrás en una RNN y en una LSTM');
      SIM.note(el, 'Para aprender que una palabra de hace <i>t</i> pasos importa, la señal de error tiene que viajar hacia atrás <i>t</i> pasos, y en cada uno se multiplica por el peso recurrente. Con w &lt; 1 se encoge exponencialmente (<b>se desvanece</b>); con w &gt; 1 crece sin control (<b>explota</b>). La LSTM guarda la memoria en una celda que pasa de un paso al siguiente multiplicada solo por la puerta de olvido: si la red aprende f ≈ 1, la señal aguanta muchos más pasos. Es una simplificación: en una RNN real además se multiplica por la derivada de la tanh (≤ 1), y se desvanece aún antes.');
      const exp = (x) => (x === 0 ? '0' : x >= 0.01 && x < 1000 ? fmt(x, x < 1 ? 3 : 1) : x.toExponential(1).replace('.', ','));
      function pintar() {
        ro.innerHTML = `<span>RNN tras ${S.T} pasos: w<sup>${S.T}</sup> = <b data-rnn>${exp(S.w ** S.T)}</b></span><span>LSTM: f<sup>${S.T}</sup> = <b data-lstm>${exp(S.f ** S.T)}</b></span>`;
        cv.redraw();
      }
      function dibujar(ctx, w, h) {
        const L = 46, R = 12, T0 = 12, B = 30, lo = -8, hi = 3;
        const X = (t) => L + (t / S.T) * (w - L - R);
        const Y = (v) => { const l = Math.max(lo, Math.min(hi, Math.log10(Math.max(v, 1e-12)))); return T0 + ((hi - l) / (hi - lo)) * (h - T0 - B); };
        ctx.fillStyle = mezcla(C.bad, 0.18); ctx.fillRect(L, Y(1e3), w - L - R, Y(100) - Y(1e3));
        ctx.fillStyle = mezcla(C.c1, 0.14); ctx.fillRect(L, Y(0.01), w - L - R, Y(1e-8) - Y(0.01));
        ctx.font = '12px system-ui, sans-serif'; ctx.fillStyle = C.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        for (let e = lo; e <= hi; e++) {
          ctx.fillText(e === 0 ? '1' : `1e${e}`, L - 6, Y(10 ** e));
          ctx.strokeStyle = C.line; ctx.lineWidth = e === 0 ? 1.5 : 0.5; ctx.beginPath(); ctx.moveTo(L, Y(10 ** e)); ctx.lineTo(w - R, Y(10 ** e)); ctx.stroke();
        }
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        for (let t = 0; t <= S.T; t += S.T / 5) ctx.fillText(String(t), X(t), h - B + 8);
        ctx.textAlign = 'left';
        ctx.fillText('explota', L + 6, Y(1e3) + 4);
        ctx.textBaseline = 'bottom'; ctx.fillText('se desvanece', L + 6, Y(1e-8) - 4);
        for (const [b, col] of [[S.w, C.c2], [S.f, C.c3]]) {
          ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
          for (let t = 0; t <= S.T; t++) { const x = X(t), y = Y(b ** t); t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.stroke();
        }
        ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillStyle = C.c2; ctx.fillText('RNN: w^t', w - R - 4, Y(S.w ** S.T) + (S.w ** S.T > S.f ** S.T ? -12 : 12));
        ctx.fillStyle = C.c3; ctx.fillText('LSTM: f^t', w - R - 4, Y(S.f ** S.T) + (S.w ** S.T > S.f ** S.T ? 12 : -12));
      }
      pintar();
    },
  },

  // ---------- 7. Atención ----------
  {
    tab: 'Atención',
    title: 'Self-attention: a qué palabra mira cada palabra',
    init(el, SIM) {
      const C = SIM.col();
      const FRASES = {
        gato: [['el', 'art'], ['gato', 'sust'], ['gris', 'adj'], ['duerme', 'verbo'], ['en', 'prep'], ['la', 'art'], ['casa', 'sust'], ['blanca', 'adj']],
        nina: [['la', 'art'], ['niña', 'sust'], ['come', 'verbo'], ['una', 'art'], ['manzana', 'sust'], ['roja', 'adj']],
        perro: [['el', 'art'], ['perro', 'sust'], ['negro', 'adj'], ['persigue', 'verbo'], ['al', 'prep'], ['gato', 'sust'], ['blanco', 'adj']],
      };
      const BUSCA = { art: 'sust', adj: 'sust', verbo: 'sust', prep: 'sust', sust: 'verbo' };
      const S = { frase: 'gato', fuerza: 4, prox: 0.5, mascara: false, sel: 2 };
      const row = SIM.row(el);
      SIM.select(row, 'Frase', [['gato', 'el gato gris duerme en la casa blanca'], ['nina', 'la niña come una manzana roja'], ['perro', 'el perro negro persigue al gato blanco']], (v) => { S.frase = v; S.sel = Math.min(S.sel, FRASES[v].length - 1); pintar(); });
      SIM.select(row, 'Máscara', [['no', 'Sin máscara (codificador, como BERT)'], ['si', 'Causal (decodificador, como GPT)']], (v) => { S.mascara = v === 'si'; pintar(); });
      const row2 = SIM.row(el);
      SIM.slider(row2, { label: 'Fuerza de la coincidencia q·k', min: 0, max: 8, step: 0.5, value: S.fuerza, fmt: (v) => fmt(v, 1) }, (v) => { S.fuerza = v; pintar(); });
      SIM.slider(row2, { label: 'Preferencia por lo cercano', min: 0, max: 2, step: 0.1, value: S.prox, fmt: (v) => fmt(v, 1) }, (v) => { S.prox = v; pintar(); });
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.62, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Matriz de pesos de atención; cada fila es una palabra que mira a las demás. Haz clic en una fila para elegirla');
      cv.cv.style.cursor = 'pointer';
      SIM.note(el, 'Cada fila es una palabra que <b>pregunta</b> (su <i>query</i>) y cada columna, una palabra que <b>responde</b> (su <i>key</i>). La puntuación de cada par pasa por <b>softmax</b>, así que cada fila son pesos entre 0 y 1 que suman 1. La nueva representación de la palabra es la mezcla de los <i>values</i> con esos pesos. Aquí las reglas de quién busca a quién (los adjetivos y artículos buscan un sustantivo, el sustantivo busca su verbo) están <b>escritas a mano</b> para que se vea el mecanismo; un Transformer las aprende en las matrices W<sub>Q</sub> y W<sub>K</sub>, y con varias cabezas aprende varias a la vez. La <b>preferencia por lo cercano</b> no forma parte de la fórmula: imita lo que la codificación posicional permite aprender. La <b>fuerza</b> hace el papel del tamaño de los productos escalares (lo que la división entre √d<sub>k</sub> mantiene a raya). Haz clic en una fila. Sube la fuerza: los pesos se concentran. Bájala a 0: todo se reparte por igual (salvo por la cercanía).');
      cv.cv.addEventListener('click', (e) => {
        const n = FRASES[S.frase].length;
        const [, y] = cv.pos(e);
        const g = geo(cv.w, cv.h, n);
        const i = Math.floor((y - g.top) / g.c);
        if (i >= 0 && i < n) { S.sel = i; pintar(); }
      });
      function pesos() {
        const f = FRASES[S.frase], n = f.length;
        return f.map(([, ti], i) => {
          const sc = f.map(([, tj], j) => (S.mascara && j > i ? -Infinity : (BUSCA[ti] === tj ? S.fuerza : 0) - S.prox * Math.abs(i - j)));
          const m = Math.max(...sc);
          const e = sc.map((s) => (s === -Infinity ? 0 : Math.exp(s - m)));
          const z = e.reduce((a, b) => a + b, 0);
          return e.map((x) => x / z);
        }).slice(0, n);
      }
      const geo = (w, h, n) => { const left = 86, top = 70; const c = Math.min((w - left - 10) / n, (h - top - 10) / n); return { left, top, c }; };
      function pintar() {
        const f = FRASES[S.frase], A = pesos(), fila = A[S.sel];
        let j = 0; fila.forEach((v, k) => { if (v > fila[j]) j = k; });
        ro.innerHTML = `<span>Palabra <b data-palabra>${f[S.sel][0]}</b> (${f[S.sel][1]})</span><span>Mira sobre todo a <b data-mira>${f[j][0]}</b></span><span>con peso <b data-peso>${fmt(fila[j])}</b></span>`;
        cv.redraw();
      }
      function dibujar(ctx, w, h) {
        const f = FRASES[S.frase], n = f.length, A = pesos();
        const { left, top, c } = geo(w, h, n);
        ctx.font = `600 ${Math.max(11, Math.min(14, c / 4))}px system-ui, sans-serif`;
        ctx.textBaseline = 'middle';
        for (let j = 0; j < n; j++) {
          ctx.save(); ctx.translate(left + (j + 0.5) * c, top - 8); ctx.rotate(-0.6);
          ctx.textAlign = 'left'; ctx.fillStyle = C.muted; ctx.fillText(f[j][0], 0, 0); ctx.restore();
        }
        for (let i = 0; i < n; i++) {
          ctx.textAlign = 'right'; ctx.fillStyle = i === S.sel ? C.ink : C.muted;
          ctx.fillText(f[i][0], left - 8, top + (i + 0.5) * c);
          for (let j = 0; j < n; j++) {
            const v = A[i][j], x = left + j * c, y = top + i * c;
            ctx.fillStyle = C.bg; ctx.fillRect(x + 1, y + 1, c - 2, c - 2);
            ctx.fillStyle = S.mascara && j > i ? C.mist : C.c1;
            ctx.globalAlpha = S.mascara && j > i ? 1 : 0.08 + 0.92 * v; ctx.fillRect(x + 1, y + 1, c - 2, c - 2); ctx.globalAlpha = 1;
            if (c > 34) { ctx.textAlign = 'center'; ctx.fillStyle = v > 0.5 ? '#fff' : C.ink; ctx.fillText(S.mascara && j > i ? '' : fmt(v), x + c / 2, y + c / 2); }
          }
        }
        ctx.strokeStyle = C.c2; ctx.lineWidth = 3; ctx.strokeRect(left, top + S.sel * c, n * c, c);
      }
      pintar();
    },
  },
]);

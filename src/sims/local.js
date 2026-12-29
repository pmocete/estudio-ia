// Simuladores del tema 4 de MIA: búsqueda local y mínimos conflictos.
import { registerTopic, addSims } from './registro.js';

const fmt = (x, d = 1) => x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- Paisaje 1D: escalada, reinicios y recocido ----------

const NX = 240;
const PICOS = [[0.12, 0.5, 0.05], [0.36, 0.72, 0.06], [0.62, 1, 0.025], [0.86, 0.62, 0.06]];
const f = (i) => {
  const x = i / (NX - 1);
  let y = 0.08 + 0.03 * Math.sin(x * 60);
  for (const [c, h, s] of PICOS) y += h * Math.exp(-((x - c) ** 2) / (2 * s * s));
  return y;
};
const Y = Array.from({ length: NX }, (_, i) => f(i));
const GLOBAL = Y.reduce((m, v, i) => (v > Y[m] ? i : m), 0);

registerTopic({
  id: 'local',
  simTab: 'Escalada y recocido',
  simTitle: 'Escalada, reinicios y recocido en un paisaje con varios picos',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { alg: 'escalada', T0: 0.3, x: 0, mejor: 0, T: 0, pasos: 0, traza: [], parado: false, reinicios: 0, peores: 0, timer: null };

    const row = SIM.row(el);
    SIM.select(row, 'Algoritmo', [['escalada', 'Escalada'], ['reinicios', 'Escalada con reinicios aleatorios'], ['recocido', 'Recocido simulado']], (v) => { S.alg = v; nuevo(); });
    SIM.slider(row, { label: 'Temperatura inicial (recocido)', min: 0.02, max: 1, step: 0.02, value: S.T0, fmt: (v) => fmt(v, 2) }, (v) => { S.T0 = v; nuevo(); });
    const row2 = SIM.row(el);
    SIM.button(row2, '1 paso', () => { parar(); paso(); pintar(); }, 'pri');
    const bAnim = SIM.button(row2, 'Animar', () => animar());
    SIM.button(row2, 'Otro punto de partida', () => nuevo());
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    const cv = SIM.canvas(el, 0.45, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Paisaje de la función objetivo con la posición actual del algoritmo');
    SIM.note(el, 'Queremos el punto más <b>alto</b>. La escalada solo mira a sus dos vecinos y sube mientras puede: casi siempre se queda en el pico que tiene más cerca. Con reinicios, cada vez que se atasca vuelve a empezar en otro sitio y se queda con lo mejor. El recocido acepta a veces pasos <b>cuesta abajo</b>, más a menudo cuanto más alta es la temperatura, y la va bajando poco a poco. Prueba el recocido con temperatura muy baja: se comporta como la escalada.');

    function nuevo() {
      parar();
      S.x = Math.floor(Math.random() * NX);
      S.mejor = S.x;
      S.T = S.T0;
      S.pasos = 0; S.reinicios = 0; S.peores = 0;
      S.traza = [S.x];
      S.parado = false;
      pintar();
    }
    function paso() {
      if (S.parado) return;
      S.pasos++;
      if (S.alg === 'recocido') {
        const j = Math.min(NX - 1, Math.max(0, S.x + Math.round((Math.random() * 2 - 1) * 6)));
        const d = Y[j] - Y[S.x];
        if (d > 0 || Math.random() < Math.exp(d / S.T)) { if (d < 0) S.peores++; S.x = j; }
        S.T *= 0.97;
        if (S.T < 0.002) S.parado = true;
      } else {
        const vec = [S.x - 1, S.x + 1].filter((j) => j >= 0 && j < NX);
        const j = vec.reduce((m, k) => (Y[k] > Y[m] ? k : m), vec[0]);
        if (Y[j] > Y[S.x]) S.x = j;
        else if (S.alg === 'reinicios' && S.reinicios < 9) { S.reinicios++; S.x = Math.floor(Math.random() * NX); S.traza = []; }
        else S.parado = true;
      }
      if (Y[S.x] > Y[S.mejor]) S.mejor = S.x;
      S.traza.push(S.x);
    }
    function parar() { if (S.timer) { clearInterval(S.timer); S.timer = null; bAnim.textContent = 'Animar'; } }
    function animar() {
      if (S.timer) return parar();
      if (S.parado) nuevo();
      bAnim.textContent = 'Pausa';
      S.timer = setInterval(() => { paso(); paso(); pintar(); if (S.parado) parar(); }, 30);
    }
    function pintar() {
      const enGlobal = Math.abs(S.mejor - GLOBAL) <= 3;
      ro.innerHTML =
        `<span>Pasos <b data-pasos>${S.pasos}</b></span>` +
        `<span>Valor actual <b>${fmt(Y[S.x], 3)}</b></span>` +
        `<span>Mejor encontrado <b data-mejor>${fmt(Y[S.mejor], 3)}</b></span>` +
        (S.alg === 'recocido' ? `<span>Temperatura <b>${fmt(S.T, 3)}</b></span><span>Pasos cuesta abajo aceptados <b>${S.peores}</b></span>` : '') +
        (S.alg === 'reinicios' ? `<span>Reinicios <b>${S.reinicios} de 9</b></span>` : '') +
        (S.parado ? `<span>Resultado <b data-resultado style="color:var(${enGlobal ? '--good' : '--bad'})">${enGlobal ? 'máximo global' : 'atascado en un máximo local'}</b></span>` : '');
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const L = 8, R = 8, T = 14, B = 14;
      const X = (i) => L + (i / (NX - 1)) * (w - L - R);
      const V = (y) => h - B - (y / 1.15) * (h - T - B);
      ctx.beginPath();
      Y.forEach((y, i) => (i ? ctx.lineTo(X(i), V(y)) : ctx.moveTo(X(i), V(y))));
      ctx.lineTo(X(NX - 1), h - B); ctx.lineTo(X(0), h - B); ctx.closePath();
      ctx.fillStyle = C.mist; ctx.fill();
      ctx.beginPath();
      Y.forEach((y, i) => (i ? ctx.lineTo(X(i), V(y)) : ctx.moveTo(X(i), V(y))));
      ctx.strokeStyle = C.muted; ctx.lineWidth = 2; ctx.stroke();
      // rastro
      ctx.fillStyle = C.c2;
      ctx.globalAlpha = 0.35;
      for (const i of S.traza.slice(-120)) { ctx.beginPath(); ctx.arc(X(i), V(Y[i]), 3, 0, 7); ctx.fill(); }
      ctx.globalAlpha = 1;
      // mejor
      ctx.strokeStyle = C.good; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(X(S.mejor), V(Y[S.mejor]), 9, 0, 7); ctx.stroke();
      // actual
      ctx.fillStyle = C.c1;
      ctx.beginPath(); ctx.arc(X(S.x), V(Y[S.x]), 7, 0, 7); ctx.fill();
      ctx.fillStyle = C.muted; ctx.font = '13px system-ui, sans-serif';
      ctx.fillText('● actual   ○ mejor encontrado', L + 4, T);
    }
    nuevo();
  },
});

// ---------- Viajante con movimientos 2-opt ----------

const longitud = (ciu, r) => r.reduce((s, c, k) => s + Math.hypot(ciu[c][0] - ciu[r[(k + 1) % r.length]][0], ciu[c][1] - ciu[r[(k + 1) % r.length]][1]), 0);
const dosOpt = (r, i, j) => [...r.slice(0, i), ...r.slice(i, j + 1).reverse(), ...r.slice(j + 1)];

addSims('local', [{
  tab: 'Viajante (2-opt)',
  title: 'El viajante: escalada y recocido con movimientos 2-opt',
  init(el, SIM) {
    const C = SIM.col();
    const S = { n: 20, alg: 'escalada', ciu: [], r: [], mejor: [], pasos: 0, T: 0, parado: false, timer: null };
    const row = SIM.row(el);
    SIM.select(row, 'Algoritmo', [['escalada', 'Escalada (mejor 2-opt)'], ['recocido', 'Recocido simulado']], (v) => { S.alg = v; empezar(); });
    SIM.slider(row, { label: 'Ciudades', min: 6, max: 40, value: S.n }, (v) => { S.n = v; nuevasCiudades(); });
    const row2 = SIM.row(el);
    SIM.button(row2, '1 paso', () => { parar(); paso(); pintar(); }, 'pri');
    const bAnim = SIM.button(row2, 'Animar', () => animar());
    SIM.button(row2, 'Otra ruta inicial', () => empezar());
    SIM.button(row2, 'Otras ciudades', () => nuevasCiudades());
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    const cv = SIM.canvas(el, 0.62, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Ciudades y la ruta actual del viajante');
    SIM.note(el, 'Un movimiento <b>2-opt</b> quita dos tramos de la ruta y vuelve a unirla al revés: así desaparece un cruce. La escalada elige en cada paso el mejor 2-opt y para cuando ninguno acorta la ruta. Repite «Otra ruta inicial» varias veces con las mismas ciudades: la escalada no siempre acaba en la misma longitud. El recocido suele llegar a rutas iguales o más cortas, a costa de muchos más pasos.');

    function nuevasCiudades() {
      S.ciu = Array.from({ length: S.n }, () => [0.05 + Math.random() * 0.9, 0.05 + Math.random() * 0.9]);
      empezar();
    }
    function empezar() {
      parar();
      S.r = [...Array(S.n).keys()].sort(() => Math.random() - 0.5);
      S.mejor = S.r; S.pasos = 0; S.T = 0.2; S.parado = false;
      pintar();
    }
    function paso() {
      if (S.parado) return;
      S.pasos++;
      const n = S.r.length, L0 = longitud(S.ciu, S.r);
      if (S.alg === 'escalada') {
        let best = null, bestL = L0;
        for (let i = 1; i < n - 1; i++) for (let j = i + 1; j < n; j++) {
          const r2 = dosOpt(S.r, i, j); const L = longitud(S.ciu, r2);
          if (L < bestL - 1e-12) { bestL = L; best = r2; }
        }
        if (best) S.r = best; else { S.parado = true; S.pasos--; }
      } else {
        const i = 1 + Math.floor(Math.random() * (n - 2));
        const j = i + 1 + Math.floor(Math.random() * (n - 1 - i));
        const r2 = dosOpt(S.r, i, j);
        const d = longitud(S.ciu, r2) - L0;
        if (d < 0 || Math.random() < Math.exp(-d / S.T)) S.r = r2;
        S.T *= 0.995;
        if (S.T < 1e-4) S.parado = true;
      }
      if (longitud(S.ciu, S.r) < longitud(S.ciu, S.mejor)) S.mejor = S.r;
    }
    function parar() { if (S.timer) { clearInterval(S.timer); S.timer = null; bAnim.textContent = 'Animar'; } }
    function animar() {
      if (S.timer) return parar();
      if (S.parado) empezar();
      bAnim.textContent = 'Pausa';
      S.timer = setInterval(() => {
        for (let k = 0; k < (S.alg === 'recocido' ? 25 : 1); k++) paso();
        pintar();
        if (S.parado) parar();
      }, S.alg === 'recocido' ? 30 : 250);
    }
    function pintar() {
      ro.innerHTML =
        `<span>Pasos <b data-pasos>${S.pasos}</b></span>` +
        `<span>Longitud actual <b data-longitud>${fmt(longitud(S.ciu, S.r) * 100)}</b></span>` +
        `<span>Mejor <b>${fmt(longitud(S.ciu, S.mejor) * 100)}</b></span>` +
        (S.alg === 'recocido' ? `<span>Temperatura <b>${fmt(S.T, 4)}</b></span>` : '') +
        (S.parado ? `<span>Estado <b data-resultado>${S.alg === 'escalada' ? 'óptimo local: ningún 2-opt mejora' : 'enfriado'}</b></span>` : '');
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const P = ([x, y]) => [x * w, y * h];
      ctx.strokeStyle = C.c1; ctx.lineWidth = 2;
      ctx.beginPath();
      S.r.forEach((c, k) => { const [x, y] = P(S.ciu[c]); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.closePath(); ctx.stroke();
      for (const c of S.ciu) { const [x, y] = P(c); ctx.fillStyle = C.c2; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
    }
    nuevasCiudades();
  },
},

// ---------- N reinas con mínimos conflictos ----------
{
  tab: 'N reinas: mínimos conflictos',
  title: 'N reinas con mínimos conflictos',
  init(el, SIM) {
    const C = SIM.col();
    const S = { n: 8, q: [], pasos: 0, ultima: -1, timer: null, limite: 500 };
    const ataques = (q, c, f) => q.reduce((s, f2, c2) => s + (c2 !== c && (f2 === f || Math.abs(f2 - f) === Math.abs(c2 - c)) ? 1 : 0), 0);
    const conflictivas = () => S.q.map((f, c) => c).filter((c) => ataques(S.q, c, S.q[c]) > 0);
    const pares = () => S.q.reduce((s, f, c) => s + ataques(S.q, c, f), 0) / 2;

    const row = SIM.row(el);
    SIM.slider(row, { label: 'Reinas (N)', min: 4, max: 40, value: S.n }, (v) => { S.n = v; nuevo(); });
    const row2 = SIM.row(el);
    SIM.button(row2, '1 paso', () => { parar(); paso(); pintar(); }, 'pri');
    const bAnim = SIM.button(row2, 'Animar', () => animar());
    SIM.button(row2, 'Nuevo tablero', () => nuevo());
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    const cv = SIM.canvas(el, 1, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.style.maxWidth = '520px';
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Tablero con una reina por columna; las amenazadas en rojo');
    SIM.note(el, 'Una reina por columna, colocadas al azar. En cada paso se elige al azar una reina <b style="color:var(--bad)">amenazada</b> y se mueve, dentro de su columna, a la fila con <b>menos conflictos</b> (los números grises son cuántas reinas la atacarían en cada fila). Sube N hasta 40: los pasos necesarios apenas crecen. Si se atasca (a veces pasa), «Nuevo tablero» lo reinicia.');

    function nuevo() {
      parar();
      S.q = Array.from({ length: S.n }, () => Math.floor(Math.random() * S.n));
      S.pasos = 0; S.ultima = -1;
      pintar();
    }
    function paso() {
      const cs = conflictivas();
      if (!cs.length || S.pasos >= S.limite) return;
      const c = cs[Math.floor(Math.random() * cs.length)];
      const costes = Array.from({ length: S.n }, (_, f) => ataques(S.q, c, f));
      const min = Math.min(...costes);
      const filas = costes.map((v, f) => f).filter((f) => costes[f] === min);
      S.q[c] = filas[Math.floor(Math.random() * filas.length)];
      S.ultima = c;
      S.pasos++;
    }
    function parar() { if (S.timer) { clearInterval(S.timer); S.timer = null; bAnim.textContent = 'Animar'; } }
    function animar() {
      if (S.timer) return parar();
      if (!conflictivas().length) nuevo();
      bAnim.textContent = 'Pausa';
      S.timer = setInterval(() => { paso(); pintar(); if (!conflictivas().length || S.pasos >= S.limite) parar(); }, 120);
    }
    function pintar() {
      const p = pares();
      ro.innerHTML =
        `<span>Pasos <b data-pasos>${S.pasos}</b></span>` +
        `<span>Pares de reinas que se atacan <b data-conflictos>${p}</b></span>` +
        `<span>Estado <b data-resultado style="color:var(${p === 0 ? '--good' : S.pasos >= S.limite ? '--bad' : '--ink'})">${p === 0 ? '¡resuelto!' : S.pasos >= S.limite ? `atascado tras ${S.limite} pasos` : 'buscando…'}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w) {
      const n = S.n, l = w / n;
      const marcar = S.ultima >= 0 && n <= 16;
      for (let c = 0; c < n; c++) for (let f = 0; f < n; f++) {
        ctx.fillStyle = (c + f) % 2 ? C.mist : C.bg;
        ctx.fillRect(c * l, f * l, l, l);
      }
      if (marcar) {
        ctx.fillStyle = C.c1; ctx.globalAlpha = 0.12;
        ctx.fillRect(S.ultima * l, 0, l, w);
        ctx.globalAlpha = 1;
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let c = 0; c < n; c++) {
        const f = S.q[c];
        const amen = ataques(S.q, c, f) > 0;
        ctx.fillStyle = amen ? C.bad : C.good;
        ctx.beginPath(); ctx.arc(c * l + l / 2, f * l + l / 2, l * 0.34, 0, 7); ctx.fill();
        if (n <= 10 && c === S.ultima) {
          ctx.font = `${Math.round(l * 0.28)}px system-ui, sans-serif`;
          for (let g = 0; g < n; g++) if (g !== f) { ctx.fillStyle = C.muted; ctx.fillText(ataques(S.q, c, g), c * l + l / 2, g * l + l / 2); }
        }
      }
    }
    nuevo();
  },
}]);

// ---------- N reinas con vuelta atrás (y comprobación hacia delante) ----------

const atacan = (c1, f1, c2, f2) => f1 === f2 || Math.abs(f1 - f2) === Math.abs(c1 - c2);

/** Traza de la vuelta atrás que coloca reinas columna a columna. Cada evento es una foto del tablero. */
function trazaVueltaAtras(n, fc, max = 20000) {
  const ev = [];
  const q = [];
  let probadas = 0, retrocesos = 0;
  const foto = (tipo, prueba, dom) => ev.length < max && ev.push({ tipo, q: [...q], prueba, dom: dom && dom.map((d) => new Set(d)), probadas, retrocesos });
  const todos = Array.from({ length: n }, () => new Set([...Array(n).keys()]));
  function rec(c, dom) {
    if (c === n) return true;
    for (let f = 0; f < n; f++) {
      if (ev.length >= max) return false;
      if (fc && !dom[c].has(f)) continue;
      probadas++;
      if (!fc && q.some((f2, c2) => atacan(c, f, c2, f2))) { foto('choca', [c, f], null); continue; }
      q.push(f);
      let nuevo = dom;
      if (fc) {
        nuevo = dom.map((d, k) => (k <= c ? d : new Set([...d].filter((g) => !atacan(c, f, k, g)))));
        const vacia = nuevo.findIndex((d, k) => k > c && d.size === 0);
        if (vacia >= 0) {
          foto('vacia', [c, f], nuevo);
          q.pop(); retrocesos++;
          continue;
        }
      }
      foto('pone', [c, f], fc ? nuevo : null);
      if (rec(c + 1, nuevo)) return true;
      q.pop(); retrocesos++;
      foto('retrocede', [c, f], fc ? dom : null);
    }
    return false;
  }
  const ok = rec(0, todos);
  foto(ok ? 'fin' : 'corte', null, null);
  return ev;
}

addSims('local', [{
  tab: 'N reinas: vuelta atrás',
  title: 'N reinas con vuelta atrás',
  init(el, SIM) {
    const C = SIM.col();
    const S = { n: 6, fc: false, ev: [], k: 0, timer: null };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Reinas (N)', min: 4, max: 12, value: S.n }, (v) => { S.n = v; recalcular(); });
    SIM.select(row, 'Algoritmo', [['simple', 'Vuelta atrás simple'], ['fc', 'Con comprobación hacia delante']], (v) => { S.fc = v === 'fc'; recalcular(); });
    const row2 = SIM.row(el);
    SIM.button(row2, '1 paso', () => { parar(); S.k = Math.min(S.ev.length - 1, S.k + 1); pintar(); }, 'pri');
    const bAnim = SIM.button(row2, 'Animar', () => animar());
    SIM.button(row2, 'Hasta el final', () => { parar(); S.k = S.ev.length - 1; pintar(); });
    SIM.button(row2, 'Reiniciar', () => { parar(); S.k = 0; pintar(); });
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    const cv = SIM.canvas(el, 1, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.style.maxWidth = '480px';
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Tablero de la vuelta atrás: reinas colocadas y casilla que se está probando');
    const msg = SIM.note(el, '');
    SIM.note(el, 'Se coloca una reina por columna, de izquierda a derecha, probando las filas de arriba abajo. Si una reina choca con las anteriores se prueba la fila siguiente; si en una columna no cabe ninguna, se <b>retrocede</b> y se mueve la reina de la columna anterior. Con comprobación hacia delante, al poner una reina se tachan (×) las casillas que ataca en las columnas siguientes: si alguna columna se queda sin casillas, se retrocede antes de llegar a ella. Compara las asignaciones probadas con N = 8.');

    function recalcular() { parar(); S.ev = trazaVueltaAtras(S.n, S.fc); S.k = 0; pintar(); }
    function parar() { if (S.timer) { clearInterval(S.timer); S.timer = null; bAnim.textContent = 'Animar'; } }
    function animar() {
      if (S.timer) return parar();
      if (S.k >= S.ev.length - 1) S.k = 0;
      bAnim.textContent = 'Pausa';
      S.timer = setInterval(() => { S.k++; pintar(); if (S.k >= S.ev.length - 1) parar(); }, 160);
    }
    const TEXTO = {
      pone: ([c, f]) => `Columna ${c + 1}: la reina cabe en la fila ${f + 1}. Pasa a la columna siguiente.`,
      choca: ([c, f]) => `Columna ${c + 1}, fila ${f + 1}: la atacan las reinas anteriores. Prueba la fila siguiente.`,
      vacia: ([c, f]) => `Columna ${c + 1}, fila ${f + 1}: alguna columna siguiente se quedaría sin casillas libres. Se descarta sin bajar más.`,
      retrocede: ([c, f]) => `Desde la columna ${c + 1} no hay forma de seguir con la reina en la fila ${f + 1}: se quita y se prueba la siguiente fila.`,
      fin: () => '¡Solución! Todas las reinas colocadas sin atacarse.',
      corte: () => 'La traza es demasiado larga para mostrarla entera.',
    };
    function pintar() {
      const e = S.ev[S.k];
      ro.innerHTML =
        `<span>Paso <b>${S.k} / ${S.ev.length - 1}</b></span>` +
        `<span>Asignaciones probadas <b data-probadas>${e.probadas}</b></span>` +
        `<span>Retrocesos <b data-retrocesos>${e.retrocesos}</b></span>`;
      msg.textContent = S.k === 0 && e.tipo !== 'fin' ? 'Pulsa «1 paso» o «Animar».' : TEXTO[e.tipo](e.prueba);
      cv.redraw();
    }
    function dibujar(ctx, w) {
      const e = S.ev[S.k], n = S.n, l = w / n;
      for (let c = 0; c < n; c++) for (let f = 0; f < n; f++) {
        ctx.fillStyle = (c + f) % 2 ? C.mist : C.bg;
        ctx.fillRect(c * l, f * l, l, l);
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (e.dom) {
        ctx.fillStyle = C.muted; ctx.font = `${Math.round(l * 0.4)}px system-ui, sans-serif`;
        for (let c = e.q.length; c < n; c++) for (let f = 0; f < n; f++) if (!e.dom[c].has(f)) ctx.fillText('×', c * l + l / 2, f * l + l / 2);
        // columna sin casillas
        e.dom.forEach((d, c) => { if (c >= e.q.length && d.size === 0) { ctx.fillStyle = C.bad; ctx.globalAlpha = 0.18; ctx.fillRect(c * l, 0, l, w); ctx.globalAlpha = 1; } });
      }
      e.q.forEach((f, c) => { ctx.fillStyle = C.good; ctx.beginPath(); ctx.arc(c * l + l / 2, f * l + l / 2, l * 0.34, 0, 7); ctx.fill(); });
      if (e.prueba && (e.tipo === 'choca' || e.tipo === 'vacia' || e.tipo === 'retrocede')) {
        const [c, f] = e.prueba;
        ctx.strokeStyle = C.bad; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(c * l + l / 2, f * l + l / 2, l * 0.34, 0, 7); ctx.stroke();
      }
    }
    recalcular();
  },
}]);

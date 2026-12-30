// Simuladores del tema 2 de SBD: carrera de crecimientos, cuánto da de sí una máquina más potente y la media distribuida.
import { registerTopic, addSims } from './registro.js';

const fmtN = (x) => (x >= 1e6 || (x > 0 && x < 1e-2) ? x.toExponential(2).replace('e+', '·10^').replace('e-', '·10^-') : Math.round(x).toLocaleString('es'));

export const FUNCIONES = [
  { id: 'log', n: 'log n', f: (n) => Math.log2(Math.max(n, 1)), lf: (n) => Math.log10(Math.max(Math.log2(Math.max(n, 2)), 1e-9)) },
  { id: 'n', n: 'n', f: (n) => n, lf: (n) => Math.log10(n) },
  { id: 'nlogn', n: 'n log n', f: (n) => n * Math.log2(Math.max(n, 2)), lf: (n) => Math.log10(n) + Math.log10(Math.log2(Math.max(n, 2))) },
  { id: 'n2', n: 'n²', f: (n) => n * n, lf: (n) => 2 * Math.log10(n) },
  { id: 'n3', n: 'n³', f: (n) => n ** 3, lf: (n) => 3 * Math.log10(n) },
  { id: '2n', n: '2ⁿ', f: (n) => 2 ** n, lf: (n) => n * Math.log10(2) },
];

// ---------- 1. Carrera de crecimientos ----------

registerTopic({
  id: 'escalabilidad',
  simTab: 'Crecimientos',
  simTitle: 'Carrera de crecimientos: cuántas operaciones según el tamaño n',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { nmax: 60, on: new Set(['n', 'nlogn', 'n2', '2n']), vel: 9 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Hasta n =', min: 10, max: 200, step: 5, value: S.nmax }, (v) => { S.nmax = v; pintar(); });
    SIM.slider(row, { label: 'Velocidad de la máquina', min: 6, max: 15, step: 1, value: S.vel, fmt: (v) => `10^${v} op/s` }, (v) => { S.vel = v; pintar(); });
    const checks = document.createElement('div'); checks.className = 'ei-checks'; el.appendChild(checks);
    FUNCIONES.forEach((fn, i) => {
      const l = document.createElement('label'); l.className = 'ctrl ei-sim__check';
      l.innerHTML = `<input type="checkbox"${S.on.has(fn.id) ? ' checked' : ''}><span style="color:${(i === 5 ? C.bad : C.cls[i])}">O(${fn.n})</span>`;
      l.querySelector('input').addEventListener('change', (e) => { e.target.checked ? S.on.add(fn.id) : S.on.delete(fn.id); pintar(); });
      checks.appendChild(l);
    });
    const cv = SIM.canvas(el, 0.5, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Curvas de crecimiento en escala logarítmica');
    const tabla = document.createElement('div'); el.appendChild(tabla);
    SIM.note(el, 'El eje vertical es <b>logarítmico</b>: cada línea horizontal es diez veces la anterior. En esta escala, un polinomio como n² se ve como una curva que se aplana y 2ⁿ como una <b>recta</b> que sube sin parar: por eso acaba adelantando a cualquier polinomio. La tabla dice cuánto tardaría la máquina con el n del final.');
    function pintar() {
      const n = S.nmax, v = 10 ** S.vel;
      tabla.innerHTML = `<table class="ei-tabla" data-tabla><thead><tr><th>Complejidad</th><th>Operaciones con n = ${n}</th><th>Tiempo a 10^${S.vel} op/s</th></tr></thead><tbody>${FUNCIONES.filter((f) => S.on.has(f.id)).map((f) => {
        const lops = f.lf(n), seg = 10 ** (lops - S.vel);
        const dec = (x) => x.toFixed(x < 10 ? 1 : 0).replace('.', ',');
        const t = lops - S.vel > 20 ? `más de 10^${Math.floor(lops - S.vel - 7.5)} años` : seg < 1e-6 ? `${dec(seg * 1e9)} ns` : seg < 1e-3 ? `${dec(seg * 1e6)} µs` : seg < 1 ? `${dec(seg * 1e3)} ms` : seg < 3600 ? `${dec(seg)} s` : seg < 365 * 86400 ? `${dec(seg / 3600)} h` : `${fmtN(seg / (365 * 86400))} años`;
        return `<tr><td>O(${f.n})</td><td>${lops > 15 ? `10^${lops.toFixed(1)}` : fmtN(f.f(n))}</td><td>${t}</td></tr>`;
      }).join('')}</tbody></table>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const L = 46, B = h - 26, T = 10, R = w - 10;
      const ymax = Math.max(4, ...FUNCIONES.filter((f) => S.on.has(f.id)).map((f) => Math.min(f.lf(S.nmax), 60)));
      const X = (n) => L + ((n - 1) / (S.nmax - 1)) * (R - L), Y = (lv) => B - (Math.max(lv, 0) / ymax) * (B - T);
      ctx.strokeStyle = C.line; ctx.fillStyle = C.muted; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      const paso = Math.max(1, Math.ceil(ymax / 8));
      for (let k = 0; k <= ymax; k += paso) { ctx.beginPath(); ctx.moveTo(L, Y(k)); ctx.lineTo(R, Y(k)); ctx.stroke(); ctx.fillText(`10^${k}`, L - 4, Y(k)); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (let k = 0; k <= 5; k++) { const n = Math.round(1 + (k * (S.nmax - 1)) / 5); ctx.fillText(String(n), X(n), B + 6); }
      FUNCIONES.forEach((f, i) => {
        if (!S.on.has(f.id)) return;
        ctx.strokeStyle = (i === 5 ? C.bad : C.cls[i]); ctx.lineWidth = 2.5; ctx.beginPath();
        for (let n = 1; n <= S.nmax; n += Math.max(0.25, S.nmax / 300)) { const y = Y(Math.min(f.lf(n), ymax)); n === 1 ? ctx.moveTo(X(n), y) : ctx.lineTo(X(n), y); }
        ctx.stroke();
      });
      ctx.lineWidth = 1;
    }
    pintar();
  },
});

// ---------- 2. Más potencia, ¿cuánto más problema? ----------

/** Modelo simplificado de los apuntes: operaciones para factorizar un número de n cifras. */
export const costeRSA = (n) => 10 ** Math.sqrt(n * Math.log10(n));
/** Mayor n tal que la complejidad cabe en `ops` operaciones. */
export function nMaximo(id, ops) {
  if (id === 'n') return Math.floor(ops);
  if (id === 'n2') return Math.floor(Math.sqrt(ops));
  if (id === 'n3') return Math.floor(Math.cbrt(ops));
  if (id === '2n') return Math.floor(Math.log2(ops));
  if (id === 'rsa') { let n = 2; while (costeRSA(n + 1) <= ops) n++; return n; }
  throw new Error(id);
}
export const ROADRUNNER = 1.105e15;

addSims('escalabilidad', [{
  tab: 'Más potencia',
  title: 'Si compro una máquina más potente, ¿cuánto más problema resuelvo?',
  init(el, SIM) {
    const C = SIM.col();
    const S = { veces: 2, tiempo: 365 * 86400 };
    const TIEMPOS = [[1, '1 segundo'], [60, '1 minuto'], [3600, '1 hora'], [86400, '1 día'], [365 * 86400, '1 año']];
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Veces más potente', min: 0, max: 6, step: 0.1, value: Math.log10(2), fmt: (v) => `×${Math.round(10 ** v).toLocaleString('es')}` }, (v) => { S.veces = Math.round(10 ** v); pintar(); });
    SIM.select(row, 'Tiempo disponible', TIEMPOS.map(([s, t]) => [s, t]), (v) => { S.tiempo = +v; pintar(); }).value = String(S.tiempo);
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Tamaño máximo resoluble antes y después de mejorar la máquina');
    const ro = SIM.readout(el);
    SIM.note(el, 'La máquina de partida es el <b>Roadrunner</b> (1,105·10¹⁵ operaciones por segundo). Cada barra gris es el mayor tamaño que resuelve en el tiempo elegido; la de color, el que resuelve con la máquina mejorada. Con un algoritmo lineal, multiplicar la potencia multiplica el tamaño; con uno cuadrático, solo por la raíz; con el exponencial y con el de factorizar (RSA), apenas se mueve. Las barras se dibujan en proporción a la de partida de cada fila, cortadas en ×50 para que quepan (el número exacto va al lado).');
    function filas() {
      const base = ROADRUNNER * S.tiempo, mejor = base * S.veces;
      return [['n', 'O(n)'], ['n2', 'O(n²)'], ['n3', 'O(n³)'], ['rsa', 'Factorizar (RSA)'], ['2n', 'O(2ⁿ)']].map(([id, nom]) => ({ nom, a: nMaximo(id, base), b: nMaximo(id, mejor) }));
    }
    function pintar() {
      const rsa = filas()[3];
      ro.innerHTML = `<span>RSA: de <b data-rsa-a>${rsa.a}</b> a <b data-rsa-b>${rsa.b}</b> cifras</span><span>×${S.veces.toLocaleString('es')} de potencia</span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const fs = filas(), x0 = 130, bh = (h - 10) / fs.length;
      ctx.font = '13px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      fs.forEach((f, i) => {
        const y = 6 + i * bh, maxRatio = Math.max(...fs.map((g) => g.b / g.a)), esc = (w - x0 - 150) / Math.min(maxRatio, 50);
        const la = esc, lb = Math.min(f.b / f.a, 50) * esc;
        ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.fillText(f.nom, 8, y + bh / 2);
        ctx.fillStyle = C.c1; ctx.globalAlpha = 0.85; ctx.fillRect(x0, y + bh * 0.52, lb, bh * 0.3); ctx.globalAlpha = 1;
        ctx.fillStyle = C.line; ctx.fillRect(x0, y + bh * 0.16, la, bh * 0.3);
        ctx.fillStyle = C.ink; ctx.font = '12px system-ui, sans-serif';
        const pct = (f.b / f.a - 1) * 100;
        ctx.fillText(`${fmtN(f.a)} → ${fmtN(f.b)}  (${pct >= 1000 ? '×' + (f.b / f.a).toFixed(0) : '+' + pct.toFixed(pct < 10 ? 1 : 0).replace('.', ',') + ' %'})`, x0 + Math.max(la, lb) + 8, y + bh / 2);
        ctx.font = '13px system-ui, sans-serif';
      });
    }
    pintar();
  },
}]);

// ---------- 3. La media distribuida ----------

/** Pasos del modelo de los apuntes: m = n/K en paralelo y K para combinar. */
export const pasosDistribuido = (n, K) => Math.ceil(n / K) + K;

addSims('escalabilidad', [{
  tab: 'Media distribuida',
  title: 'Repartir una media entre K ordenadores',
  init(el, SIM) {
    const C = SIM.col();
    const S = { ln: 6, lk: 1 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Datos (n)', min: 3, max: 9, step: 0.5, value: S.ln, fmt: (v) => fmtN(Math.round(10 ** v)) }, (v) => { S.ln = v; S.lk = Math.min(S.lk, S.ln); kSl.max = String(S.ln); kSl.set(S.lk); pintar(); });
    const kSl = SIM.slider(row, { label: 'Ordenadores (K)', min: 0, max: 6, step: 0.1, value: S.lk, fmt: (v) => fmtN(Math.round(10 ** v)) }, (v) => { S.lk = v; pintar(); });
    const cv = SIM.canvas(el, 0.45, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Pasos de la media distribuida según el número de ordenadores');
    const ro = SIM.readout(el);
    SIM.note(el, 'Cada ordenador suma sus m = n/K datos <b>a la vez</b> que los demás (m pasos) y luego uno combina los K resultados (K pasos). La curva es el total, m + K, en escala logarítmica. Al principio, cada máquina más divide el trabajo; pasado el punto óptimo (K = √n, el punto rojo), las máquinas sobran y combinar sus resultados cuesta más de lo que ahorran.');
    const nK = () => [Math.round(10 ** S.ln), Math.max(1, Math.round(10 ** S.lk))];
    function pintar() {
      const [n, K] = nK(), p = pasosDistribuido(n, K);
      ro.innerHTML = `<span>m = n/K = <b>${fmtN(Math.ceil(n / K))}</b></span><span>Pasos <b data-pasos>${fmtN(p)}</b> (secuencial: ${fmtN(n)})</span><span>Aceleración <b data-acel>×${(n / p).toFixed(1).replace('.', ',')}</b></span><span>Óptimo K ≈ <b>${fmtN(Math.round(Math.sqrt(n)))}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const [n, K] = nK(), L = 52, B = h - 26, T = 12, R = w - 12, lmax = S.ln;
      const X = (lk) => L + (lk / lmax) * (R - L), Y = (lp) => B - (lp / lmax) * (B - T);
      ctx.strokeStyle = C.line; ctx.fillStyle = C.muted; ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let k = 0; k <= lmax; k++) { ctx.beginPath(); ctx.moveTo(L, Y(k)); ctx.lineTo(R, Y(k)); ctx.stroke(); ctx.fillText(`10^${k}`, L - 4, Y(k)); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (let k = 0; k <= lmax; k++) ctx.fillText(`K=10^${k}`, X(k), B + 6);
      ctx.strokeStyle = C.c1; ctx.lineWidth = 2.5; ctx.beginPath();
      for (let lk = 0; lk <= lmax + 1e-9; lk += lmax / 200) { const y = Y(Math.log10(pasosDistribuido(n, 10 ** lk))); lk === 0 ? ctx.moveTo(X(lk), y) : ctx.lineTo(X(lk), y); }
      ctx.stroke(); ctx.lineWidth = 1;
      const lo = Math.log10(Math.sqrt(n));
      ctx.fillStyle = C.bad; ctx.beginPath(); ctx.arc(X(lo), Y(Math.log10(pasosDistribuido(n, Math.sqrt(n)))), 5, 0, 7); ctx.fill();
      ctx.fillStyle = C.c2; ctx.beginPath(); ctx.arc(X(Math.log10(K)), Y(Math.log10(pasosDistribuido(n, K))), 7, 0, 7); ctx.fill();
    }
    pintar();
  },
}]);

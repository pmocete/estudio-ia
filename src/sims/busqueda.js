// Simuladores del tema 3 de MIA: búsqueda en una cuadrícula.
import { registerTopic } from './registro.js';
import { MAPAS, NOMBRES, parsearMapa, buscar, celda } from '../lib/viz/busqueda.ts';

const ALGS = ['anchura', 'profundidad', 'coste', 'voraz', 'aestrella'];
const fmt = (n) => n.toLocaleString('es-ES');

registerTopic({
  id: 'busqueda',
  simTab: 'Búsqueda en la cuadrícula',
  simTitle: 'Anchura, profundidad, coste uniforme, voraz y A*',
  initSim(el, SIM) {
    const S = { mapa: MAPAS[0].id, alg: 'aestrella', m: parsearMapa(MAPAS[0].texto), res: null, k: 0, timer: null };
    const C = SIM.col();

    const row1 = SIM.row(el);
    const selMapa = SIM.select(row1, 'Mapa', MAPAS.map((m) => [m.id, m.nombre]), (v) => {
      S.mapa = v;
      S.m = parsearMapa(MAPAS.find((m) => m.id === v).texto);
      recalcular();
    });
    const selAlg = SIM.select(row1, 'Algoritmo', ALGS.map((a) => [a, NOMBRES[a]]), (v) => {
      S.alg = v;
      recalcular();
    });
    selAlg.value = S.alg;
    selMapa.value = S.mapa;

    const row2 = SIM.row(el);
    SIM.button(row2, '1 paso', () => avanzar(1), 'pri');
    SIM.button(row2, '10 pasos', () => avanzar(10));
    const bAnim = SIM.button(row2, 'Animar', () => animar());
    SIM.button(row2, 'Hasta el final', () => { parar(); S.k = S.res.pasos.length; pintar(); });
    SIM.button(row2, 'Reiniciar', () => { parar(); S.k = 0; pintar(); });

    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');

    const cv = SIM.canvas(el, 11 / 21, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Cuadrícula de búsqueda: casillas expandidas, frontera y camino encontrado');
    cv.cv.style.cursor = 'pointer';
    cv.cv.addEventListener('click', (e) => {
      const [x, y] = cv.pos(e);
      const lado = cv.w / S.m.cols;
      const c = Math.floor(x / lado), f = Math.floor(y / lado);
      if (f < 0 || f >= S.m.filas || c < 0 || c >= S.m.cols) return;
      const i = f * S.m.cols + c;
      if (i === S.m.inicio || i === S.m.meta) return;
      S.m.muro[i] = !S.m.muro[i];
      recalcular();
    });

    const tw = document.createElement('div');
    tw.className = 'tblw';
    el.appendChild(tw);

    SIM.note(el, 'Haz clic en una casilla para poner o quitar un muro (la tabla se recalcula al momento). <b>Gris oscuro</b> = muro, <b>marrón</b> = barro (entrar cuesta 5), <b>azul</b> = expandida (más clara cuanto antes), <b>naranja</b> = en la frontera, <b>verde</b> = el camino encontrado. Compara cuántas casillas expande cada algoritmo antes de llegar a la meta.');

    function parar() {
      if (S.timer) { clearInterval(S.timer); S.timer = null; bAnim.textContent = 'Animar'; }
    }
    function avanzar(n) {
      parar();
      S.k = Math.min(S.res.pasos.length, S.k + n);
      pintar();
    }
    function animar() {
      if (S.timer) return parar();
      if (S.k >= S.res.pasos.length) S.k = 0;
      bAnim.textContent = 'Pausa';
      S.timer = setInterval(() => {
        S.k++;
        if (S.k >= S.res.pasos.length) parar();
        pintar();
      }, 40);
    }
    function recalcular() {
      parar();
      S.res = buscar(S.m, S.alg);
      S.k = 0;
      tabla();
      pintar();
    }
    function tabla() {
      const filas = ALGS.map((a) => {
        const r = buscar(S.m, a);
        const sel = a === S.alg ? ' style="font-weight:700"' : '';
        return `<tr${sel}><td>${NOMBRES[a]}</td><td>${fmt(r.expandidos)}</td><td>${r.camino ? r.camino.length - 1 : '—'}</td><td>${r.coste ?? '—'}</td></tr>`;
      }).join('');
      tw.innerHTML = `<table data-tabla-busqueda><thead><tr><th>Algoritmo</th><th>Expandidos</th><th>Longitud del camino</th><th>Coste</th></tr></thead><tbody>${filas}</tbody></table>`;
    }
    function pintar() {
      const fin = S.k >= S.res.pasos.length;
      const paso = S.res.pasos[S.k - 1];
      const camino = fin && S.res.camino;
      ro.innerHTML =
        `<span>Expandidos <b data-expandidos>${fmt(S.k)}</b></span>` +
        `<span>En la frontera <b>${paso ? paso.frontera.length : 1}</b></span>` +
        (fin
          ? camino
            ? `<span>Camino <b data-camino>${camino.length - 1} pasos, coste ${S.res.coste}</b></span>`
            : '<span><b data-camino style="color:var(--bad)">No hay camino</b></span>'
          : '<span>Estado <b>buscando…</b></span>');
      cv.redraw();
    }
    function dibujar(ctx, w) {
      const m = S.m, lado = w / m.cols;
      const orden = new Map();
      S.res.pasos.slice(0, S.k).forEach((p, j) => orden.set(p.expandido, j));
      const frontera = new Set(S.k === 0 ? [m.inicio] : S.res.pasos[S.k - 1].frontera);
      const camino = new Set(S.k >= S.res.pasos.length && S.res.camino ? S.res.camino : []);
      for (let i = 0; i < m.filas * m.cols; i++) {
        const [f, c] = celda(m, i);
        const x = c * lado, y = f * lado;
        let fill = C.bg;
        if (m.muro[i]) fill = C.muted;
        else if (m.coste[i] > 1) fill = 'rgba(150, 105, 60, 0.45)';
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, lado, lado);
        if (orden.has(i)) {
          ctx.globalAlpha = 0.85 - 0.55 * (orden.get(i) / Math.max(1, S.k));
          ctx.fillStyle = C.c1;
          ctx.fillRect(x + 1, y + 1, lado - 2, lado - 2);
          ctx.globalAlpha = 1;
        }
        if (frontera.has(i) && !orden.has(i)) {
          ctx.fillStyle = C.c2;
          ctx.fillRect(x + lado * 0.2, y + lado * 0.2, lado * 0.6, lado * 0.6);
        }
        if (camino.has(i)) {
          ctx.fillStyle = C.c3;
          ctx.beginPath();
          ctx.arc(x + lado / 2, y + lado / 2, lado * 0.3, 0, 7);
          ctx.fill();
        }
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x, y, lado, lado);
      }
      ctx.font = `700 ${Math.round(lado * 0.6)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const [i, t] of [[m.inicio, 'S'], [m.meta, 'G']]) {
        const [f, c] = celda(m, i);
        ctx.fillStyle = C.ink;
        ctx.fillText(t, c * lado + lado / 2, f * lado + lado / 2 + 1);
      }
    }

    recalcular();
  },
});

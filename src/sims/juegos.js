// Simuladores del tema 5 de MIA: minimax, poda alfa-beta y búsqueda de Monte Carlo en árboles.
import { registerTopic, addSims } from './registro.js';
import { crearNodo, iterar, masVisitada, ucb } from '../lib/viz/mcts.ts';
import { rng } from '../lib/viz/kmeans.ts';
import { VACIO, ganador, terminal, turno, libres, mover, valor, valoresJugadas, mejorJugada, nodosMinimax, nodosAlfaBeta } from '../lib/viz/tresenraya.ts';

const fmt = (n) => n.toLocaleString('es-ES');

registerTopic({
  id: 'juegos',
  simTab: 'Tres en raya',
  simTitle: 'Tres en raya contra minimax',
  initSim(el, SIM) {
    const S = { t: VACIO, yo: 'X', valores: false, espera: null };

    const row = SIM.row(el);
    SIM.select(row, 'Juegas con', [['X', 'X (empiezas tú)'], ['O', 'O (empieza la máquina)']], (v) => { S.yo = v; nueva(); });
    const cb = document.createElement('label');
    cb.className = 'ctrl ei-sim__check';
    cb.innerHTML = '<input type="checkbox"><span>Mostrar el valor minimax de cada jugada</span>';
    row.appendChild(cb);
    cb.querySelector('input').addEventListener('change', (e) => { S.valores = e.target.checked; pintar(); });
    SIM.button(row, 'Nueva partida', () => nueva(), 'pri');

    const tab = document.createElement('div');
    tab.className = 'ei-ter';
    tab.setAttribute('role', 'grid');
    tab.setAttribute('aria-label', 'Tablero de tres en raya');
    el.appendChild(tab);
    const celdas = Array.from({ length: 9 }, (_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.celda = String(i);
      b.addEventListener('click', () => jugar(i));
      tab.appendChild(b);
      return b;
    });

    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    SIM.note(el, 'La máquina juega con minimax completo: no puede perder. Activa los valores para ver, en cada casilla libre, qué pasaría si jugaras ahí y luego los dos jugarais perfecto: <b style="color:var(--good)">gana</b>, <b style="color:var(--mid)">empata</b> o <b style="color:var(--bad)">pierde</b> (siempre desde tu punto de vista). Fíjate en los nodos: alfa-beta llega a la misma decisión mirando muchos menos.');

    function nueva() {
      clearTimeout(S.espera);
      S.t = VACIO;
      pintar();
      if (S.yo === 'O') S.espera = setTimeout(maquina, 350);
    }
    function jugar(i) {
      if (terminal(S.t) || turno(S.t) !== S.yo || S.t[i] !== '.') return;
      S.t = mover(S.t, i);
      pintar();
      if (!terminal(S.t)) S.espera = setTimeout(maquina, 350);
    }
    function maquina() {
      const j = mejorJugada(S.t);
      if (j !== null) S.t = mover(S.t, j);
      pintar();
    }
    function pintar() {
      const fin = terminal(S.t);
      const mio = turno(S.t) === S.yo && !fin;
      const vals = mio ? valoresJugadas(S.t) : new Map();
      const signo = S.yo === 'X' ? 1 : -1;
      celdas.forEach((b, i) => {
        const f = S.t[i];
        b.textContent = f === '.' ? '' : f;
        b.dataset.ficha = f;
        b.disabled = !mio || f !== '.';
        delete b.dataset.para;
        b.removeAttribute('data-valor');
        if (vals.has(i)) {
          const v = vals.get(i) * signo;
          b.dataset.valor = String(vals.get(i));
          if (S.valores) {
            b.dataset.para = v > 0 ? 'gana' : v < 0 ? 'pierde' : 'empate';
            b.textContent = v > 0 ? 'gana' : v < 0 ? 'pierde' : 'empata';
          }
        }
        b.setAttribute('aria-label', `Casilla ${i + 1}: ${f === '.' ? 'libre' : f}${b.dataset.para ? ', ' + b.dataset.para : ''}`);
      });
      const g = ganador(S.t);
      const v = valor(S.t) * signo;
      let estado;
      if (fin) estado = g ? (g === S.yo ? '¡Has ganado!' : 'Gana la máquina') : 'Empate';
      else estado = mio ? 'Te toca' : 'Piensa la máquina…';
      ro.innerHTML =
        `<span>Estado <b data-resultado="${fin ? (g ? (g === S.yo ? 'gana' : 'pierde') : 'empate') : ''}">${estado}</b></span>` +
        `<span>Valor de la posición para ti <b data-valor-posicion>${v > 0 ? '+1 (ganas)' : v < 0 ? '−1 (pierdes)' : '0 (empate)'}</b></span>` +
        (fin ? '' :
          `<span>Nodos minimax <b data-nodos-minimax>${fmt(nodosMinimax(S.t))}</b></span>` +
          `<span>Nodos alfa-beta <b data-nodos-ab>${fmt(nodosAlfaBeta(S.t))}</b></span>`);
    }
    nueva();
  },
});

// ---------- Poda alfa-beta paso a paso en un árbol de dos niveles ----------

const ARBOLES = {
  libro: { nombre: 'Ejemplo del libro (AIMA)', hojas: [[3, 12, 8], [2, 4, 6], [14, 5, 2]] },
  bueno: { nombre: 'Orden perfecto', hojas: [[3, 12, 8], [2, 4, 6], [2, 5, 14]] },
  malo: { nombre: 'Peor orden', hojas: [[2, 4, 6], [8, 12, 3], [14, 5, 2]] },
};

/** Recorre MAX → 3 MIN → 3 hojas con poda alfa-beta y guarda una foto del estado tras cada evento. */
function traza(hojas, poda) {
  const fotos = [];
  const st = { visitadas: [], podadas: [], minVal: [null, null, null], ab: { raiz: [-Infinity, Infinity], min: [null, null, null] }, raiz: null, activo: null, msg: '' };
  // Copia profunda que conserva ±∞ (JSON los convertiría en null).
  const aTexto = (k, v) => (v === Infinity ? '∞' : v === -Infinity ? '-∞' : v);
  const deTexto = (k, v) => (v === '∞' ? Infinity : v === '-∞' ? -Infinity : v);
  const fotoSegura = (msg) => fotos.push({ ...JSON.parse(JSON.stringify(st, aTexto), deTexto), msg });
  let alfa = -Infinity;
  const beta0 = Infinity;
  st.raiz = -Infinity;
  fotoSegura('La raíz es MAX: empieza con α = −∞ y β = +∞.');
  for (let m = 0; m < 3; m++) {
    let beta = beta0;
    let v = Infinity;
    st.activo = m;
    st.ab.min[m] = [alfa, beta];
    fotoSegura(`Baja al nodo MIN ${'ABC'[m]} con α = ${fmtInf(alfa)} y β = ${fmtInf(beta)}.`);
    for (let h = 0; h < 3; h++) {
      const x = hojas[m][h];
      st.visitadas.push([m, h]);
      v = Math.min(v, x);
      beta = Math.min(beta, v);
      st.minVal[m] = v;
      st.ab.min[m] = [alfa, beta];
      if (poda && v <= alfa && h < 2) {
        for (let r = h + 1; r < 3; r++) st.podadas.push([m, r]);
        fotoSegura(`Hoja ${x}: ${'ABC'[m]} vale como mucho ${v}, y MAX ya tiene garantizado ${fmtInf(alfa)}. Como ${v} ≤ α, el resto de hijos de ${'ABC'[m]} no puede cambiar la decisión: se podan.`);
        break;
      }
      fotoSegura(`Hoja ${x}: ${'ABC'[m]} (MIN) se queda con el mínimo visto, ${v}${poda ? `; su β pasa a ${fmtInf(beta)}` : ''}.`);
    }
    if (v > st.raiz) st.raiz = v;
    alfa = Math.max(alfa, v);
    st.ab.raiz = [alfa, Infinity];
    st.activo = null;
    fotoSegura(`${'ABC'[m]} devuelve ${v}. La raíz (MAX) se queda con el máximo visto, ${st.raiz}${poda ? `, y su α pasa a ${fmtInf(alfa)}` : ''}.`);
  }
  fotoSegura(`Fin: el valor minimax de la raíz es ${st.raiz}. ${poda ? `Se han mirado ${st.visitadas.length} de las 9 hojas.` : 'Sin poda se miran las 9 hojas.'}`);
  return fotos;
}
const fmtInf = (x) => (x === Infinity ? '+∞' : x === -Infinity ? '−∞' : String(x));

addSims('juegos', [{
  tab: 'Poda alfa-beta',
  title: 'Poda alfa-beta paso a paso',
  init(el, SIM) {
    const C = SIM.col();
    const S = { arbol: 'libro', poda: true, fotos: [], k: 0 };
    const row = SIM.row(el);
    SIM.select(row, 'Árbol', Object.entries(ARBOLES).map(([k, a]) => [k, a.nombre]), (v) => { S.arbol = v; recalcular(); });
    SIM.select(row, 'Algoritmo', [['ab', 'Alfa-beta'], ['mm', 'Minimax sin poda']], (v) => { S.poda = v === 'ab'; recalcular(); });
    const row2 = SIM.row(el);
    SIM.button(row2, '1 paso', () => { S.k = Math.min(S.fotos.length - 1, S.k + 1); pintar(); }, 'pri');
    SIM.button(row2, 'Hasta el final', () => { S.k = S.fotos.length - 1; pintar(); });
    SIM.button(row2, 'Reiniciar', () => { S.k = 0; pintar(); });
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    const cv = SIM.canvas(el, 0.5, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Árbol de juego con un nodo MAX, tres nodos MIN y nueve hojas');
    const msg = SIM.note(el, '');
    SIM.note(el, 'Triángulo hacia arriba = MAX, hacia abajo = MIN. Las hojas tachadas son las podadas: alfa-beta no las mira y aun así da el mismo valor. Compara los tres árboles: el orden en que se generan los hijos decide cuánto se poda.');

    function recalcular() { S.fotos = traza(ARBOLES[S.arbol].hojas, S.poda); S.k = 0; pintar(); }
    function pintar() {
      const f = S.fotos[S.k];
      const fin = S.k === S.fotos.length - 1;
      ro.innerHTML =
        `<span>Paso <b>${S.k} / ${S.fotos.length - 1}</b></span>` +
        `<span>Hojas vistas <b data-hojas>${f.visitadas.length} de 9</b></span>` +
        `<span>Valor de la raíz <b data-raiz>${fin ? f.raiz : f.raiz === -Infinity ? '—' : '≥ ' + f.raiz}</b></span>`;
      msg.textContent = f.msg;
      cv.redraw();
    }
    function tri(ctx, x, y, r, arriba, relleno, borde) {
      ctx.beginPath();
      if (arriba) { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); }
      else { ctx.moveTo(x, y + r); ctx.lineTo(x + r, y - r * 0.8); ctx.lineTo(x - r, y - r * 0.8); }
      ctx.closePath();
      ctx.fillStyle = relleno; ctx.fill();
      ctx.strokeStyle = borde; ctx.lineWidth = 2; ctx.stroke();
    }
    function dibujar(ctx, w, h) {
      const f = S.fotos[S.k];
      const hojas = ARBOLES[S.arbol].hojas;
      const yR = h * 0.14, yM = h * 0.45, yH = h * 0.8;
      const xR = w / 2;
      const xM = [w / 6, w / 2, (5 * w) / 6];
      const xH = (m, i) => xM[m] + (i - 1) * Math.min(w / 10, 56);
      const visto = (m, i) => f.visitadas.some(([a, b]) => a === m && b === i);
      const podada = (m, i) => f.podadas.some(([a, b]) => a === m && b === i);
      const r = Math.max(12, Math.min(22, w / 32));
      ctx.lineWidth = 1.5;
      for (let m = 0; m < 3; m++) {
        ctx.strokeStyle = C.line;
        ctx.beginPath(); ctx.moveTo(xR, yR); ctx.lineTo(xM[m], yM); ctx.stroke();
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = podada(m, i) ? C.bad : visto(m, i) ? C.c1 : C.line;
          ctx.setLineDash(podada(m, i) ? [4, 4] : []);
          ctx.beginPath(); ctx.moveTo(xM[m], yM); ctx.lineTo(xH(m, i), yH); ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // raíz
      tri(ctx, xR, yR, r, true, C.bg, C.c2);
      ctx.fillStyle = C.ink;
      ctx.font = `700 ${Math.round(r * 0.75)}px system-ui, sans-serif`;
      ctx.fillText(f.raiz === -Infinity ? '?' : f.raiz, xR, yR + 3);
      ctx.font = `13px system-ui, sans-serif`;
      ctx.fillStyle = C.muted;
      if (S.poda) ctx.fillText(`α=${fmtInf(f.ab.raiz[0])}`, xR + r + 34, yR);
      ctx.fillText('MAX', xR - r - 22, yR);
      // MIN
      for (let m = 0; m < 3; m++) {
        tri(ctx, xM[m], yM, r, false, f.activo === m ? C.mist : C.bg, C.c1);
        ctx.fillStyle = C.ink;
        ctx.font = `700 ${Math.round(r * 0.7)}px system-ui, sans-serif`;
        const podado = f.podadas.some(([a]) => a === m);
        ctx.fillText(f.minVal[m] == null ? '?' : (podado ? '≤' : '') + f.minVal[m], xM[m], yM - 3);
        ctx.font = `13px system-ui, sans-serif`;
        ctx.fillStyle = C.muted;
        ctx.fillText('ABC'[m], xM[m] - r - 10, yM - r);
        if (S.poda && f.ab.min[m]) ctx.fillText(`α=${fmtInf(f.ab.min[m][0])} β=${fmtInf(f.ab.min[m][1])}`, xM[m], yM + r + 12);
        // hojas
        for (let i = 0; i < 3; i++) {
          const x = xH(m, i);
          const pod = podada(m, i);
          ctx.fillStyle = visto(m, i) ? C.c1 : C.bg;
          ctx.strokeStyle = pod ? C.bad : C.line;
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.rect(x - r * 0.8, yH - r * 0.7, r * 1.6, r * 1.4); ctx.fill(); ctx.stroke();
          ctx.fillStyle = visto(m, i) ? '#fff' : pod ? C.muted : C.ink;
          ctx.font = `600 ${Math.round(r * 0.7)}px system-ui, sans-serif`;
          ctx.fillText(hojas[m][i], x, yH + 1);
          if (pod) {
            ctx.strokeStyle = C.bad; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(x - r * 0.8, yH + r * 0.7); ctx.lineTo(x + r * 0.8, yH - r * 0.7); ctx.stroke();
          }
        }
      }
    }
    recalcular();
  },
}]);


// ---------- Búsqueda de Monte Carlo en árboles ----------

export const POSICIONES_MCTS = {
  vacio: { nombre: 'Tablero vacío (juega X)', t: '.........' },
  tapar: { nombre: 'O tiene que tapar', t: 'XX..O....' },
  ganar: { nombre: 'X puede ganar… o tapar', t: 'XX.OO....' },
};

addSims('juegos', [{
  tab: 'Monte Carlo',
  title: 'MCTS iteración a iteración',
  init(el, SIM) {
    const C = SIM.col();
    const S = { pos: 'vacio', c: 1.41, raiz: null, r: null, iter: 0, traza: null };
    const row = SIM.row(el);
    SIM.select(row, 'Posición', Object.entries(POSICIONES_MCTS).map(([k, p]) => [k, p.nombre]), (v) => { S.pos = v; reiniciar(); });
    SIM.slider(row, { label: 'Constante c de UCB1', min: 0, max: 3, step: 0.01, value: S.c, fmt: (v) => v.toFixed(2).replace('.', ',') }, (v) => { S.c = v; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, '1 iteración', () => correr(1), 'pri');
    SIM.button(row2, '+10', () => correr(10));
    SIM.button(row2, '+100', () => correr(100));
    SIM.button(row2, '+1000', () => correr(1000));
    SIM.button(row2, 'Reiniciar', () => reiniciar());
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    const cv = SIM.canvas(el, 0.62, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Tablero con las estadísticas de MCTS de cada jugada posible y la última partida simulada');
    const fases = document.createElement('ol');
    fases.style.cssText = 'margin:8px 0 4px;padding-left:1.4em;line-height:1.5';
    el.appendChild(fases);
    SIM.note(el, 'Cada casilla libre del tablero de la izquierda es una jugada de la raíz: <b>N</b> es cuántas veces se ha visitado, el porcentaje es lo que ha ganado quien la juega y <b>UCB1</b> el valor con el que la fase de selección la compara con las demás (con la <i>c</i> actual). Cuanto más oscura, más visitada. Prueba <i>c</i> = 0: solo explota y se queda con lo primero que le fue bien; con <i>c</i> grande reparte las visitas casi por igual. La jugada que se elige al final es la <b>más visitada</b>, no la de mayor porcentaje.');

    function reiniciar() { S.raiz = crearNodo(POSICIONES_MCTS[S.pos].t); S.r = rng(1); S.iter = 0; S.traza = null; pintar(); }
    function correr(k) { for (let i = 0; i < k; i++) S.traza = iterar(S.raiz, S.c, S.r); S.iter += k; pintar(); }
    const quien = (t0, i) => {                    // ficha que juega la i-ésima jugada desde t0
      const x = [...t0].filter((ch) => ch === 'X').length, o = [...t0].filter((ch) => ch === 'O').length;
      return ((x === o ? 0 : 1) + i) % 2 === 0 ? 'X' : 'O';
    };
    function pintar() {
      const mejor = masVisitada(S.raiz);
      ro.innerHTML =
        `<span>Iteraciones <b data-iter>${S.iter.toLocaleString('es-ES')}</b></span>` +
        `<span>Juega <b>${turno(S.raiz.t)}</b></span>` +
        `<span>Jugada elegida (más visitada) <b data-mejor>${mejor === null ? '—' : 'casilla ' + mejor}</b></span>`;
      const tr = S.traza;
      if (!tr) {
        fases.innerHTML = '<li>Pulsa <b>1 iteración</b> para ver las cuatro fases de una en una.</li>';
      } else {
        const t0 = S.raiz.t;
        const sel = tr.camino.length ? tr.camino.map((j, i) => `${quien(t0, i)} en ${j}`).join(' → ') : 'nada que seleccionar: la raíz aún tiene jugadas sin probar';
        const exp = tr.expandida === null ? 'no hay jugadas nuevas: el nodo es un final de partida' : `se añade ${quien(t0, tr.camino.length)} en ${tr.expandida}`;
        const base = tr.camino.length + (tr.expandida === null ? 0 : 1);
        const sim = tr.simulacion.length ? tr.simulacion.map((j, i) => `${quien(t0, base + i)} en ${j}`).join(', ') : 'la partida ya había terminado';
        const res = tr.resultado ? `gana ${tr.resultado}` : 'empate';
        fases.innerHTML =
          `<li><b>Selección</b> (por UCB1): ${sel}.</li>` +
          `<li><b>Expansión:</b> ${exp}.</li>` +
          `<li><b>Simulación</b> al azar: ${sim}. Resultado: <b>${res}</b>.</li>` +
          `<li><b>Retropropagación:</b> cada nodo del camino suma una visita y ${tr.resultado ? `1 punto si su jugada la hizo ${tr.resultado}, 0 si no` : 'medio punto'}.</li>` +
          `<li style="list-style:none;margin-left:-1.4em;color:var(--muted)">En el tablero de la derecha, el número de cada ficha es el orden en que se jugó: <span style="color:${C.good}">verde</span>, selección; <span style="color:${C.mid}">naranja</span>, expansión; el resto, simulación.</li>`;
      }
      cv.redraw();
    }
    function tablero(ctx, x0, y0, lado, t, celda) {
      const l = lado / 3;
      for (let i = 0; i < 9; i++) {
        const x = x0 + (i % 3) * l, y = y0 + Math.floor(i / 3) * l;
        celda(i, x, y, l);
      }
      ctx.strokeStyle = C.line; ctx.lineWidth = 2;
      for (let k = 1; k < 3; k++) {
        ctx.beginPath(); ctx.moveTo(x0 + k * l, y0); ctx.lineTo(x0 + k * l, y0 + lado); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x0, y0 + k * l); ctx.lineTo(x0 + lado, y0 + k * l); ctx.stroke();
      }
    }
    function ficha(ctx, ch, x, y, l, alfa = 1) {
      ctx.globalAlpha = alfa;
      ctx.fillStyle = ch === 'X' ? C.c1 : C.c2;
      ctx.font = `600 ${Math.round(l * 0.55)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(ch, x + l / 2, y + l / 2);
      ctx.globalAlpha = 1;
    }
    function dibujar(ctx, w, h) {
      const raiz = S.raiz;
      const lado = Math.min(h * 0.86, w * 0.56);
      const x0 = w * 0.02, y0 = (h - lado) / 2 + h * 0.03;
      const hijos = new Map(raiz.hijos.map((hj) => [hj.jugada, hj]));
      const maxN = Math.max(1, ...raiz.hijos.map((hj) => hj.n));
      const mejor = masVisitada(raiz);
      ctx.fillStyle = C.ink; ctx.font = `600 ${Math.round(Math.max(11, w / 55))}px system-ui, sans-serif`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('Jugadas de la raíz', x0, y0 - 8);
      tablero(ctx, x0, y0, lado, raiz.t, (i, x, y, l) => {
        if (raiz.t[i] !== '.') { ficha(ctx, raiz.t[i], x, y, l); return; }
        const hj = hijos.get(i);
        if (!hj) {
          ctx.fillStyle = C.mid; ctx.font = `${Math.round(l * 0.13)}px system-ui, sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(`${i} · sin probar`, x + l / 2, y + l / 2);
          return;
        }
        ctx.globalAlpha = 0.12 + 0.6 * (hj.n / maxN);
        ctx.fillStyle = C.c1; ctx.fillRect(x + 2, y + 2, l - 4, l - 4);
        ctx.globalAlpha = 1;
        if (i === mejor) { ctx.strokeStyle = C.good; ctx.lineWidth = 3; ctx.strokeRect(x + 3, y + 3, l - 6, l - 6); }
        ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const f = Math.round(l * 0.13);
        ctx.font = `${f}px system-ui, sans-serif`;
        ctx.fillText(`casilla ${i}`, x + l / 2, y + l * 0.2);
        ctx.font = `600 ${Math.round(f * 1.25)}px system-ui, sans-serif`;
        ctx.fillText(`N ${hj.n}`, x + l / 2, y + l * 0.42);
        ctx.font = `${f}px system-ui, sans-serif`;
        ctx.fillText(`${Math.round((100 * hj.v) / hj.n)} %`, x + l / 2, y + l * 0.62);
        ctx.fillText(`UCB1 ${ucb(hj.v, hj.n, raiz.n, S.c).toFixed(2).replace('.', ',')}`, x + l / 2, y + l * 0.8);
      });
      // última partida simulada
      const tr = S.traza;
      const lado2 = Math.min(lado * 0.6, w - x0 - lado - w * 0.08);
      const x1 = w - lado2 - w * 0.02, y1 = y0 + (lado - lado2) / 2;
      ctx.fillStyle = C.ink; ctx.font = `600 ${Math.round(Math.max(11, w / 55))}px system-ui, sans-serif`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('Última partida simulada', x1, y1 - 8);
      const t0 = raiz.t;
      const fin = tr ? tr.final : t0;
      const orden = tr ? [...tr.camino, ...(tr.expandida === null ? [] : [tr.expandida]), ...tr.simulacion] : [];
      tablero(ctx, x1, y1, lado2, fin, (i, x, y, l) => {
        if (fin[i] === '.') return;
        const k = orden.indexOf(i);
        ficha(ctx, fin[i], x, y, l, t0[i] !== '.' ? 1 : 0.75);
        if (k >= 0) {
          ctx.fillStyle = k < tr.camino.length ? C.good : k === tr.camino.length && tr.expandida !== null ? C.mid : C.ink;
          ctx.font = `600 ${Math.round(l * 0.2)}px system-ui, sans-serif`;
          ctx.textAlign = 'right'; ctx.textBaseline = 'top';
          ctx.fillText(String(k + 1), x + l - 4, y + 3);
        }
      });
      if (tr) {
        ctx.fillStyle = C.ink; ctx.font = `${Math.round(Math.max(11, w / 60))}px system-ui, sans-serif`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(tr.resultado ? `Gana ${tr.resultado}` : 'Empate', x1, y1 + lado2 + 8);
      }
    }
    reiniciar();
  },
}]);

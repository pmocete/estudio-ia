// Simuladores del tema 5 de MIA: minimax y poda alfa-beta.
import { registerTopic, addSims } from './registro.js';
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

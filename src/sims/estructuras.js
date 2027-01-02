// Simuladores del tema 2 de MIA: grafos, árboles, colas, montículos y complejidad.
import { registerTopic, addSims } from './registro.js';

const fmt = (x, d = 0) => x.toLocaleString('es-ES', { maximumFractionDigits: d });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- Grafo: matriz y lista de adyacencia ----------

const NODOS = ['A', 'B', 'C', 'D', 'E'];

registerTopic({
  id: 'estructuras',
  simTab: 'Matriz y lista',
  simTitle: 'Un grafo, dos formas de guardarlo',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { dirigido: false, aristas: new Set(['A>B', 'A>C', 'B>C', 'C>D', 'D>E']), sel: null };
    const row = SIM.row(el);
    const cb = document.createElement('label');
    cb.className = 'ctrl ei-sim__check';
    cb.innerHTML = '<input type="checkbox"><span>Grafo dirigido</span>';
    row.appendChild(cb);
    cb.querySelector('input').addEventListener('change', (e) => { S.dirigido = e.target.checked; pintar(); });
    SIM.button(row, 'Sin aristas', () => { S.aristas.clear(); S.sel = null; pintar(); });
    SIM.button(row, 'Todas', () => { for (const a of NODOS) for (const b of NODOS) if (a < b) S.aristas.add(a + '>' + b); pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.55, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.style.cursor = 'pointer';
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Grafo de cinco nodos; haz clic en dos nodos para poner o quitar la arista');
    const tw = document.createElement('div');
    tw.className = 'tblw ei-sim__dos';
    el.appendChild(tw);
    SIM.note(el, 'Haz clic en un nodo y luego en otro para poner o quitar la arista entre ellos (en un grafo dirigido, del primero al segundo). La matriz siempre ocupa n × n = 25 casillas, haya pocas aristas o muchas; la lista solo guarda las que hay. Fíjate en que, sin dirección, la matriz es simétrica y cada arista aparece dos veces en la lista.');

    const pos = (i, w, h) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / NODOS.length;
      const r = Math.min(w, h) * 0.38;
      return [w / 2 + r * Math.cos(a), h / 2 + r * Math.sin(a)];
    };
    const hay = (a, b) => S.aristas.has(a + '>' + b) || (!S.dirigido && S.aristas.has(b + '>' + a));
    cv.cv.addEventListener('click', (e) => {
      const [x, y] = cv.pos(e);
      const i = NODOS.findIndex((_, k) => { const [px, py] = pos(k, cv.w, cv.h); return Math.hypot(px - x, py - y) < 26; });
      if (i < 0) { S.sel = null; pintar(); return; }
      const n = NODOS[i];
      if (S.sel === null) S.sel = n;
      else if (S.sel === n) S.sel = null;
      else {
        const k = S.sel + '>' + n, k2 = n + '>' + S.sel;
        if (S.dirigido) S.aristas.has(k) ? S.aristas.delete(k) : S.aristas.add(k);
        else if (S.aristas.has(k) || S.aristas.has(k2)) { S.aristas.delete(k); S.aristas.delete(k2); }
        else S.aristas.add(k);
        S.sel = null;
      }
      pintar();
    });

    function pintar() {
      const m = NODOS.map((a) => NODOS.map((b) => (hay(a, b) ? 1 : 0)));
      const unos = m.flat().reduce((s, v) => s + v, 0);
      const filas = NODOS.map((a, i) => `<tr><th>${a}</th>${m[i].map((v) => `<td${v ? ' style="font-weight:700;color:var(--sig)"' : ''}>${v}</td>`).join('')}</tr>`).join('');
      const lista = NODOS.map((a, i) => `<div><code>"${a}": [${NODOS.filter((_, j) => m[i][j]).map((b) => `"${b}"`).join(', ')}]</code></div>`).join('');
      tw.innerHTML = `<div><b>Matriz de adyacencia</b><table data-matriz><thead><tr><th></th>${NODOS.map((n) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${filas}</tbody></table></div><div><b>Lista de adyacencia</b>${lista}</div>`;
      const nAristas = S.dirigido ? S.aristas.size : new Set([...S.aristas].map((k) => k.split('>').sort().join())).size;
      ro.innerHTML = `<span>Aristas <b data-aristas>${nAristas}</b></span><span>Casillas de la matriz <b>25</b> (con un 1: ${unos})</span><span>Entradas de la lista <b data-entradas>${unos}</b></span>` + (S.sel ? `<span>Elegido <b>${S.sel}</b>: ahora haz clic en otro nodo</span>` : '');
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      ctx.lineWidth = 2.5;
      for (const k of S.aristas) {
        const [a, b] = k.split('>');
        const [x1, y1] = pos(NODOS.indexOf(a), w, h), [x2, y2] = pos(NODOS.indexOf(b), w, h);
        ctx.strokeStyle = C.c1;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        if (S.dirigido) {
          const ang = Math.atan2(y2 - y1, x2 - x1), ex = x2 - 24 * Math.cos(ang), ey = y2 - 24 * Math.sin(ang);
          ctx.fillStyle = C.c1;
          ctx.beginPath(); ctx.moveTo(ex, ey);
          ctx.lineTo(ex - 12 * Math.cos(ang - 0.4), ey - 12 * Math.sin(ang - 0.4));
          ctx.lineTo(ex - 12 * Math.cos(ang + 0.4), ey - 12 * Math.sin(ang + 0.4));
          ctx.fill();
        }
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 17px system-ui, sans-serif';
      NODOS.forEach((n, i) => {
        const [x, y] = pos(i, w, h);
        ctx.fillStyle = S.sel === n ? C.c2 : C.bg;
        ctx.strokeStyle = S.sel === n ? C.c2 : C.ink;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = S.sel === n ? '#fff' : C.ink;
        ctx.fillText(n, x, y + 1);
      });
    }
    pintar();
  },
});

// ---------- Árbol binario de búsqueda ----------

function insertarABB(raiz, v) {
  if (!raiz) return { v, i: null, d: null };
  let n = raiz;
  for (;;) {
    if (v === n.v) return raiz;
    const lado = v < n.v ? 'i' : 'd';
    if (!n[lado]) { n[lado] = { v, i: null, d: null }; return raiz; }
    n = n[lado];
  }
}
const altura = (n) => (n ? 1 + Math.max(altura(n.i), altura(n.d)) : 0);
const tamano = (n) => (n ? 1 + tamano(n.i) + tamano(n.d) : 0);

// ---------- Montículo de mínimos ----------

function subir(h, i, camino) {
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (h[p] <= h[i]) break;
    [h[p], h[i]] = [h[i], h[p]]; camino.push(p); i = p;
  }
}
function bajar(h, i, camino) {
  for (;;) {
    const a = 2 * i + 1, b = 2 * i + 2;
    let m = i;
    if (a < h.length && h[a] < h[m]) m = a;
    if (b < h.length && h[b] < h[m]) m = b;
    if (m === i) break;
    [h[m], h[i]] = [h[i], h[m]]; camino.push(m); i = m;
  }
}

addSims('estructuras', [
  {
    tab: 'Árbol binario de búsqueda',
    title: 'Árbol binario de búsqueda: el orden de inserción decide la altura',
    init(el, SIM) {
      const C = SIM.col();
      const S = { raiz: null, camino: [], buscado: null, encontrado: false, buscar: 50 };
      const row = SIM.row(el);
      SIM.button(row, 'Insertar uno al azar', () => { insertarAzar(1); }, 'pri');
      SIM.button(row, '15 al azar', () => { S.raiz = null; insertarAzar(15); });
      SIM.button(row, '1 a 15 en orden', () => { S.raiz = null; for (let v = 1; v <= 15; v++) S.raiz = insertarABB(S.raiz, v); limpiar(); });
      SIM.button(row, 'Vaciar', () => { S.raiz = null; limpiar(); });
      const row2 = SIM.row(el);
      SIM.slider(row2, { label: 'Valor que buscar', min: 1, max: 99, value: S.buscar }, (v) => { S.buscar = v; });
      SIM.button(row2, 'Buscar', () => buscar());
      const ro = SIM.readout(el);
      ro.setAttribute('aria-live', 'polite');
      const cv = SIM.canvas(el, 0.55, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Árbol binario de búsqueda');
      SIM.note(el, 'Cada valor nuevo baja desde la raíz: a la izquierda si es menor, a la derecha si es mayor, hasta encontrar un hueco. Con valores al azar el árbol queda razonablemente equilibrado: su altura crece de forma logarítmica (algo más que log₂ n, pero muy lejos de n). Inserta del 1 al 15 en orden: cada valor es mayor que todos los anteriores, así que el árbol degenera en una lista de altura 15, y buscar cuesta lo mismo que recorrerla.');

      function insertarAzar(k) {
        for (let j = 0; j < k && tamano(S.raiz) < 40; j++) {
          let v;
          do v = 1 + Math.floor(Math.random() * 99); while (buscarNodo(v));
          S.raiz = insertarABB(S.raiz, v);
        }
        limpiar();
      }
      function buscarNodo(v) { let n = S.raiz; while (n && n.v !== v) n = v < n.v ? n.i : n.d; return n; }
      function limpiar() { S.camino = []; S.buscado = null; pintar(); }
      function buscar() {
        S.camino = []; S.buscado = S.buscar;
        let n = S.raiz;
        while (n) { S.camino.push(n.v); if (n.v === S.buscar) break; n = S.buscar < n.v ? n.i : n.d; }
        S.encontrado = !!n;
        pintar();
      }
      function pintar() {
        const nn = tamano(S.raiz), h = altura(S.raiz);
        ro.innerHTML = `<span>Nodos <b data-nodos>${nn}</b></span><span>Altura <b data-altura>${h}</b></span><span>Mínima posible <b>${nn ? Math.ceil(Math.log2(nn + 1)) : 0}</b></span>` +
          (S.buscado !== null ? `<span>Buscar ${S.buscado}: <b data-comparaciones>${S.camino.length} comparaciones</b>, ${S.encontrado ? 'encontrado' : 'no está'}</span>` : '');
        cv.redraw();
      }
      function dibujar(ctx, w, h) {
        if (!S.raiz) {
          ctx.fillStyle = C.muted; ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('Árbol vacío: inserta algún valor', w / 2, h / 2); return;
        }
        const orden = [];
        (function rec(n, d) { if (!n) return; rec(n.i, d + 1); orden.push([n, d]); rec(n.d, d + 1); })(S.raiz, 0);
        const H = altura(S.raiz);
        const x = new Map(orden.map(([n], k) => [n, ((k + 0.5) / orden.length) * w]));
        const y = (d) => 22 + (d / Math.max(1, H - 1)) * (h - 44);
        const r = Math.max(9, Math.min(16, w / orden.length / 2.4));
        const enCamino = new Set(S.camino);
        (function lineas(n, d) {
          for (const c of [n.i, n.d]) if (c) {
            ctx.strokeStyle = enCamino.has(n.v) && enCamino.has(c.v) ? C.c2 : C.line;
            ctx.lineWidth = enCamino.has(n.v) && enCamino.has(c.v) ? 3 : 1.5;
            ctx.beginPath(); ctx.moveTo(x.get(n), y(d)); ctx.lineTo(x.get(c), y(d + 1)); ctx.stroke();
            lineas(c, d + 1);
          }
        })(S.raiz, 0);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `600 ${Math.round(r * 0.9)}px system-ui, sans-serif`;
        for (const [n, d] of orden) {
          const objetivo = S.encontrado && n.v === S.buscado;
          ctx.fillStyle = objetivo ? C.good : enCamino.has(n.v) ? C.c2 : C.bg;
          ctx.strokeStyle = enCamino.has(n.v) ? C.c2 : C.c1;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x.get(n), y(d), r, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = enCamino.has(n.v) ? '#fff' : C.ink;
          ctx.fillText(n.v, x.get(n), y(d) + 1);
        }
      }
      insertarAzar(10);
    },
  },
  {
    tab: 'Cola y pila',
    title: 'Cola (FIFO) frente a pila (LIFO)',
    init(el, SIM) {
      const C = SIM.col();
      const S = { cola: [], pila: [], sig: 0, salidaCola: [], salidaPila: [], ultimo: null };
      const row = SIM.row(el);
      SIM.button(row, 'Meter el siguiente', () => meter(), 'pri');
      SIM.button(row, 'Sacar', () => sacar());
      SIM.button(row, 'Reiniciar', () => { Object.assign(S, { cola: [], pila: [], sig: 0, salidaCola: [], salidaPila: [], ultimo: null }); pintar(); });
      const ro = SIM.readout(el);
      ro.setAttribute('aria-live', 'polite');
      const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Una cola y una pila con los mismos elementos');
      SIM.note(el, 'Los mismos elementos entran a la vez en una cola y en una pila. Al sacar, la <b>cola</b> devuelve el que lleva más tiempo dentro (como la fila del súper) y la <b>pila</b> el último que entró (como una pila de platos). La búsqueda en anchura usa una cola y la de profundidad una pila: por eso una explora por capas y la otra se mete hasta el fondo.');
      const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      function meter() {
        if (S.cola.length >= 10) return;
        const x = LETRAS[S.sig++ % 26];
        S.cola.push(x); S.pila.push(x); S.ultimo = null; pintar();
      }
      function sacar() {
        if (!S.cola.length) return;
        const a = S.cola.shift(), b = S.pila.pop();
        S.salidaCola.push(a); S.salidaPila.push(b); S.ultimo = [a, b]; pintar();
      }
      function pintar() {
        ro.innerHTML = `<span>Han salido de la cola <b data-salida-cola>${S.salidaCola.join(' ') || '—'}</b></span><span>Han salido de la pila <b data-salida-pila>${S.salidaPila.join(' ') || '—'}</b></span>`;
        cv.redraw();
      }
      function dibujar(ctx, w, h) {
        const lado = Math.min(44, (w - 140) / 10);
        ctx.font = '600 15px system-ui, sans-serif'; ctx.textBaseline = 'middle';
        const caja = (x, y, t, color) => {
          ctx.fillStyle = color; ctx.strokeStyle = C.line; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.rect(x, y, lado - 4, lado - 4); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(t, x + (lado - 4) / 2, y + (lado - 4) / 2 + 1);
        };
        // cola, horizontal: entra por la derecha, sale por la izquierda
        ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.fillText('Cola: sale por aquí ←', 8, 18);
        S.cola.forEach((x, k) => caja(8 + k * lado, 32, x, C.c1));
        // pila, vertical a la derecha: entra y sale por arriba
        const px = w - lado - 30;
        ctx.fillStyle = C.muted; ctx.textAlign = 'right'; ctx.fillText('Pila: entra y sale por arriba ↕', w - 8, 18);
        const base = h - 10;
        const alto = Math.min(lado, (h - 50) / 10);
        S.pila.forEach((x, k) => {
          ctx.fillStyle = C.c2; ctx.strokeStyle = C.line;
          ctx.beginPath(); ctx.rect(px, base - (k + 1) * alto, lado, alto - 3); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(x, px + lado / 2, base - (k + 0.5) * alto);
        });
        if (S.ultimo) {
          ctx.fillStyle = C.ink; ctx.textAlign = 'left';
          ctx.fillText(`Acaba de salir: ${S.ultimo[0]} de la cola, ${S.ultimo[1]} de la pila`, 8, 32 + lado + 22);
        }
      }
      for (let k = 0; k < 4; k++) meter();
    },
  },
  {
    tab: 'Montículo',
    title: 'Cola de prioridad con un montículo de mínimos',
    init(el, SIM) {
      const C = SIM.col();
      const S = { h: [], camino: [], sacado: null, insertado: null };
      const row = SIM.row(el);
      SIM.button(row, 'Insertar al azar', () => insertar(), 'pri');
      SIM.button(row, 'Sacar el mínimo', () => sacar());
      SIM.button(row, 'Vaciar', () => { S.h = []; S.camino = []; S.sacado = null; S.insertado = null; pintar(); });
      const ro = SIM.readout(el);
      ro.setAttribute('aria-live', 'polite');
      const cv = SIM.canvas(el, 0.5, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Montículo de mínimos dibujado como árbol y como lista');
      SIM.note(el, 'Cada padre es menor o igual que sus hijos, así que el mínimo siempre está arriba. Al <b>insertar</b>, el valor entra al final y <b>sube</b> intercambiándose con su padre mientras sea menor. Al <b>sacar</b>, el último ocupa la raíz y <b>baja</b> por el hijo menor. En naranja, los nodos que se han movido: nunca más que la altura del árbol, por eso las dos operaciones cuestan O(log n). Debajo, la misma lista que guarda <code>heapq</code>: no está ordenada, solo cumple la regla del montículo.');
      function insertar() {
        if (S.h.length >= 31) return;
        const v = 1 + Math.floor(Math.random() * 99);
        S.h.push(v); S.camino = [S.h.length - 1]; subir(S.h, S.h.length - 1, S.camino);
        S.insertado = v; S.sacado = null; pintar();
      }
      function sacar() {
        if (!S.h.length) return;
        S.sacado = S.h[0]; S.insertado = null;
        const ult = S.h.pop();
        S.camino = [];
        if (S.h.length) { S.h[0] = ult; S.camino = [0]; bajar(S.h, 0, S.camino); }
        pintar();
      }
      function pintar() {
        ro.innerHTML = `<span>Elementos <b data-elementos>${S.h.length}</b></span><span>Mínimo <b data-minimo>${S.h.length ? S.h[0] : '—'}</b></span>` +
          (S.insertado !== null ? `<span>Insertado <b>${S.insertado}</b>: ${S.camino.length - 1} intercambios</span>` : '') +
          (S.sacado !== null ? `<span>Sacado <b data-sacado>${S.sacado}</b>: ${Math.max(0, S.camino.length - 1)} intercambios</span>` : '');
        cv.redraw();
      }
      function dibujar(ctx, w, h) {
        const n = S.h.length;
        const niveles = Math.max(1, Math.ceil(Math.log2(n + 1)));
        const yArr = h - 26;
        const y = (d) => 22 + (d / Math.max(1, niveles - 1)) * (yArr - 80);
        const xy = (i) => { const d = Math.floor(Math.log2(i + 1)); const k = i - (2 ** d - 1); return [((k + 0.5) / 2 ** d) * w, y(d)]; };
        const camino = new Set(S.camino);
        for (let i = 1; i < n; i++) {
          const [x1, y1] = xy((i - 1) >> 1), [x2, y2] = xy(i);
          ctx.strokeStyle = C.line; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }
        const r = Math.max(10, Math.min(16, w / 2 ** niveles / 1.3));
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `600 ${Math.round(r * 0.9)}px system-ui, sans-serif`;
        for (let i = 0; i < n; i++) {
          const [x, yy] = xy(i);
          ctx.fillStyle = camino.has(i) ? C.c2 : i === 0 ? C.c1 : C.bg;
          ctx.strokeStyle = C.c1; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x, yy, r, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = camino.has(i) || i === 0 ? '#fff' : C.ink;
          ctx.fillText(S.h[i], x, yy + 1);
        }
        // la lista
        const cw = Math.min(34, w / Math.max(n, 1));
        ctx.font = `600 ${Math.round(Math.min(13, cw * 0.45))}px system-ui, sans-serif`;
        for (let i = 0; i < n; i++) {
          ctx.fillStyle = camino.has(i) ? C.c2 : C.mist; ctx.strokeStyle = C.line;
          ctx.beginPath(); ctx.rect(i * cw, yArr - 12, cw - 2, 24); ctx.fill(); ctx.stroke();
          ctx.fillStyle = camino.has(i) ? '#fff' : C.ink;
          ctx.fillText(S.h[i], i * cw + cw / 2 - 1, yArr + 1);
        }
        if (!n) { ctx.fillStyle = C.muted; ctx.font = '15px system-ui, sans-serif'; ctx.fillText('Montículo vacío', w / 2, h / 2); }
      }
      for (let k = 0; k < 7; k++) insertar();
      S.camino = []; S.insertado = null; pintar();
    },
  },
  {
    tab: 'Cómo crece cada orden',
    title: 'O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ) y O(n!)',
    init(el, SIM) {
      const C = SIM.col();
      const S = { n: 20, log: false };
      const ORD = [
        ['O(1)', () => 1], ['O(log n)', (n) => Math.log2(n)], ['O(n)', (n) => n], ['O(n log n)', (n) => n * Math.log2(n)],
        ['O(n²)', (n) => n * n], ['O(2ⁿ)', (n) => 2 ** n], ['O(n!)', (n) => { let f = 1; for (let k = 2; k <= n; k++) f *= k; return f; }],
      ];
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Tamaño de la entrada (n)', min: 1, max: 100, value: S.n }, (v) => { S.n = v; pintar(); });
      const cb = document.createElement('label');
      cb.className = 'ctrl ei-sim__check';
      cb.innerHTML = '<input type="checkbox"><span>Eje vertical logarítmico</span>';
      row.appendChild(cb);
      cb.querySelector('input').addEventListener('change', (e) => { S.log = e.target.checked; pintar(); });
      const cv = SIM.canvas(el, 0.5, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Curvas de crecimiento de los órdenes de complejidad');
      const tw = document.createElement('div');
      tw.className = 'tblw';
      el.appendChild(tw);
      SIM.note(el, 'Con el eje normal, las curvas exponencial y factorial se salen del gráfico casi enseguida y las demás parecen planas. Activa el eje logarítmico para verlas todas. La tabla supone un ordenador que hace mil millones (10⁹) de operaciones por segundo: mira cuánto tarda O(2ⁿ) con n = 60, o O(n!) con n = 20.');
      const tiempo = (ops) => {
        const s = ops / 1e9;
        if (!isFinite(s)) return 'más que la edad del universo';
        if (s < 1e-6) return `${fmt(s * 1e9)} ns`;
        if (s < 1e-3) return `${fmt(s * 1e6, 1)} µs`;
        if (s < 1) return `${fmt(s * 1e3, 1)} ms`;
        if (s < 60) return `${fmt(s, 1)} s`;
        if (s < 3600) return `${fmt(s / 60, 1)} min`;
        if (s < 86400) return `${fmt(s / 3600, 1)} h`;
        if (s < 3.15e7) return `${fmt(s / 86400, 1)} días`;
        const a = s / 3.15e7;
        return a > 1.4e10 ? 'más que la edad del universo' : a < 1e6 ? `${fmt(a)} años` : `${a.toExponential(1).replace('.', ',')} años`;
      };
      const num = (x) => (x < 1e7 ? fmt(x, x < 10 ? 1 : 0) : x.toExponential(1).replace('.', ',').replace('e+', ' · 10^'));
      function pintar() {
        tw.innerHTML = `<table data-ordenes><thead><tr><th>Orden</th><th>Operaciones con n = ${S.n}</th><th>Tiempo a 10⁹ op/s</th></tr></thead><tbody>${ORD.map(([nm, f]) => `<tr><td>${nm}</td><td>${num(f(S.n))}</td><td>${tiempo(f(S.n))}</td></tr>`).join('')}</tbody></table>`;
        cv.redraw();
      }
      // n! continuo (Stirling) solo para dibujar la curva sin escalones
      const curva = (k, n) => (k === 6 ? (n < 2 ? 1 : Math.sqrt(2 * Math.PI * n) * (n / Math.E) ** n) : ORD[k][1](n));
      function dibujar(ctx, w, h) {
        const L = 52, R = 90, T = 12, B = 26, pw = w - L - R, ph = h - T - B;
        const N = Math.max(S.n, 10);
        const techo = Math.min(160, Math.ceil(Math.log10(Math.max(10, ORD[6][1](N)))));
        const pasoE = techo <= 20 ? 5 : techo <= 60 ? 10 : 40;
        const ymax = S.log ? Math.ceil(techo / pasoE) * pasoE : ORD[4][1](N) * 1.1;
        const Y = (v) => { const t = S.log ? Math.log10(Math.max(v, 1)) / ymax : v / ymax; return T + ph - Math.min(1.05, t) * ph; };
        const X = (n) => L + ((n - 1) / (N - 1)) * pw;
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        ctx.strokeRect(L, T, pw, ph);
        ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'right';
        if (S.log) for (let e = 0; e <= ymax; e += pasoE) ctx.fillText(`10^${e}`, L - 4, T + ph - (e / ymax) * ph + 4);
        else for (const f of [0, 0.5, 1]) ctx.fillText(fmt(ymax * f), L - 4, Y(ymax * f) + 4);
        ctx.textAlign = 'center'; ctx.fillText('n', L + pw / 2, h - 6);
        ctx.save(); ctx.beginPath(); ctx.rect(L, T - 2, pw + 2, ph + 4); ctx.clip();
        ORD.forEach(([nm, f], k) => {
          ctx.strokeStyle = [...C.cls, C.bad, C.ink][k]; ctx.lineWidth = 2.2; ctx.setLineDash(k >= 5 ? [6, 4] : []);
          ctx.beginPath();
          for (let n = 1; n <= N; n += 0.25) { const yy = Y(curva(k, n)); n === 1 ? ctx.moveTo(X(n), yy) : ctx.lineTo(X(n), yy); }
          ctx.stroke();
        });
        ctx.restore(); ctx.setLineDash([]);
        ctx.textAlign = 'left';
        // etiquetas a la derecha, separadas para que no se pisen
        const et = ORD.map(([nm, f], k) => ({ nm, k, y: Math.max(T + 8, Math.min(T + ph, Y(f(N)))) })).sort((a, b) => b.y - a.y);
        for (let i = 1; i < et.length; i++) et[i].y = Math.min(et[i].y, et[i - 1].y - 14);
        for (const e of et) { ctx.fillStyle = [...C.cls, C.bad, C.ink][e.k]; ctx.fillText(e.nm, L + pw + 6, e.y + 4); }
        ctx.strokeStyle = C.ink; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(X(S.n), T); ctx.lineTo(X(S.n), T + ph); ctx.stroke(); ctx.setLineDash([]);
      }
      pintar();
    },
  },
]);

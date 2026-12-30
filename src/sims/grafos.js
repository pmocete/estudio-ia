// Simuladores del tema 10 de PIA·A (de los arrays a los grafos): la cuadrícula como grafo,
// la búsqueda en anchura con su cola y su diccionario de padres, y menos pasos frente a menos coste.
// La matriz frente a la lista de adyacencia y la cola frente a la pila se reutilizan del tema 2 de MIA (estructuras).
import { registerTopic, addSims } from './registro.js';
import { aAdyacencia, bfs, componentes, contarAristas, esDirigido, clave, deClave, tupla, entradaPython, listaPython } from '../lib/viz/grafos.ts';
import { parsearMapa, buscar, celda, COSTE_BARRO } from '../lib/viz/busqueda.ts';

const copia = (m) => m.map((fila) => [...fila]);

/** Lienzo de una cuadrícula: devuelve el lado de la casilla y la celda bajo el puntero. */
function cuadricula(SIM, el, filas, cols, etiqueta, dibujar, alClic) {
  const cv = SIM.canvas(el, filas / cols, (ctx, w) => dibujar(ctx, w / cols));
  cv.cv.setAttribute('role', 'img');
  cv.cv.setAttribute('aria-label', etiqueta);
  cv.cv.style.cursor = 'pointer';
  cv.cv.style.maxWidth = `${cols * 78}px`;
  cv.cv.addEventListener('click', (e) => {
    const [x, y] = cv.pos(e);
    const lado = cv.w / cols;
    const f = Math.floor(y / lado), c = Math.floor(x / lado);
    if (f >= 0 && f < filas && c >= 0 && c < cols) alClic(f, c);
  });
  return cv;
}

/** Flecha (o segmento) entre dos centros, recortada para no tapar los nodos. */
function flecha(ctx, x1, y1, x2, y2, r, punta) {
  const d = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / d, uy = (y2 - y1) / d;
  const ax = x1 + ux * r, ay = y1 + uy * r, bx = x2 - ux * r, by = y2 - uy * r;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  if (!punta) return;
  const p = Math.max(6, r * 0.7);
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx - ux * p - uy * p * 0.55, by - uy * p + ux * p * 0.55);
  ctx.lineTo(bx - ux * p + uy * p * 0.55, by - uy * p - ux * p * 0.55);
  ctx.closePath();
  ctx.fill();
}

// ---------- 1. De la cuadrícula al grafo ----------

const MAPA_EJEMPLO = [
  [0, 0, 0, 1, 0, 0],
  [0, 1, 0, 1, 0, 1],
  [0, 1, 0, 0, 0, 0],
  [0, 0, 1, 1, 1, 0],
  [1, 0, 0, 0, 1, 0],
];
const MODOS = [['4', 'Arriba, abajo, izquierda y derecha'], ['8', 'También en diagonal (8 vecinos)'], ['avance', 'Solo derecha y abajo (dirigido)']];

registerTopic({
  id: 'grafos',
  simTab: 'Del mapa al grafo',
  simTitle: 'Cada casilla libre es un nodo; cada paso posible, una arista',
  initSim(el, SIM) {
    const C = SIM.col();
    const F = MAPA_EJEMPLO.length, CO = MAPA_EJEMPLO[0].length;
    const S = { mapa: copia(MAPA_EJEMPLO), modo: '4', clic: 'muro', sel: clave(0, 0), ady: null, comp: null };
    const row = SIM.row(el);
    SIM.select(row, 'Movimientos', MODOS, (v) => { S.modo = v; recalcular(); });
    SIM.select(row, 'Al hacer clic en una casilla', [['muro', 'Poner o quitar un muro'], ['ver', 'Ver sus vecinos']], (v) => { S.clic = v; });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Mapa de ejemplo', () => { S.mapa = copia(MAPA_EJEMPLO); recalcular(); });
    SIM.button(row2, 'Sin muros', () => { S.mapa = S.mapa.map((f) => f.map(() => 0)); recalcular(); });
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    const caja = document.createElement('div');
    caja.className = 'ei-sim__dos';
    el.appendChild(caja);
    const izq = document.createElement('div');
    izq.style.flex = '1 1 300px';
    caja.appendChild(izq);
    const cv = cuadricula(SIM, izq, F, CO, 'Mapa de casillas libres y muros con el grafo dibujado encima', dibujar, (f, c) => {
      if (S.clic === 'ver') { if (S.mapa[f][c] === 0) S.sel = clave(f, c); pintar(); return; }
      S.mapa[f][c] = S.mapa[f][c] === 0 ? 1 : 0;
      recalcular();
    });
    const der = document.createElement('div');
    der.style.flex = '1 1 280px';
    der.innerHTML = '<div class="ei-np__t">grafo = array_a_grafo(mapa)</div>';
    const pre = document.createElement('pre');
    pre.className = 'ei-codigo';
    pre.style.maxHeight = '17em';
    pre.style.overflow = 'auto';
    der.appendChild(pre);
    caja.appendChild(der);
    SIM.note(el, 'Haz clic en las casillas para poner o quitar muros, y mira cómo cambia el grafo: un nodo por cada casilla libre y una arista por cada paso que el robot puede dar. Los muros no aparecen en el diccionario. Cada color es una <b>componente</b>: un trozo del mapa al que no se puede llegar desde los otros. Con «Ver sus vecinos», el clic selecciona una casilla y resalta su entrada del diccionario. Con 8 vecinos aparecen las diagonales (fíjate en que se cuelan entre dos muros que se tocan por la esquina) y con «solo derecha y abajo» las aristas pasan a ser flechas: el grafo es dirigido.');

    function recalcular() {
      S.ady = aAdyacencia(S.mapa, S.modo);
      // Las componentes se miran sin dirección: «solo avance» sin flechas es el grafo de 4 vecinos.
      S.comp = componentes(aAdyacencia(S.mapa, S.modo === '8' ? '8' : '4'));
      if (!S.ady.has(S.sel)) S.sel = S.ady.keys().next().value ?? null;
      pintar();
    }
    function colorDe(k) { const i = S.comp.findIndex((g) => g.includes(k)); return C.cls[i % C.cls.length]; }
    function pintar() {
      const dirigido = esDirigido(S.modo);
      const aislados = [...S.ady.values()].filter((vs) => vs.length === 0).length;
      ro.innerHTML = `<span>Nodos <b data-nodos>${S.ady.size}</b></span>`
        + `<span>Aristas <b data-aristas>${contarAristas(S.ady, dirigido)}</b></span>`
        + `<span>Componentes <b data-componentes>${S.comp.length}</b></span>`
        + (S.sel ? `<span>${dirigido ? 'Salidas de' : 'Grado de'} ${tupla(S.sel)} <b data-grado>${S.ady.get(S.sel).length}</b></span>` : '')
        + (!dirigido && aislados ? `<span>Aislados <b>${aislados}</b></span>` : '');
      const lineas = [...S.ady.entries()].map(([k, vs]) => `<span class="${k === S.sel ? 'ei-codigo__act' : 'ei-codigo__hecha'}"${k === S.sel ? ' data-entrada' : ''}>    ${entradaPython(k, vs)},</span>`);
      pre.innerHTML = `<span class="ei-codigo__hecha">{</span>\n${lineas.join('\n')}\n<span class="ei-codigo__hecha">}</span>`;
      cv.redraw();
    }
    function dibujar(ctx, lado) {
      const dirigido = esDirigido(S.modo);
      const cen = (k) => { const [f, c] = deClave(k); return [c * lado + lado / 2, f * lado + lado / 2]; };
      for (let f = 0; f < F; f++) {
        for (let c = 0; c < CO; c++) {
          const muro = S.mapa[f][c] !== 0;
          ctx.fillStyle = muro ? C.muted : C.bg;
          ctx.fillRect(c * lado, f * lado, lado, lado);
          ctx.strokeStyle = C.line;
          ctx.lineWidth = 0.5;
          ctx.strokeRect(c * lado, f * lado, lado, lado);
          ctx.fillStyle = muro ? C.bg : C.muted;
          ctx.font = `${Math.max(9, Math.round(lado * 0.15))}px system-ui, sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(`${f},${c}`, c * lado + 3, f * lado + 2);
        }
      }
      const r = lado * 0.16;
      const vecSel = new Set(S.sel ? S.ady.get(S.sel) : []);
      for (const [k, vs] of S.ady) {
        const [x1, y1] = cen(k);
        for (const v of vs) {
          if (!dirigido && v < k && S.ady.get(v)?.includes(k)) continue; // cada arista no dirigida, una vez
          const resaltada = k === S.sel || (!dirigido && v === S.sel);
          ctx.strokeStyle = resaltada ? C.acc : C.ink;
          ctx.fillStyle = ctx.strokeStyle;
          ctx.globalAlpha = resaltada ? 1 : 0.55;
          ctx.lineWidth = resaltada ? 3 : 1.6;
          const [x2, y2] = cen(v);
          flecha(ctx, x1, y1, x2, y2, r + 1, dirigido);
          ctx.globalAlpha = 1;
        }
      }
      for (const k of S.ady.keys()) {
        const [x, y] = cen(k);
        ctx.fillStyle = colorDe(k);
        ctx.beginPath();
        ctx.arc(x, y, k === S.sel ? r * 1.35 : r, 0, 7);
        ctx.fill();
        if (k === S.sel || vecSel.has(k)) {
          ctx.strokeStyle = C.acc;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
    }
    recalcular();
  },
});

// ---------- 2. Búsqueda en anchura paso a paso ----------

const MAPAS_BFS = [
  { id: 'pasillos', nombre: 'Pasillos', mapa: [
    [0, 0, 0, 1, 0, 0],
    [0, 1, 0, 1, 0, 1],
    [0, 1, 0, 0, 0, 0],
    [0, 1, 1, 1, 1, 0],
    [0, 0, 0, 0, 0, 0],
  ], meta: [0, 4] },
  { id: 'abierto', nombre: 'Sala sin muros', mapa: Array.from({ length: 5 }, () => [0, 0, 0, 0, 0, 0]), meta: [4, 5] },
  { id: 'cerrado', nombre: 'Meta encerrada', mapa: [
    [0, 0, 0, 0, 0, 0],
    [0, 1, 0, 0, 1, 1],
    [0, 1, 0, 0, 1, 0],
    [0, 0, 0, 0, 1, 0],
    [0, 0, 0, 0, 1, 0],
  ], meta: [4, 5] },
];

addSims('grafos', [{
  tab: 'Búsqueda en anchura',
  title: 'Una cola y un diccionario de padres: el camino con menos pasos',
  init(el, SIM) {
    const C = SIM.col();
    const S = { k: 0, idx: 0, mapa: null, ady: null, res: null, inicio: clave(0, 0), meta: null };
    const row = SIM.row(el);
    SIM.select(row, 'Mapa', MAPAS_BFS.map((m, i) => [String(i), m.nombre]), (v) => cargar(+v));
    const row2 = SIM.row(el);
    SIM.button(row2, '1 paso', () => { S.k = Math.min(S.res.pasos.length, S.k + 1); pintar(); }, 'pri');
    SIM.button(row2, 'Hasta el final', () => { S.k = S.res.pasos.length; pintar(); });
    SIM.button(row2, 'Reiniciar', () => { S.k = 0; pintar(); });
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    const caja = document.createElement('div');
    caja.className = 'ei-sim__dos';
    el.appendChild(caja);
    const izq = document.createElement('div');
    izq.style.flex = '1 1 300px';
    caja.appendChild(izq);
    const F = 5, CO = 6;
    const cv = cuadricula(SIM, izq, F, CO, 'Búsqueda en anchura sobre la cuadrícula: casillas descubiertas con su distancia, la cola y el camino', dibujar, (f, c) => {
      if (S.mapa[f][c] !== 0 || clave(f, c) === S.inicio) return;
      S.meta = clave(f, c);
      calcular();
    });
    const der = document.createElement('div');
    der.style.flex = '1 1 280px';
    const pre = document.createElement('pre');
    pre.className = 'ei-codigo';
    der.appendChild(pre);
    caja.appendChild(der);
    SIM.note(el, 'Pulsa «1 paso» y sigue el código: se saca de la cola el nodo que lleva más tiempo esperando (<code>popleft</code>), y cada vecino que aún no está en <code>padre</code> se apunta (con quién lo descubrió) y entra al final de la cola. El número de cada casilla es su distancia al inicio, en pasos: la cola hace que se descubran <b>por capas</b>, primero todas las de distancia 1, luego las de 2… Por eso, cuando sale la meta, el camino que se reconstruye siguiendo los padres hacia atrás (las rayitas) es uno de los más cortos. Haz clic en una casilla libre para mover la meta (M).');

    function cargar(i) {
      S.idx = i;
      S.mapa = MAPAS_BFS[i].mapa;
      S.meta = clave(...MAPAS_BFS[i].meta);
      S.ady = aAdyacencia(S.mapa, '4');
      calcular();
    }
    function calcular() { S.res = bfs(S.ady, S.inicio, S.meta); S.k = 0; pintar(); }
    /** Estado tras k pasos: qué hay en padre y en la cola. */
    function estado() {
      const pasos = S.res.pasos.slice(0, S.k);
      const padre = new Map([[S.inicio, null]]);
      for (const p of pasos) for (const v of p.nuevos) padre.set(v, p.sacado);
      return { padre, cola: S.k ? pasos[S.k - 1].cola : [S.inicio], ultimo: pasos[S.k - 1] ?? null };
    }
    function pintar() {
      const { padre, cola, ultimo } = estado();
      const fin = S.k >= S.res.pasos.length;
      const camino = fin ? S.res.camino : null;
      ro.innerHTML = `<span>Pasos dados <b data-pasos>${S.k}</b></span>`
        + `<span>Sale <b data-sacado>${ultimo ? tupla(ultimo.sacado) : '—'}</b></span>`
        + `<span>len(padre) <b data-visitados>${padre.size}</b></span>`
        + (fin ? (camino ? `<span>Camino <b data-camino>${camino.length - 1} pasos</b></span>` : '<span><b data-camino style="color:var(--bad)">No hay camino: devuelve None</b></span>') : '<span>Estado <b>buscando…</b></span>');
      const l = (txt, act) => `<span class="${act ? 'ei-codigo__act' : 'ei-codigo__hecha'}">${txt}</span>`;
      const ultimaEsMeta = ultimo && ultimo.sacado === S.meta;
      pre.innerHTML = [
        l(`inicio, meta = ${tupla(S.inicio)}, ${tupla(S.meta)}`, false),
        l(`actual = cola.popleft()  # ${ultimo ? tupla(ultimo.sacado) : '…'}`, !!ultimo),
        l(ultimaEsMeta ? 'if actual == meta: break   # ¡es la meta!' : `nuevos: ${ultimo ? listaPython(ultimo.nuevos) : '[]'}`, !!ultimo),
        l(`cola = deque(${listaPython(cola)})`, false),
        l(`padre = {${padre.size > 4 ? '…, ' : ''}${[...padre].slice(-4).map(([k, v]) => `${tupla(k)}: ${v ? tupla(v) : 'None'}`).join(', ')}}`, false),
        camino ? l(`camino = ${listaPython(camino)}`, true) : '',
      ].filter(Boolean).join('\n');
      pre.querySelector('span:nth-child(4)')?.setAttribute('data-cola', '');
      cv.redraw();
    }
    function dibujar(ctx, lado) {
      const { padre, cola, ultimo } = estado();
      const enCola = new Set(cola);
      const fin = S.k >= S.res.pasos.length;
      const camino = new Set(fin && S.res.camino ? S.res.camino : []);
      const cen = (k) => { const [f, c] = deClave(k); return [c * lado + lado / 2, f * lado + lado / 2]; };
      for (let f = 0; f < F; f++) {
        for (let c = 0; c < CO; c++) {
          const k = clave(f, c);
          const x = c * lado, y = f * lado;
          ctx.fillStyle = S.mapa[f][c] !== 0 ? C.muted : C.bg;
          ctx.fillRect(x, y, lado, lado);
          if (padre.has(k)) {
            ctx.globalAlpha = enCola.has(k) ? 0.25 : 0.55;
            ctx.fillStyle = enCola.has(k) ? C.c2 : C.c1;
            ctx.fillRect(x + 1, y + 1, lado - 2, lado - 2);
            ctx.globalAlpha = 1;
          }
          if (camino.has(k)) {
            ctx.fillStyle = C.c3;
            ctx.beginPath();
            ctx.arc(x + lado / 2, y + lado / 2, lado * 0.3, 0, 7);
            ctx.fill();
          }
          if (ultimo && ultimo.sacado === k) {
            ctx.strokeStyle = C.acc;
            ctx.lineWidth = 4;
            ctx.strokeRect(x + 3, y + 3, lado - 6, lado - 6);
          }
          ctx.strokeStyle = C.line;
          ctx.lineWidth = 0.5;
          ctx.strokeRect(x, y, lado, lado);
        }
      }
      // Rayita hacia el padre de cada casilla descubierta
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.5;
      for (const [k, p] of padre) {
        if (!p) continue;
        const [x1, y1] = cen(k), [x2, y2] = cen(p);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + (x2 - x1) * 0.42, y1 + (y2 - y1) * 0.42);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(lado * 0.3)}px system-ui, sans-serif`;
      const dist = S.res.distancia;
      for (const k of padre.keys()) {
        const [x, y] = cen(k);
        ctx.fillStyle = C.ink;
        ctx.fillText(String(dist.get(k)), x, y);
      }
      ctx.font = `700 ${Math.round(lado * 0.22)}px system-ui, sans-serif`;
      for (const [k, t] of [[S.inicio, 'S'], [S.meta, 'M']]) {
        const [f, c] = deClave(k);
        ctx.fillStyle = C.acc;
        ctx.fillText(t, c * lado + lado * 0.84, f * lado + lado * 0.2);
      }
    }
    cargar(0);
  },
}]);

// ---------- 3. Menos pasos frente a menos coste ----------

const MAPAS_COSTE = [
  { id: 'lago', nombre: 'Barro en el camino recto', texto: `
...........
.~~~~~~~~~.
.~~~~~~~~~.
S~~~~~~~~~G
.~~~~~~~~~.
.~~~~~~~~~.
...........` },
  { id: 'charco', nombre: 'Un charco pequeño', texto: `
...........
...........
...........
S...~~~...G
...........
...........
...........` },
  { id: 'seco', nombre: 'Sin barro', texto: `
...........
...........
...........
S.........G
...........
...........
...........` },
];

addSims('grafos', [{
  tab: 'Pasos o coste',
  title: 'El camino con menos pasos no siempre es el más barato',
  init(el, SIM) {
    const C = SIM.col();
    const S = { idx: 0, m: null };
    const row = SIM.row(el);
    SIM.select(row, 'Mapa', MAPAS_COSTE.map((m, i) => [String(i), m.nombre]), (v) => { S.idx = +v; S.m = parsearMapa(MAPAS_COSTE[S.idx].texto); pintar(); });
    SIM.button(row, 'Empezar de nuevo', () => { S.m = parsearMapa(MAPAS_COSTE[S.idx].texto); pintar(); });
    const ro = SIM.readout(el);
    ro.setAttribute('aria-live', 'polite');
    S.m = parsearMapa(MAPAS_COSTE[0].texto);
    const cv = cuadricula(SIM, el, S.m.filas, S.m.cols, 'Mapa con barro: el camino de la búsqueda en anchura y el del camino más barato', dibujar, (f, c) => {
      const i = f * S.m.cols + c;
      if (i === S.m.inicio || i === S.m.meta) return;
      S.m.coste[i] = S.m.coste[i] > 1 ? 1 : COSTE_BARRO;
      pintar();
    });
    cv.cv.style.maxWidth = '100%';
    SIM.note(el, `Pisar una casilla normal cuesta 1 y pisar barro (marrón), ${COSTE_BARRO}. Haz clic en una casilla para poner o quitar barro. La <b>búsqueda en anchura</b> (línea discontinua) solo cuenta aristas: va recta aunque sea por el barro. <code>nx.shortest_path(G, s, m, weight="weight")</code> usa el algoritmo de Dijkstra, que suma los pesos de las aristas: rodea el barro si así sale más barato (línea continua). Sin barro, los dos coinciden en longitud.`);

    const camino = (alg) => buscar(S.m, alg);
    function pintar() {
      const a = camino('anchura'), u = camino('coste');
      ro.innerHTML = `<span>Anchura (sin pesos) <b data-bfs>${a.camino.length - 1} pasos, coste ${a.coste}</b></span>`
        + `<span>Dijkstra (weight) <b data-dijkstra>${u.camino.length - 1} pasos, coste ${u.coste}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, lado) {
      const m = S.m;
      for (let i = 0; i < m.filas * m.cols; i++) {
        const [f, c] = celda(m, i);
        ctx.fillStyle = m.coste[i] > 1 ? 'rgba(150, 105, 60, 0.5)' : C.bg;
        ctx.fillRect(c * lado, f * lado, lado, lado);
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 0.5;
        ctx.strokeRect(c * lado, f * lado, lado, lado);
      }
      const trazo = (cam, color, discontinua, desfase) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(3, lado * 0.12);
        ctx.setLineDash(discontinua ? [lado * 0.25, lado * 0.18] : []);
        ctx.beginPath();
        cam.forEach((i, j) => {
          const [f, c] = celda(m, i);
          const x = c * lado + lado / 2 + desfase, y = f * lado + lado / 2 + desfase;
          if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      };
      trazo(camino('coste').camino, C.c3, false, lado * 0.08);
      trazo(camino('anchura').camino, C.c1, true, -lado * 0.08);
      ctx.font = `700 ${Math.round(lado * 0.5)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const [i, t] of [[m.inicio, 'S'], [m.meta, 'M']]) {
        const [f, c] = celda(m, i);
        ctx.fillStyle = C.ink;
        ctx.fillText(t, c * lado + lado / 2, f * lado + lado / 2 + 1);
      }
    }
    pintar();
  },
}]);

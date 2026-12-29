// Simuladores del tema 6 de PIA·A: índices y troceado, métodos de las listas, referencias y copias, y comprensiones.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lista = (xs) => `[${xs.join(', ')}]`;

// ---------- 1. Índices y troceado ----------

/** slice(inicio, fin, paso).indices(n) de Python; null = vacío. */
export function indicesSlice(inicio, fin, paso, n) {
  const step = paso ?? 1;
  const [lower, upper] = step < 0 ? [-1, n - 1] : [0, n];
  const ajusta = (v, porDefecto) => {
    if (v === null) return porDefecto;
    let x = v < 0 ? v + n : v;
    if (x < lower) x = lower; else if (x > upper) x = upper;
    return x;
  };
  return [ajusta(inicio, step < 0 ? upper : lower), ajusta(fin, step < 0 ? lower : upper), step];
}
/** Posiciones que toma lista[inicio:fin:paso]. */
export function trocear(inicio, fin, paso, n) {
  const [a, b, s] = indicesSlice(inicio, fin, paso, n), out = [];
  for (let i = a; s > 0 ? i < b : i > b; i += s) out.push(i);
  return out;
}
const HORAS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

registerTopic({
  id: 'listas',
  simTab: 'Índices y troceado',
  simTitle: 'Qué elementos coge cada corte',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { a: 2, b: 5, s: null };
    const opc = (desde, hasta) => [['', '(vacío)'], ...Array.from({ length: hasta - desde + 1 }, (_, k) => [String(desde + k), String(desde + k)])];
    const row = SIM.row(el);
    const sa = SIM.select(row, 'inicio', opc(-12, 12), (v) => { S.a = v === '' ? null : +v; pintar(); });
    const sb = SIM.select(row, 'fin', opc(-12, 12), (v) => { S.b = v === '' ? null : +v; pintar(); });
    const ss = SIM.select(row, 'paso', [['', '(vacío)'], ...[-3, -2, -1, 1, 2, 3].map((v) => [String(v), String(v)])], (v) => { S.s = v === '' ? null : +v; pintar(); });
    const sync = () => { sa.value = S.a === null ? '' : String(S.a); sb.value = S.b === null ? '' : String(S.b); ss.value = S.s === null ? '' : String(S.s); };
    const row2 = SIM.row(el);
    [['[2:5]', 2, 5, null], ['[:3]', null, 3, null], ['[-3:]', -3, null, null], ['[::2]', null, null, 2], ['[::-1]', null, null, -1], ['[5:12]', 5, 12, null], ['[7:2]', 7, 2, null], ['[7:2:-1]', 7, 2, -1]]
      .forEach(([t, a, b, s]) => SIM.button(row2, `horas${t}`, () => { S.a = a; S.b = b; S.s = s; sync(); pintar(); }));
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.24, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Lista con sus índices positivos y negativos y los elementos que coge el corte');
    SIM.note(el, 'Cada casilla tiene dos índices: el positivo, que cuenta desde el principio (0), y el negativo, que cuenta desde el final (−1). El corte empieza en <b>inicio</b>, avanza de <b>paso</b> en paso y se para antes de <b>fin</b>. Si se deja un hueco vacío, Python usa el extremo natural según el sentido del paso. Un corte nunca da IndexError: si te pasas, se ajusta a los límites. (El selector llega a 12 para que puedas probarlo; la lista tiene 10 elementos.)');
    function texto() {
      const f = (v) => (v === null ? '' : String(v));
      return `horas[${f(S.a)}:${f(S.b)}${S.s === null ? '' : ':' + S.s}]`;
    }
    function pintar() {
      const pos = trocear(S.a, S.b, S.s, HORAS.length), [a, b, s] = indicesSlice(S.a, S.b, S.s, HORAS.length);
      ro.innerHTML = `<span><code>${texto()}</code> = <b data-corte>${lista(pos.map((i) => HORAS[i]))}</b></span><span>posiciones <b>${pos.join(', ') || 'ninguna'}</b></span><span>equivale a <code>range(${a}, ${b}, ${s})</code> (con los negativos ya traducidos y los extremos recortados)</span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const n = HORAS.length, pos = trocear(S.a, S.b, S.s, n), lado = Math.min(56, (w - 70) / n), x0 = Math.max(62, (w - lado * n) / 2), y0 = h * 0.32;
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i < n; i++) {
        const x = x0 + i * lado, k = pos.indexOf(i);
        ctx.fillStyle = k >= 0 ? C.c1 : C.bg; ctx.globalAlpha = k >= 0 ? 0.85 : 1; ctx.fillRect(x + 2, y0, lado - 4, lado * 0.7); ctx.globalAlpha = 1;
        ctx.strokeStyle = C.line; ctx.strokeRect(x + 2, y0, lado - 4, lado * 0.7);
        ctx.fillStyle = k >= 0 ? '#fff' : C.ink; ctx.font = '600 14px system-ui, sans-serif'; ctx.fillText(String(HORAS[i]), x + lado / 2, y0 + lado * 0.35);
        ctx.font = '11px system-ui, sans-serif'; ctx.fillStyle = C.muted;
        ctx.fillText(String(i), x + lado / 2, y0 - 10); ctx.fillText(String(i - n), x + lado / 2, y0 + lado * 0.7 + 12);
        if (k >= 0) { ctx.fillStyle = C.c2; ctx.font = '600 11px system-ui, sans-serif'; ctx.fillText(`${k + 1}º`, x + lado / 2, y0 + lado * 0.7 + 28); }
      }
      ctx.textAlign = 'right'; ctx.fillStyle = C.muted; ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('índice', x0 - 4, y0 - 10); ctx.fillText('negativo', x0 - 4, y0 + lado * 0.7 + 12);
    }
    sync(); pintar();
  },
});

// ---------- 2. Métodos que modifican la lista ----------

export const OPS = {
  append: { firma: 'append(x)', args: 1 }, insert: { firma: 'insert(i, x)', args: 2 }, pop: { firma: 'pop()', args: 0 }, popi: { firma: 'pop(i)', args: 1 },
  remove: { firma: 'remove(x)', args: 1 }, sort: { firma: 'sort()', args: 0 }, reverse: { firma: 'reverse()', args: 0 }, clear: { firma: 'clear()', args: 0 },
  sorted: { firma: 'sorted(numeros)  (función, no método)', args: 0 },
};
/** Aplica una operación. Devuelve {lista, devuelve, error, codigo}. */
export function aplicar(xs, op, a, b) {
  const l = [...xs];
  const cod = { append: `numeros.append(${a})`, insert: `numeros.insert(${a}, ${b})`, pop: 'numeros.pop()', popi: `numeros.pop(${a})`, remove: `numeros.remove(${a})`, sort: 'numeros.sort()', reverse: 'numeros.reverse()', clear: 'numeros.clear()', sorted: 'sorted(numeros)' }[op];
  const r = (devuelve, error) => ({ lista: error ? xs : l, devuelve, error, codigo: cod });
  switch (op) {
    case 'append': l.push(a); return r('None');
    case 'insert': { let i = a < 0 ? Math.max(0, a + l.length) : Math.min(a, l.length); l.splice(i, 0, b); return r('None'); }
    case 'pop': if (!l.length) return r(null, 'IndexError: pop from empty list'); return r(String(l.pop()));
    case 'popi': { if (!l.length) return r(null, 'IndexError: pop from empty list'); const i = a < 0 ? a + l.length : a; if (i < 0 || i >= l.length) return r(null, 'IndexError: pop index out of range'); return r(String(l.splice(i, 1)[0])); }
    case 'remove': { const i = l.indexOf(a); if (i < 0) return r(null, 'ValueError: list.remove(x): x not in list'); l.splice(i, 1); return r('None'); }
    case 'sort': l.sort((p, q) => p - q); return r('None');
    case 'reverse': l.reverse(); return r('None');
    case 'clear': l.length = 0; return r('None');
    case 'sorted': return { lista: xs, devuelve: lista([...xs].sort((p, q) => p - q)), error: null, codigo: cod };
  }
  return r(null, 'operación desconocida');
}

addSims('listas', [{
  tab: 'Métodos',
  title: 'Qué cambia la lista y qué devuelve cada método',
  init(el, SIM) {
    const C = SIM.col();
    const INICIAL = [7, 3, 9, 3];
    const S = { xs: [...INICIAL], op: 'append', a: 5, b: 1, hist: [] };
    const row = SIM.row(el);
    const selOp = SIM.select(row, 'Operación', Object.entries(OPS).map(([k, o]) => [k, esc(o.firma)]), (v) => { S.op = v; controles(); });
    const sA = SIM.slider(row, { label: 'x', min: -3, max: 12, step: 1, value: S.a }, (v) => { S.a = v; });
    const sB = SIM.slider(row, { label: 'x (valor a insertar)', min: -3, max: 12, step: 1, value: S.b }, (v) => { S.b = v; });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Ejecutar', () => {
      const r = aplicar(S.xs, S.op, S.a, S.b);
      S.hist.push({ ...r, antes: S.xs }); S.xs = r.lista; pintar();
    });
    SIM.button(row2, 'Reiniciar', () => { S.xs = [...INICIAL]; S.hist = []; pintar(); });
    const log = document.createElement('pre'); log.className = 'ei-codigo'; el.appendChild(log);
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.16, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Estado actual de la lista numeros');
    SIM.note(el, 'Los métodos como <code>append</code>, <code>sort</code> o <code>remove</code> modifican la lista <b>en su sitio</b> y devuelven <code>None</code>. Por eso <code>numeros = numeros.sort()</code> deja <code>numeros</code> valiendo None. <code>pop</code> es la excepción: quita un elemento y lo devuelve. Y <code>sorted(numeros)</code> no toca la lista: devuelve una nueva.');
    function controles() {
      const o = OPS[S.op];
      sA.closest('.ctrl').style.display = o.args >= 1 ? '' : 'none';
      sB.closest('.ctrl').style.display = o.args >= 2 ? '' : 'none';
      sA.closest('.ctrl').querySelector('span').textContent = S.op === 'insert' || S.op === 'popi' ? 'i (posición)' : 'x';
    }
    function pintar() {
      log.innerHTML = `<span class="ei-codigo__hecha">numeros = ${lista(INICIAL)}</span>` + S.hist.map((h) => `\n<span>&gt;&gt;&gt; ${esc(h.codigo)}</span>\n${h.error ? `<span style="color:var(--bad)">${esc(h.error)}</span>` : `<span class="ei-codigo__hecha">devuelve ${esc(h.devuelve)}</span>`}`).join('');
      log.scrollTop = log.scrollHeight;
      ro.innerHTML = `<span>numeros = <b data-lista>${lista(S.xs)}</b></span><span>len = <b>${S.xs.length}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const n = Math.max(1, S.xs.length), lado = Math.min(54, (w - 20) / Math.max(n, 8)), x0 = 10, y0 = Math.max(16, (h - lado * 0.8) / 2 + 6);
      ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (!S.xs.length) { ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.fillText('[] (lista vacía)', x0, h / 2); return; }
      S.xs.forEach((v, i) => {
        ctx.fillStyle = C.c1; ctx.globalAlpha = 0.85; ctx.fillRect(x0 + i * lado + 2, y0, lado - 4, lado * 0.8); ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff'; ctx.fillText(String(v), x0 + i * lado + lado / 2, y0 + lado * 0.4);
        ctx.fillStyle = C.muted; ctx.font = '10px system-ui, sans-serif'; ctx.fillText(String(i), x0 + i * lado + lado / 2, y0 - 7); ctx.font = '600 14px system-ui, sans-serif';
      });
    }
    selOp.value = S.op; controles(); pintar();
  },
}]);

// ---------- 3. Referencias y copias ----------

/** Escenarios: código, y estado final (nombres → objeto; objetos: lista de celdas, que son números o referencias {ref}). */
export const ESCENAS = {
  alias: {
    nombre: 'b = a (mismo objeto)',
    codigo: ['a = [1, 2, 3]', 'b = a', 'b.append(4)', 'print(a, b)'], salida: '[1, 2, 3, 4] [1, 2, 3, 4]',
    nombres: { a: 'L1', b: 'L1' }, objetos: { L1: [1, 2, 3, 4] },
  },
  copia: {
    nombre: 'b = a[:] (copia)',
    codigo: ['a = [1, 2, 3]', 'b = a[:]', 'b.append(4)', 'print(a, b)'], salida: '[1, 2, 3] [1, 2, 3, 4]',
    nombres: { a: 'L1', b: 'L2' }, objetos: { L1: [1, 2, 3], L2: [1, 2, 3, 4] },
  },
  superficial: {
    nombre: 'Copia de una lista de listas',
    codigo: ['a = [[1, 2], [3, 4]]', 'b = a[:]', 'b[0].append(9)', 'b.append([5])', 'print(a)', 'print(b)'], salida: '[[1, 2, 9], [3, 4]]\n[[1, 2, 9], [3, 4], [5]]',
    nombres: { a: 'A', b: 'B' }, objetos: { A: [{ ref: 'F1' }, { ref: 'F2' }], B: [{ ref: 'F1' }, { ref: 'F2' }, { ref: 'F3' }], F1: [1, 2, 9], F2: [3, 4], F3: [5] },
  },
  matrizMal: {
    nombre: 'Matriz con [[0] * 3] * 3',
    codigo: ['m = [[0] * 3] * 3', 'm[0][0] = 1', 'print(m)'], salida: '[[1, 0, 0], [1, 0, 0], [1, 0, 0]]',
    nombres: { m: 'M' }, objetos: { M: [{ ref: 'F' }, { ref: 'F' }, { ref: 'F' }], F: [1, 0, 0] },
  },
  matrizBien: {
    nombre: 'Matriz con comprensión',
    codigo: ['m = [[0] * 3 for _ in range(3)]', 'm[0][0] = 1', 'print(m)'], salida: '[[1, 0, 0], [0, 0, 0], [0, 0, 0]]',
    nombres: { m: 'M' }, objetos: { M: [{ ref: 'F1' }, { ref: 'F2' }, { ref: 'F3' }], F1: [1, 0, 0], F2: [0, 0, 0], F3: [0, 0, 0] },
  },
};

addSims('listas', [{
  tab: 'Referencias',
  title: 'Nombres, objetos y copias',
  init(el, SIM) {
    const C = SIM.col();
    const S = { e: 'alias' };
    const row = SIM.row(el);
    SIM.select(row, 'Escena', Object.entries(ESCENAS).map(([k, e]) => [k, esc(e.nombre)]), (v) => { S.e = v; pintar(); });
    const caja = document.createElement('div'); caja.className = 'ei-traza'; el.appendChild(caja);
    const codigo = document.createElement('pre'); codigo.className = 'ei-codigo'; caja.appendChild(codigo);
    const sal = document.createElement('div'); sal.className = 'ei-salida'; caja.appendChild(sal);
    const cv = SIM.canvas(el, 0.5, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Diagrama de nombres que apuntan a listas en memoria');
    const ro = SIM.readout(el);
    SIM.note(el, 'Una variable no <b>contiene</b> la lista: apunta a ella. Si dos nombres (o dos casillas) apuntan al mismo objeto, un cambio hecho a través de uno se ve desde el otro. <code>a[:]</code>, <code>list(a)</code> y <code>a.copy()</code> crean una lista nueva, pero sus casillas siguen apuntando a los mismos objetos de dentro: es una copia <b>superficial</b>. Para copiar también lo de dentro existe <code>copy.deepcopy</code>. (Los números también son objetos; aquí se dibujan dentro de su casilla para simplificar.)');
    function pintar() {
      const e = ESCENAS[S.e];
      codigo.textContent = e.codigo.join('\n');
      sal.innerHTML = `<small>Salida</small><pre data-salida>${esc(e.salida)}</pre>`;
      const objs = Object.keys(e.objetos).length;
      ro.innerHTML = `<span>Objetos lista en memoria: <b data-objetos>${objs}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const e = ESCENAS[S.e];
      const externos = Object.keys(e.objetos).filter((k) => e.objetos[k].some((c) => typeof c === 'object') || Object.values(e.nombres).includes(k));
      const internos = Object.keys(e.objetos).filter((k) => !externos.includes(k));
      // Disposición en unidades lógicas: nombres arriba, listas exteriores en una fila y las de dentro en otra, debajo.
      const celda = 34, hueco = 44, pos = {}, ancho = (k) => e.objetos[k].length * celda;
      const fila = (ks, y) => { let x = 10; ks.forEach((k) => { pos[k] = [x, y]; x += ancho(k) + hueco; }); return x - hueco + 10; };
      const W = Math.max(fila(externos, 56), internos.length ? fila(internos, 56 + celda + 70) : 0);
      const H = internos.length ? 56 + 2 * celda + 70 + 10 : 56 + celda + 10;
      const k0 = Math.min(w / W, h / H, 1.4);
      ctx.save(); ctx.translate((w - W * k0) / 2, (h - H * k0) / 2); ctx.scale(k0, k0);
      ctx.font = '600 13px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      const flecha = (x0, y0, x1, y1, col) => {
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x0, y0);
        const d = Math.max(16, (y1 - y0) / 2); ctx.bezierCurveTo(x0, y0 + d, x1, y1 - d, x1, y1 - 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 4.5, y1 - 8); ctx.lineTo(x1 + 4.5, y1 - 8); ctx.fill(); // punta hacia abajo
      };
      const dibujaLista = (k) => {
        const [x, y] = pos[k], xs = e.objetos[k];
        xs.forEach((c, j) => {
          ctx.fillStyle = C.mist; ctx.fillRect(x + j * celda, y, celda, celda); ctx.strokeStyle = C.muted; ctx.lineWidth = 1.2; ctx.strokeRect(x + j * celda, y, celda, celda);
          ctx.textAlign = 'center';
          if (typeof c === 'object') { ctx.fillStyle = C.c2; ctx.beginPath(); ctx.arc(x + j * celda + celda / 2, y + celda / 2, 4, 0, 7); ctx.fill(); }
          else { ctx.fillStyle = C.ink; ctx.fillText(String(c), x + j * celda + celda / 2, y + celda / 2); }
        });
        ctx.textAlign = 'right'; ctx.fillStyle = C.muted; ctx.font = '11px system-ui, sans-serif'; ctx.fillText('list', x + ancho(k), y - 8); ctx.font = '600 13px system-ui, sans-serif';
      };
      [...externos, ...internos].forEach(dibujaLista);
      // nombres encima de la lista a la que apuntan (repartidos si son varios)
      const porDestino = {};
      Object.keys(e.nombres).forEach((n) => (porDestino[e.nombres[n]] ??= []).push(n));
      Object.entries(porDestino).forEach(([k, ns]) => ns.forEach((n, i) => {
        const [x, y] = pos[k], cx = x + (ancho(k) * (i + 1)) / (ns.length + 1);
        ctx.textAlign = 'center'; ctx.fillStyle = C.ink; ctx.fillText(n, cx, 12);
        flecha(cx, 22, cx, y - 2, C.c1);
      }));
      // flechas de las casillas a las listas de dentro: salen por abajo y llegan repartidas por el borde superior
      const llegadas = {};
      externos.forEach((k) => e.objetos[k].forEach((c, j) => { if (typeof c === 'object') (llegadas[c.ref] ??= []).push([k, j]); }));
      Object.entries(llegadas).forEach(([dest, ors]) => {
        ors.sort((p, q) => pos[p[0]][0] + p[1] * celda - (pos[q[0]][0] + q[1] * celda));
        ors.forEach(([k, j], i) => {
          const [x, y] = pos[k], [dx, dy] = pos[dest];
          flecha(x + j * celda + celda / 2, y + celda / 2 + 4, dx + (ancho(dest) * (i + 1)) / (ors.length + 1), dy - 2, C.c2);
        });
      });
      ctx.restore();
    }
    pintar();
  },
}]);

// ---------- 4. Comprensiones de listas ----------

export const EXPRS = {
  x: { t: 'x', f: (x) => x },
  doble: { t: 'x * 2', f: (x) => x * 2 },
  cuadrado: { t: 'x ** 2', f: (x) => x * x },
  abs: { t: 'abs(x)', f: (x) => Math.abs(x) },
  signo: { t: '"+" if x >= 0 else "-"', f: (x) => (x >= 0 ? "'+'" : "'-'") },
};
export const FILTROS = {
  ninguno: { t: '', f: () => true },
  positivo: { t: 'if x > 0', f: (x) => x > 0 },
  par: { t: 'if x % 2 == 0', f: (x) => ((x % 2) + 2) % 2 === 0 },
  grande: { t: 'if abs(x) > 10', f: (x) => Math.abs(x) > 10 },
};
export const DATOS = [-4, 7, 12, 0, 25, -9, 18];
export const comprender = (e, f) => DATOS.filter(FILTROS[f].f).map(EXPRS[e].f);

addSims('listas', [{
  tab: 'Comprensiones',
  title: 'Transformar y filtrar en una línea',
  init(el, SIM) {
    const C = SIM.col();
    const S = { e: 'doble', f: 'positivo' };
    const row = SIM.row(el);
    SIM.select(row, 'Expresión', Object.entries(EXPRS).map(([k, x]) => [k, esc(x.t)]), (v) => { S.e = v; pintar(); }).value = S.e;
    SIM.select(row, 'Filtro', Object.entries(FILTROS).map(([k, x]) => [k, esc(x.t || '(sin filtro)')]), (v) => { S.f = v; pintar(); }).value = S.f;
    const codigo = document.createElement('pre'); codigo.className = 'ei-codigo'; el.appendChild(codigo);
    const cv = SIM.canvas(el, 0.34, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Cada dato pasa por el filtro y, si lo supera, por la expresión');
    const ro = SIM.readout(el);
    SIM.note(el, 'Se lee de dentro afuera: <b>para cada x</b> de los datos, <b>si</b> cumple el filtro, se calcula la <b>expresión</b> y el resultado va a la lista nueva. Es lo mismo que un <code>for</code> con un <code>if</code> y un <code>append</code>, pero en una sola línea. La lista original no cambia.');
    function pintar() {
      const e = EXPRS[S.e], f = FILTROS[S.f];
      codigo.textContent = `datos = ${lista(DATOS)}\nnueva = [${e.t} for x in datos${f.t ? ' ' + f.t : ''}]\n\n# equivale a:\nnueva = []\nfor x in datos:\n${f.t ? `    ${f.t}:\n        nueva.append(${e.t})` : `    nueva.append(${e.t})`}`;
      ro.innerHTML = `<span>nueva = <b data-resultado>${lista(comprender(S.e, S.f))}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const e = EXPRS[S.e], f = FILTROS[S.f], n = DATOS.length, col = (w - 20) / n;
      ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const ys = [18, h / 2, h - 22];
      ctx.textAlign = 'left'; ctx.fillStyle = C.muted; ctx.font = '11px system-ui, sans-serif';
      DATOS.forEach((x, i) => {
        const cx = 10 + col * i + col / 2, pasa = f.f(x);
        ctx.textAlign = 'center';
        ctx.fillStyle = C.ink; ctx.font = '600 13px system-ui, sans-serif'; ctx.fillText(String(x), cx, ys[0]);
        ctx.strokeStyle = pasa ? C.c1 : C.line; ctx.lineWidth = pasa ? 2 : 1; ctx.setLineDash(pasa ? [] : [3, 3]);
        ctx.beginPath(); ctx.moveTo(cx, ys[0] + 10); ctx.lineTo(cx, pasa ? ys[2] - 12 : ys[1]); ctx.stroke(); ctx.setLineDash([]);
        ctx.font = '11px system-ui, sans-serif'; ctx.fillStyle = pasa ? C.good : C.bad;
        if (f.t) ctx.fillText(pasa ? '✓' : '✗ fuera', cx, ys[1] + (pasa ? 0 : 12));
        if (pasa) { ctx.fillStyle = C.c1; ctx.font = '600 13px system-ui, sans-serif'; ctx.fillText(String(e.f(x)), cx, ys[2]); }
      });
    }
    pintar();
  },
}]);

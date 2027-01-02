// Simuladores del tema 1 de SAA: aprender de datos, indexación, broadcasting, axis y groupby.
import { registerTopic, addSims } from './registro.js';

const fmt = (x, d = 1) => x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- Aprender de ejemplos: ajustar una recta ----------

registerTopic({
  id: 'introml',
  simTab: 'Aprender de ejemplos',
  simTitle: 'Aprender es ajustar parámetros a los datos',
  initSim(el, SIM) {
    const C = SIM.col();
    const r = SIM.rng(7);
    const PISOS = Array.from({ length: 18 }, () => {
      const m2 = 40 + r() * 100;
      return [m2, 30 + 2.4 * m2 + SIM.gauss(r) * 28];
    });
    const S = { w: 1, b: 100 };
    const row = SIM.row(el);
    const sw = SIM.slider(row, { label: 'Pendiente w (miles de € por m²)', min: 0, max: 5, step: 0.05, value: S.w, fmt: (v) => fmt(v, 2) }, (v) => { S.w = v; pintar(); });
    const sb = SIM.slider(row, { label: 'Ordenada b (miles de €)', min: -100, max: 300, step: 5, value: S.b, fmt: (v) => fmt(v, 0) }, (v) => { S.b = v; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Que la ajuste el ordenador', () => {
      const n = PISOS.length, mx = PISOS.reduce((s, p) => s + p[0], 0) / n, my = PISOS.reduce((s, p) => s + p[1], 0) / n;
      const w = PISOS.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0) / PISOS.reduce((s, [x]) => s + (x - mx) ** 2, 0);
      S.w = w; S.b = my - w * mx; sw.set(S.w); sb.set(S.b); pintar();
    }, 'pri');
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.55, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Pisos: precio frente a metros cuadrados, con la recta del modelo');
    SIM.note(el, 'Cada punto es un piso: sus metros cuadrados y su precio (datos inventados). El modelo es una recta, <code>precio = w · m² + b</code>, y aprender es elegir <b>w</b> y <b>b</b>. Mueve los sliders para que la recta pase cerca de los puntos: las líneas finas son los errores, y el error cuadrático medio (MSE) resume lo lejos que quedan. Luego pulsa el botón: el ordenador encuentra los valores que hacen el MSE más pequeño posible. Eso, con muchos más datos y modelos más complejos, es el aprendizaje automático.');
    const pred = (x) => S.w * x + S.b;
    function pintar() {
      const mse = PISOS.reduce((s, [x, y]) => s + (pred(x) - y) ** 2, 0) / PISOS.length;
      ro.innerHTML = `<span>MSE <b data-mse>${fmt(mse, 0)}</b></span><span>Error típico ≈ <b>${fmt(Math.sqrt(mse), 0)} mil €</b></span><span>Predicción para 90 m² <b>${fmt(pred(90), 0)} mil €</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const L = 50, R = 10, T = 10, B = 30, pw = w - L - R, ph = h - T - B;
      const X = (x) => L + ((x - 30) / 120) * pw, Y = (y) => T + ph - (y / 450) * ph;
      ctx.strokeStyle = C.line; ctx.strokeRect(L, T, pw, ph);
      ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'right';
      for (const y of [0, 100, 200, 300, 400]) ctx.fillText(y, L - 4, Y(y) + 4);
      ctx.textAlign = 'center';
      for (const x of [40, 70, 100, 130]) ctx.fillText(x, X(x), T + ph + 14);
      ctx.fillText('m²', L + pw / 2, h - 2);
      ctx.save(); ctx.translate(12, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('precio (miles de €)', 0, 0); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.rect(L, T, pw, ph); ctx.clip();
      ctx.strokeStyle = C.bad; ctx.lineWidth = 1;
      for (const [x, y] of PISOS) { ctx.beginPath(); ctx.moveTo(X(x), Y(y)); ctx.lineTo(X(x), Y(pred(x))); ctx.stroke(); }
      ctx.strokeStyle = C.c2; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(X(30), Y(pred(30))); ctx.lineTo(X(150), Y(pred(150))); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = C.c1;
      for (const [x, y] of PISOS) { ctx.beginPath(); ctx.arc(X(x), Y(y), 5, 0, 7); ctx.fill(); }
    }
    pintar();
  },
});

// ---------- utilidades para dibujar matrices como cuadrículas HTML ----------

function rejilla(valores, clase = () => '', titulo = '') {
  const filas = valores.map((f, i) => `<tr>${f.map((v, j) => `<td class="${clase(i, j)}">${v}</td>`).join('')}</tr>`).join('');
  return `<div class="ei-np">${titulo ? `<div class="ei-np__t">${titulo}</div>` : ''}<table><tbody>${filas}</tbody></table></div>`;
}

const M = [
  [3, 8, 15, 22, 4, 11],
  [17, 6, 9, 30, 25, 2],
  [12, 27, 5, 14, 19, 7],
  [21, 1, 26, 10, 13, 28],
  [16, 23, 18, 0, 29, 24],
];

/** Normaliza un slice de Python (inicio, fin, paso) para una dimensión de tamaño n. Devuelve los índices. */
function rango(n, ini, fin, paso = 1) {
  const norm = (x, def) => (x === null ? def : x < 0 ? Math.max(0, n + x) : Math.min(n, x));
  const a = norm(ini, 0), b = norm(fin, n);
  const out = [];
  for (let k = a; k < b; k += paso) out.push(k);
  return out;
}

addSims('introml', [
  // ---------- Indexación ----------
  {
    tab: 'Indexación',
    title: 'Coger trozos de una matriz: índices, slicing y máscaras',
    init(el, SIM) {
      const PRESETS = [
        ['M[1, 3]', () => ({ f: [1], c: [3], escalar: true })],
        ['M[1, :]', () => ({ f: [1], c: rango(6, null, null), dim1: 'c' })],
        ['M[:, 2]', () => ({ f: rango(5, null, null), c: [2], dim1: 'f' })],
        ['M[0:2, 1:3]', () => ({ f: rango(5, 0, 2), c: rango(6, 1, 3) })],
        ['M[-1, :]', () => ({ f: [4], c: rango(6, null, null), dim1: 'c' })],
        ['M[:, -2:]', () => ({ f: rango(5, null, null), c: rango(6, -2, null) })],
        ['M[::2, ::2]', () => ({ f: rango(5, null, null, 2), c: rango(6, null, null, 2) })],
        ['M[1:4, 2:5]', () => ({ f: rango(5, 1, 4), c: rango(6, 2, 5) })],
        ['M[[0, 3], :]', () => ({ f: [0, 3], c: rango(6, null, null) })],
        ['M[M > 20]', () => ({ mascara: (v) => v > 20 })],
        ['M[M % 2 == 0]', () => ({ mascara: (v) => v % 2 === 0 })],
        ['M[M[:, 0] > 10]', () => ({ f: [0, 1, 2, 3, 4].filter((i) => M[i][0] > 10), c: rango(6, null, null) })],
      ];
      const S = { k: 3 };
      const row = SIM.row(el);
      const sel = SIM.select(row, 'Expresión', PRESETS.map(([e], i) => [String(i), e]), (v) => { S.k = +v; pintar(); });
      sel.value = String(S.k);
      const caja = document.createElement('div');
      caja.className = 'ei-sim__dos';
      el.appendChild(caja);
      const ro = SIM.readout(el);
      SIM.note(el, 'La matriz <code>M</code> tiene forma (5, 6): 5 filas y 6 columnas. En <code>M[filas, columnas]</code>, un número coge una sola fila o columna (y esa dimensión <b>desaparece</b> del resultado), y un slice <code>inicio:fin</code> coge un rango <b>sin incluir el fin</b> (y la dimensión se queda). Los índices negativos cuentan desde el final. Con una máscara booleana <b>de la misma forma que la matriz</b> (como <code>M &gt; 20</code>) el resultado es <b>unidimensional</b>: los elementos que cumplen la condición, en orden de lectura. Una máscara de una dimensión aplicada a las filas (<code>M[M[:, 0] &gt; 10]</code>) coge filas completas y el resultado sigue siendo una tabla.');
      function pintar() {
        const [expr, f] = PRESETS[S.k];
        const r = f();
        let marcadas, resultado, forma;
        if (r.mascara) {
          marcadas = (i, j) => r.mascara(M[i][j]);
          const v = M.flat().filter(r.mascara);
          resultado = [v];
          forma = `(${v.length},)`;
        } else {
          const fs = new Set(r.f), cs = new Set(r.c);
          marcadas = (i, j) => fs.has(i) && cs.has(j);
          resultado = r.f.map((i) => r.c.map((j) => M[i][j]));
          forma = r.escalar ? 'un número, sin forma' : r.dim1 === 'c' ? `(${r.c.length},)` : r.dim1 === 'f' ? `(${r.f.length},)` : `(${r.f.length}, ${r.c.length})`;
          if (r.dim1 === 'f') resultado = [resultado.map((x) => x[0])];
        }
        caja.innerHTML = rejilla(M, (i, j) => (marcadas(i, j) ? 'sel' : ''), 'M, forma (5, 6)') + rejilla(resultado, () => 'res', `${expr} →`);
        ro.innerHTML = `<span>Expresión <b><code>${expr}</code></b></span><span>Forma del resultado <b data-forma>${forma}</b></span>`;
      }
      pintar();
    },
  },
  // ---------- Broadcasting ----------
  {
    tab: 'Broadcasting',
    title: 'Broadcasting: cuándo encajan dos formas',
    init(el, SIM) {
      const FORMAS = [['', 'un número'], ['3', '(3,)'], ['2', '(2,)'], ['4', '(4,)'], ['2,3', '(2, 3)'], ['2,1', '(2, 1)'], ['3,1', '(3, 1)'], ['1,3', '(1, 3)'], ['3,4', '(3, 4)']];
      const S = { a: '2,3', b: '3' };
      const row = SIM.row(el);
      const sa = SIM.select(row, 'Forma de A', FORMAS.filter(([k]) => k), (v) => { S.a = v; pintar(); });
      const sb = SIM.select(row, 'Forma de B', FORMAS, (v) => { S.b = v; pintar(); });
      sa.value = S.a; sb.value = S.b;
      const caja = document.createElement('div');
      caja.className = 'ei-sim__dos';
      el.appendChild(caja);
      const ro = SIM.readout(el);
      ro.setAttribute('aria-live', 'polite');
      SIM.note(el, 'Las formas se comparan <b>empezando por la derecha</b>. A la que tiene menos dimensiones se le añaden unos por la izquierda. En cada pareja, los dos tamaños tienen que ser iguales o uno de ellos 1, y el 1 se <b>estira</b> repitiendo sus valores (en gris claro, las casillas repetidas). Si alguna pareja no cumple la regla, NumPy da un <code>ValueError</code>. Prueba (2, 3) con (2,) y luego con (2, 1).');
      const forma = (k) => (k ? k.split(',').map(Number) : []);
      const txt = (f) => (f.length === 0 ? 'número' : f.length === 1 ? `(${f[0]},)` : `(${f.join(', ')})`);
      function pintar() {
        const fa = forma(S.a), fb = forma(S.b);
        const n = Math.max(fa.length, fb.length, 1);
        const pa = [...Array(n - fa.length).fill(1), ...fa], pb = [...Array(n - fb.length).fill(1), ...fb];
        const pares = pa.map((x, i) => [x, pb[i]]);
        const malo = pares.findIndex(([x, y]) => x !== y && x !== 1 && y !== 1);
        const res = pares.map(([x, y]) => Math.max(x, y));
        const comp = pares.map(([x, y], i) => `<span style="color:var(${i === malo ? '--bad' : x === y ? '--ink' : '--good'})">${x} con ${y}${i === malo ? ' ✗' : x === y ? ' =' : ' (se estira el 1)'}</span>`).join(' · ');
        // matrices de ejemplo: A con 1, 2, 3…; B con 100, 200…
        const dibuja = (f, base, paso, nombre) => {
          const ff = f.length === 0 ? [1, 1] : f.length === 1 ? [1, f[0]] : f;
          const rr = malo < 0 ? (res.length === 1 ? [1, res[0]] : res) : ff;
          const vals = [], extra = [];
          for (let i = 0; i < rr[0]; i++) {
            vals.push([]); extra.push([]);
            for (let j = 0; j < rr[1]; j++) {
              const ii = ff[0] === 1 ? 0 : i, jj = ff[1] === 1 ? 0 : j;
              vals[i].push(base + paso * (ii * ff[1] + jj));
              extra[i].push(ii !== i || jj !== j);
            }
          }
          return rejilla(vals, (i, j) => (extra[i][j] ? 'est' : 'sel'), `${nombre}: ${txt(f)}${malo < 0 && txt(f) !== txt(res) ? ` → se estira a ${txt(res)}` : ''}`);
        };
        let html = dibuja(fa, 1, 1, 'A') + dibuja(fb, 100, 100, 'B');
        if (malo < 0) {
          const ra = res.length === 1 ? [1, res[0]] : res;
          const fa2 = fa.length === 1 ? [1, fa[0]] : fa, fb2 = fb.length === 0 ? [1, 1] : fb.length === 1 ? [1, fb[0]] : fb;
          const suma = Array.from({ length: ra[0] }, (_, i) => Array.from({ length: ra[1] }, (_, j) => {
            const a = 1 + ((fa2[0] === 1 ? 0 : i) * fa2[1] + (fa2[1] === 1 ? 0 : j));
            const b = 100 + 100 * ((fb2[0] === 1 ? 0 : i) * fb2[1] + (fb2[1] === 1 ? 0 : j));
            return a + b;
          }));
          html += rejilla(suma, () => 'res', `A + B: ${txt(res)}`);
        }
        caja.innerHTML = html;
        ro.innerHTML = `<span>Comparación por la derecha: ${comp}</span><span>Resultado <b data-resultado>${malo < 0 ? txt(res) : 'ValueError: no encajan'}</b></span>`;
      }
      pintar();
    },
  },
  // ---------- axis ----------
  {
    tab: 'axis',
    title: 'Agregaciones con axis: el eje que indicas desaparece',
    init(el, SIM) {
      const A = [[4, 9, 2], [7, 1, 8], [3, 6, 5], [9, 2, 4]];
      const FUN = {
        sum: ['sum', (v) => v.reduce((s, x) => s + x, 0)],
        mean: ['mean', (v) => +(v.reduce((s, x) => s + x, 0) / v.length).toFixed(2)],
        max: ['max', (v) => Math.max(...v)],
        argmax: ['argmax', (v) => v.indexOf(Math.max(...v))],
      };
      const S = { f: 'sum', axis: '0' };
      const row = SIM.row(el);
      SIM.select(row, 'Función', Object.keys(FUN).map((k) => [k, FUN[k][0]]), (v) => { S.f = v; pintar(); });
      const sa = SIM.select(row, 'axis', [['none', 'sin axis (todo)'], ['0', 'axis=0'], ['1', 'axis=1']], (v) => { S.axis = v; pintar(); });
      sa.value = S.axis;
      const caja = document.createElement('div');
      caja.className = 'ei-sim__dos';
      el.appendChild(caja);
      const ro = SIM.readout(el);
      SIM.note(el, 'La matriz tiene forma (4, 3). Con <code>axis=0</code> se recorre <b>hacia abajo</b>, por las filas: queda un resultado por columna, forma (3,). Con <code>axis=1</code> se recorre <b>de lado</b>, por las columnas: un resultado por fila, forma (4,). Cada color es un grupo de valores que se resumen juntos. Ojo con <code>argmax</code>: con axis devuelve la <b>posición</b> dentro de cada columna o fila; sin axis, la posición en la matriz aplanada.');
      function pintar() {
        const [nm, f] = FUN[S.f];
        let res, forma, clase;
        if (S.axis === 'none') { res = [[f(A.flat())]]; forma = 'un número'; clase = () => 'g0'; }
        else if (S.axis === '0') { res = [A[0].map((_, j) => f(A.map((r) => r[j])))]; forma = '(3,)'; clase = (i, j) => `g${j}`; }
        else { res = [A.map((r) => f(r))]; forma = '(4,)'; clase = (i) => `g${i}`; }
        const expr = `A.${nm}(${S.axis === 'none' ? '' : `axis=${S.axis}`})`;
        caja.innerHTML = rejilla(A, clase, `A, forma (4, 3)${S.axis === '0' ? ' ↓' : S.axis === '1' ? ' →' : ''}`) +
          rejilla(res, (i, j) => (S.axis === 'none' ? 'g0' : `g${j}`), `${expr} →`);
        ro.innerHTML = `<span>Resultado <b data-resultado><code>[${res[0].map((x) => String(x).replace('.', ',')).join(', ')}]</code></b></span><span>Forma <b data-forma>${forma}</b></span>`;
      }
      pintar();
    },
  },
  // ---------- groupby ----------
  {
    tab: 'groupby',
    title: 'groupby paso a paso: separar, aplicar, combinar',
    init(el, SIM) {
      const DF = [
        ['Ana', 'A', 'mañana', 7.5], ['Bruno', 'B', 'tarde', 5], ['Carla', 'A', 'tarde', 9], ['Dani', 'C', 'mañana', 6],
        ['Eva', 'B', 'mañana', 8], ['Fran', 'C', 'tarde', 4.5], ['Gema', 'A', 'mañana', 6.5], ['Hugo', 'B', 'tarde', 7],
      ];
      const COLS = ['alumno', 'grupo', 'turno', 'nota'];
      const AGG = {
        mean: (v) => v.reduce((s, x) => s + x, 0) / v.length,
        max: (v) => Math.max(...v),
        size: (v) => v.length,
        sum: (v) => v.reduce((s, x) => s + x, 0),
      };
      const S = { por: 1, agg: 'mean', fase: 0 };
      const row = SIM.row(el);
      SIM.select(row, 'Agrupar por', [['1', 'grupo'], ['2', 'turno']], (v) => { S.por = +v; S.fase = 0; pintar(); });
      SIM.select(row, 'Agregación de «nota»', Object.keys(AGG).map((k) => [k, k]), (v) => { S.agg = v; pintar(); });
      const row2 = SIM.row(el);
      const bSig = SIM.button(row2, 'Siguiente fase', () => { S.fase = Math.min(3, S.fase + 1); pintar(); }, 'pri');
      SIM.button(row2, 'Volver al principio', () => { S.fase = 0; pintar(); });
      const caja = document.createElement('div');
      caja.className = 'ei-sim__dos';
      el.appendChild(caja);
      const ro = SIM.readout(el);
      ro.setAttribute('aria-live', 'polite');
      SIM.note(el, '<code>df.groupby("grupo")["nota"].mean()</code> hace tres cosas. <b>Separar:</b> reparte las filas según el valor de la columna (cada color, un grupo). <b>Aplicar:</b> calcula la agregación dentro de cada grupo. <b>Combinar:</b> junta los resultados en una tabla con una fila por grupo, ordenada por la clave. Cambia la columna de agrupar y la agregación para ver cómo cambia el resultado.');
      const FASES = ['La tabla original', '1. Separar: cada fila va a su grupo', '2. Aplicar: la agregación dentro de cada grupo', '3. Combinar: una fila por grupo'];
      function pintar() {
        const claves = [...new Set(DF.map((r) => r[S.por]))].sort();
        const color = (r) => `g${claves.indexOf(r[S.por])}`;
        const tabla = (filas, cols, cl) => `<div class="ei-np"><table><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.map((r) => `<tr class="${cl(r)}">${r.map((v) => `<td>${typeof v === 'number' ? String(+v.toFixed(2)).replace('.', ',') : v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        let html = '';
        if (S.fase === 0) html = tabla(DF, COLS, () => '');
        else if (S.fase === 1) html = claves.map((k) => tabla(DF.filter((r) => r[S.por] === k), COLS, color)).join('');
        else if (S.fase === 2) html = claves.map((k) => { const g = DF.filter((r) => r[S.por] === k); return tabla(g, COLS, color) + `<div class="ei-np__t">${S.agg}: <b>${String(+AGG[S.agg](g.map((r) => r[3])).toFixed(2)).replace('.', ',')}</b></div>`; }).join('');
        else html = tabla(claves.map((k) => [k, AGG[S.agg](DF.filter((r) => r[S.por] === k).map((r) => r[3]))]), [COLS[S.por], `nota (${S.agg})`], (r) => `g${claves.indexOf(r[0])}`);
        caja.innerHTML = html;
        bSig.disabled = S.fase === 3;
        ro.innerHTML = `<span>Fase <b data-fase>${FASES[S.fase]}</b></span><span><code>df.groupby("${COLS[S.por]}")["nota"].${S.agg}()</code></span>`;
      }
      pintar();
    },
  },
]);

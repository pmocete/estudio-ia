// Simuladores del tema 2 de BDA: constructor de consultas, GROUP BY paso a paso y tipos de JOIN, sobre la librería del tema.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const AUTORES = [
  { id: 1, nombre: 'Clara Vidal', pais: 'España' },
  { id: 2, nombre: 'Tomás Ferrer', pais: 'España' },
  { id: 3, nombre: 'Inés Duarte', pais: 'Portugal' },
  { id: 4, nombre: 'Marco Bellini', pais: 'Italia' },
  { id: 5, nombre: 'Lucía Ortega', pais: 'México' },
];
export const LIBROS = [
  { id: 1, titulo: 'El faro dormido', autor_id: 1, genero: 'novela', precio: 18.5, paginas: 320 },
  { id: 2, titulo: 'Cuentos de marea', autor_id: 1, genero: 'relatos', precio: 14.0, paginas: 180 },
  { id: 3, titulo: 'La ciudad de sal', autor_id: 2, genero: 'novela', precio: 21.0, paginas: 410 },
  { id: 4, titulo: 'Manual del huerto', autor_id: 2, genero: 'divulgación', precio: 24.9, paginas: 260 },
  { id: 5, titulo: 'Noches en Lisboa', autor_id: 3, genero: 'novela', precio: 19.9, paginas: 290 },
  { id: 6, titulo: 'Breve historia del pan', autor_id: 3, genero: 'divulgación', precio: 16.5, paginas: 150 },
  { id: 7, titulo: 'El último tranvía', autor_id: 4, genero: 'novela', precio: 17.0, paginas: 240 },
  { id: 8, titulo: 'Aprender a mirar', autor_id: null, genero: 'divulgación', precio: 12.0, paginas: 120 },
];
const COLS = ['id', 'titulo', 'autor_id', 'genero', 'precio', 'paginas'];
const NUM = new Set(['id', 'autor_id', 'precio', 'paginas']);

const fmt = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(2) : String(v));
const celda = (v, col) => (v === null || v === undefined ? '<td data-null>NULL</td>' : `<td>${esc(col && col.includes('precio') ? v.toFixed(2) : fmt(v))}</td>`);
const lit = (col, v) => (NUM.has(col) ? v : `'${v}'`);

/** Evalúa una condición WHERE con la semántica de SQL: cualquier comparación con NULL es «desconocido» (no pasa). */
export function cumple(fila, col, op, valor) {
  const x = fila[col];
  if (op === 'IS NULL') return x === null;
  if (op === 'IS NOT NULL') return x !== null;
  if (x === null) return false;
  const v = NUM.has(col) ? Number(valor) : String(valor);
  switch (op) {
    case '=': return x === v;
    case '<>': return x !== v;
    case '>': return x > v;
    case '<': return x < v;
    case '>=': return x >= v;
    case '<=': return x <= v;
    case 'LIKE': { // como SQLite: sin distinguir mayúsculas solo en las letras ASCII (É y é son distintas)
      const baja = (t) => String(t).replace(/[A-Z]/g, (c) => c.toLowerCase());
      const re = new RegExp('^' + baja(valor).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 's');
      return re.test(baja(x)); }
    default: return true;
  }
}

/** Consulta sobre LIBROS: columnas, condición opcional, orden y límite. Devuelve {filas, pasan} (pasan: índices que cumplen). */
export function consulta({ cols, where, orden, dir, limite }) {
  const pasan = LIBROS.map((f, i) => (!where || cumple(f, where.col, where.op, where.valor) ? i : -1)).filter((i) => i >= 0);
  let filas = pasan.map((i) => LIBROS[i]);
  if (orden) {
    filas = [...filas].sort((a, b) => {
      const x = a[orden], y = b[orden];
      if (x === y) return 0;
      if (x === null) return dir === 'DESC' ? 1 : -1; // en SQLite los NULL van primero en ASC
      if (y === null) return dir === 'DESC' ? -1 : 1;
      return (x < y ? -1 : 1) * (dir === 'DESC' ? -1 : 1);
    });
  }
  if (limite) filas = filas.slice(0, limite);
  return { filas: filas.map((f) => cols.map((c) => f[c])), pasan };
}

// ---------- 1. Constructor de consultas ----------

registerTopic({
  id: 'sql',
  simTab: 'SELECT … WHERE',
  simTitle: 'Construye una consulta sobre la tabla libros',
  initSim(el, SIM) {
    const S = { cols: new Set(['titulo', 'genero', 'precio']), wcol: 'precio', op: '<', valor: '20', conWhere: true, orden: 'precio', dir: 'ASC', limite: 0 };
    const rowC = SIM.row(el);
    for (const c of COLS) {
      const l = document.createElement('label'); l.className = 'ctrl ei-sim__check'; l.style.flex = '0 0 auto';
      l.innerHTML = `<input type="checkbox" ${S.cols.has(c) ? 'checked' : ''}><span><code>${c}</code></span>`;
      l.querySelector('input').addEventListener('change', (e) => { e.target.checked ? S.cols.add(c) : S.cols.delete(c); pintar(); });
      rowC.appendChild(l);
    }
    const rowW = SIM.row(el);
    const cw = document.createElement('label'); cw.className = 'ctrl ei-sim__check'; cw.style.flex = '0 0 auto';
    cw.innerHTML = '<input type="checkbox" checked><span>WHERE</span>';
    cw.querySelector('input').addEventListener('change', (e) => { S.conWhere = e.target.checked; pintar(); });
    rowW.appendChild(cw);
    SIM.select(rowW, 'Columna', COLS.map((c) => [c, c]), (v) => { S.wcol = v; pintar(); }).value = S.wcol;
    SIM.select(rowW, 'Operador', ['=', '<>', '>', '<', '>=', '<=', 'LIKE', 'IS NULL', 'IS NOT NULL'].map((o) => [o, o]), (v) => { S.op = v; pintar(); }).value = S.op;
    const wv = document.createElement('div'); wv.className = 'ctrl';
    wv.innerHTML = '<label>Valor</label><input type="text" value="20" style="min-height:44px;padding:8px;border-radius:10px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font:16px inherit">';
    wv.querySelector('input').addEventListener('input', (e) => { S.valor = e.target.value; pintar(); });
    rowW.appendChild(wv);
    const rowO = SIM.row(el);
    SIM.select(rowO, 'ORDER BY', [['', '(sin orden)'], ...COLS.map((c) => [c, c])], (v) => { S.orden = v; pintar(); }).value = S.orden;
    SIM.select(rowO, 'Sentido', [['ASC', 'ASC'], ['DESC', 'DESC']], (v) => { S.dir = v; pintar(); });
    SIM.slider(rowO, { label: 'LIMIT', min: 0, max: 8, step: 1, value: 0, fmt: (v) => (v ? v : 'sin límite') }, (v) => { S.limite = v; pintar(); });
    const sql = document.createElement('pre'); el.appendChild(sql);
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    SIM.note(el, 'Las filas tachadas son las que el <code>WHERE</code> descarta. Prueba <code>autor_id = 1</code>, <code>titulo LIKE El %</code> (sin comillas: el simulador las pone), o <code>autor_id = NULL</code> frente a <code>autor_id IS NULL</code>: comparar con NULL usando <code>=</code> nunca deja pasar ninguna fila. Con <code>ORDER BY</code> la tabla de abajo muestra el resultado ya ordenado.');
    function pintar() {
      const cols = COLS.filter((c) => S.cols.has(c));
      const usarCols = cols.length ? cols : COLS;
      const where = S.conWhere ? { col: S.wcol, op: S.op, valor: S.op === 'IS NULL' || S.op === 'IS NOT NULL' ? '' : S.valor } : null;
      const valorSql = where && where.op !== 'IS NULL' && where.op !== 'IS NOT NULL' ? ' ' + (where.valor.toUpperCase() === 'NULL' ? 'NULL' : lit(where.col, where.valor)) : '';
      sql.textContent = `SELECT ${cols.length ? cols.join(', ') : '*'}\nFROM libros` + (where ? `\nWHERE ${where.col} ${where.op}${valorSql}` : '') + (S.orden ? `\nORDER BY ${S.orden} ${S.dir}` : '') + (S.limite ? `\nLIMIT ${S.limite}` : '') + ';';
      const w = where && where.valor.toUpperCase() === 'NULL' && !where.op.startsWith('IS') ? { ...where, valor: null } : where;
      const invalido = w && w.valor !== null && NUM.has(w.col) && !['IS NULL', 'IS NOT NULL', 'LIKE'].includes(w.op) && (w.valor.trim() === '' || Number.isNaN(Number(w.valor)));
      if (invalido) { ro.innerHTML = `<span>La columna <b>${w.col}</b> es numérica: escribe un número como valor (o NULL).</span>`; caja.innerHTML = ''; return; }
      const r = w && w.valor === null ? { filas: [], pasan: [] } : consulta({ cols: usarCols, where: w, orden: S.orden, dir: S.dir, limite: S.limite });
      ro.innerHTML = `<span>Filas en la tabla <b>${LIBROS.length}</b></span><span>Cumplen el WHERE <b data-cumplen>${r.pasan.length}</b></span><span>Filas del resultado <b data-filas>${r.filas.length}</b></span>`;
      if (S.orden || S.limite) {
        caja.innerHTML = `<table class="ei-datos"><thead><tr>${usarCols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${r.filas.map((f) => `<tr>${f.map((v, i) => celda(v, usarCols[i])).join('')}</tr>`).join('') || `<tr><td colspan="${usarCols.length}">(ninguna fila)</td></tr>`}</tbody></table>`;
      } else {
        const pasa = new Set(r.pasan);
        caja.innerHTML = `<table class="ei-datos"><thead><tr>${usarCols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${LIBROS.map((f, i) => `<tr ${pasa.has(i) ? '' : 'data-fuera'}>${usarCols.map((c) => celda(f[c], c)).join('')}</tr>`).join('')}</tbody></table>`;
      }
    }
    pintar();
  },
});

// ---------- 2. GROUP BY paso a paso ----------

const AGG = {
  'COUNT(*)': (g) => g.length,
  'SUM(paginas)': (g) => g.reduce((s, f) => s + f.paginas, 0),
  'AVG(precio)': (g) => g.reduce((s, f) => s + f.precio, 0) / g.length,
  'MAX(precio)': (g) => Math.max(...g.map((f) => f.precio)),
  'COUNT(autor_id)': (g) => g.filter((f) => f.autor_id !== null).length,
};

/** Resultado de SELECT col, agg FROM libros [WHERE precio < 20] GROUP BY col [HAVING COUNT(*) >= 2]. */
export function agrupar({ col, agg, where, having }) {
  const filas = LIBROS.filter((f) => !where || f.precio < 20);
  const grupos = new Map();
  for (const f of filas) { const k = f[col]; grupos.set(k, [...(grupos.get(k) ?? []), f]); }
  const res = [...grupos].map(([k, g]) => ({ clave: k, n: g.length, valor: AGG[agg](g), pasa: !having || g.length >= 2 }));
  return { filas, grupos, res };
}

addSims('sql', [{
  tab: 'GROUP BY',
  title: 'WHERE, GROUP BY y HAVING, paso a paso',
  init(el, SIM) {
    const S = { col: 'genero', agg: 'COUNT(*)', where: false, having: false, paso: 0 };
    const PASOS = ['FROM libros', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT'];
    const row = SIM.row(el);
    SIM.select(row, 'Agrupar por', [['genero', 'genero'], ['autor_id', 'autor_id']], (v) => { S.col = v; pintar(); });
    SIM.select(row, 'Función', Object.keys(AGG).map((k) => [k, k]), (v) => { S.agg = v; pintar(); });
    const row2 = SIM.row(el);
    for (const [k, t] of [['where', 'WHERE precio < 20'], ['having', 'HAVING COUNT(*) >= 2']]) {
      const l = document.createElement('label'); l.className = 'ctrl ei-sim__check'; l.style.flex = '0 0 auto';
      l.innerHTML = `<input type="checkbox"><span><code>${t}</code></span>`;
      l.querySelector('input').addEventListener('change', (e) => { S[k] = e.target.checked; pintar(); });
      row2.appendChild(l);
    }
    const row3 = SIM.row(el);
    SIM.button(row3, '◀ Anterior', () => { S.paso = Math.max(0, S.paso - 1); pintar(); });
    SIM.button(row3, 'Siguiente paso ▶', () => { S.paso = Math.min(4, S.paso + 1); pintar(); }, 'sig');
    const sql = document.createElement('pre'); el.appendChild(sql);
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    const expl = SIM.note(el, '');
    const C = SIM.col();
    function pintar() {
      const { filas, grupos, res } = agrupar(S);
      sql.textContent = `SELECT ${S.col}, ${S.agg}\nFROM libros` + (S.where ? '\nWHERE precio < 20' : '') + `\nGROUP BY ${S.col}` + (S.having ? '\nHAVING COUNT(*) >= 2' : '') + ';';
      const claves = [...grupos.keys()];
      const colorDe = (k) => C.cls[claves.indexOf(k) % C.cls.length];
      ro.innerHTML = `<span>Paso <b data-paso>${PASOS[S.paso]}</b></span><span>Filas <b>${S.paso >= 1 ? filas.length : LIBROS.length}</b></span>${S.paso >= 2 ? `<span>Grupos <b data-grupos>${S.paso >= 3 ? res.filter((r) => r.pasa).length : res.length}</b></span>` : ''}`;
      const vivas = new Set(filas.map((f) => f.id));
      if (S.paso <= 1) {
        caja.innerHTML = `<table class="ei-datos"><thead><tr><th>titulo</th><th>${S.col}</th><th>precio</th><th>paginas</th></tr></thead><tbody>${LIBROS.map((f) => `<tr ${S.paso === 1 && !vivas.has(f.id) ? 'data-fuera' : ''}><td>${esc(f.titulo)}</td>${celda(f[S.col])}${celda(f.precio, 'precio')}${celda(f.paginas)}</tr>`).join('')}</tbody></table>`;
      } else if (S.paso === 2) {
        caja.innerHTML = `<table class="ei-datos"><thead><tr><th>grupo (${S.col})</th><th>titulo</th><th>precio</th><th>paginas</th></tr></thead><tbody>${[...grupos].map(([k, g]) => g.map((f) => `<tr data-grupo style="--grupo:${colorDe(k)}">${celda(k)}<td>${esc(f.titulo)}</td>${celda(f.precio, 'precio')}${celda(f.paginas)}</tr>`).join('')).join('')}</tbody></table>`;
      } else {
        caja.innerHTML = `<table class="ei-datos"><thead><tr><th>${S.col}</th>${S.paso === 3 && S.agg !== 'COUNT(*)' ? '<th>COUNT(*)</th>' : ''}<th>${S.agg}</th></tr></thead><tbody>${res.filter((r) => S.paso === 3 || r.pasa).map((r) => `<tr data-grupo style="--grupo:${colorDe(r.clave)}" ${S.paso === 3 && !r.pasa ? 'data-fuera' : ''}>${celda(r.clave)}${S.paso === 3 && S.agg !== 'COUNT(*)' ? `<td>${r.n}</td>` : ''}${celda(r.valor, S.agg)}</tr>`).join('')}</tbody></table>`;
      }
      expl.innerHTML = [
        'Se parte de la tabla entera.',
        S.where ? 'El <code>WHERE</code> se aplica a cada <b>fila</b>, antes de que existan los grupos: tacha los libros de 20 € o más.' : 'No hay <code>WHERE</code>: pasan todas las filas.',
        `<code>GROUP BY ${S.col}</code> reparte las filas que quedan en grupos con el mismo valor de <code>${S.col}</code>.` + (S.col === 'autor_id' ? ' Los libros con autor NULL forman <b>su propio grupo</b>.' : ''),
        S.having ? 'El <code>HAVING</code> se aplica a cada <b>grupo</b>, ya calculados sus agregados: tacha los que tienen menos de 2 filas.' : 'No hay <code>HAVING</code>: pasan todos los grupos.',
        `El <code>SELECT</code> deja una fila por grupo: la clave y <code>${S.agg}</code> calculado sobre las filas de ese grupo. Los grupos salen aquí en el orden en que aparecen; sin <code>ORDER BY</code>, cada gestor los devuelve en el orden que quiera.`,
      ][S.paso];
    }
    pintar();
  },
},

// ---------- 3. Tipos de JOIN ----------

{
  tab: 'JOIN',
  title: 'autores JOIN libros: qué pasa con las filas sin pareja',
  init(el, SIM) {
    const S = { tipo: 'INNER' };
    const row = SIM.row(el);
    SIM.select(row, 'Tipo de JOIN', [['INNER', 'INNER JOIN'], ['LEFT', 'LEFT JOIN'], ['RIGHT', 'RIGHT JOIN'], ['FULL', 'FULL JOIN'], ['CROSS', 'CROSS JOIN']], (v) => { S.tipo = v; pintar(); });
    const sql = document.createElement('pre'); el.appendChild(sql);
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    SIM.note(el, 'La autora Lucía Ortega no tiene libros, y el libro «Aprender a mirar» no tiene autor (<code>autor_id</code> es NULL). <b>INNER</b> los deja fuera a los dos; <b>LEFT</b> conserva todos los autores (la tabla de la izquierda); <b>RIGHT</b>, todos los libros; <b>FULL</b>, todo. Donde falta pareja, las columnas de la otra tabla salen a NULL. <b>CROSS</b> no usa condición y combina cada autor con cada libro.');
    function pintar() {
      sql.textContent = S.tipo === 'CROSS' ? 'SELECT a.nombre, l.titulo\nFROM autores a\nCROSS JOIN libros l;' : `SELECT a.nombre, l.titulo\nFROM autores a\n${S.tipo} JOIN libros l ON l.autor_id = a.id;`;
      const filas = unir(S.tipo);
      ro.innerHTML = `<span>Filas del resultado <b data-filas>${filas.length}</b></span><span>Con algún NULL <b>${filas.filter(([a, l]) => a === null || l === null).length}</b></span>`;
      caja.innerHTML = `<table class="ei-datos"><thead><tr><th>a.nombre</th><th>l.titulo</th></tr></thead><tbody>${filas.map(([a, l]) => `<tr>${celda(a)}${celda(l)}</tr>`).join('')}</tbody></table>`;
    }
    pintar();
  },
}]);

/** Filas [nombre, titulo] de autores <tipo> JOIN libros ON libros.autor_id = autores.id. */
export function unir(tipo) {
  if (tipo === 'CROSS') return AUTORES.flatMap((a) => LIBROS.map((l) => [a.nombre, l.titulo]));
  const res = [];
  for (const a of AUTORES) {
    const suyos = LIBROS.filter((l) => l.autor_id === a.id);
    for (const l of suyos) res.push([a.nombre, l.titulo]);
    if (!suyos.length && (tipo === 'LEFT' || tipo === 'FULL')) res.push([a.nombre, null]);
  }
  if (tipo === 'RIGHT' || tipo === 'FULL') for (const l of LIBROS) if (!AUTORES.some((a) => a.id === l.autor_id)) res.push([null, l.titulo]);
  return res;
}

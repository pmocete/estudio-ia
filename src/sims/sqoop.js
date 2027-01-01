// Simuladores del tema 9 de BDA: el reparto entre mappers, la importación incremental y los modos de exportación.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Límites de los m trozos de igual anchura entre min y max (con enteros, como Sqoop: anchura entera y el resto a los primeros). */
export function limites(min, max, m, entera = true) {
  const l = [];
  if (!entera) { for (let i = 0; i < m; i++) l.push(min + ((max - min) * i) / m); l.push(max); return l; }
  // Como el IntegerSplitter de Sqoop: anchura entera y el resto repartido, de uno en uno, entre los primeros trozos.
  const anchura = Math.floor((max - min) / m), resto = (max - min) % m;
  l.push(min);
  for (let i = 0; i < m; i++) l.push(l[i] + anchura + (i < resto ? 1 : 0));
  return l;
}

/** Cuántos valores caen en cada trozo (el último incluye el máximo). */
export function contar(valores, m, entera = true) {
  const min = Math.min(...valores), max = Math.max(...valores), l = limites(min, max, m, entera);
  return Array.from({ length: m }, (_, i) => valores.filter((v) => v >= l[i] && (i === m - 1 ? v <= l[i + 1] : v < l[i + 1])).length);
}

const COLUMNAS = {
  huecos: { nombre: 'id (con huecos)', col: 'id', entera: true, valores: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 500, 501, 502, 1000] },
  seguido: { nombre: 'id (seguidos)', col: 'id', entera: true, valores: Array.from({ length: 16 }, (_, i) => i + 1) },
  gasto: { nombre: 'gasto', col: 'gasto', entera: false, valores: [120.5, 80, 310.25, 45, 199.9, 0, 150, 75.5, 220, 60, 95.75, 130, 410, 55, 88.8, 300] },
};

registerTopic({
  id: 'sqoop',
  simTab: 'Reparto entre mappers',
  simTitle: 'Cómo parte Sqoop una tabla entre mappers',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { col: 'huecos', m: 4 };
    const row = SIM.row(el);
    const sel = SIM.select(row, '--split-by', Object.entries(COLUMNAS).map(([k, v]) => [k, v.nombre]), (v) => { S.col = v; pintar(); });
    sel.value = S.col;
    SIM.slider(row, { label: 'Mappers (-m)', min: 1, max: 8, step: 1, value: S.m, fmt: (v) => String(v) }, (v) => { S.m = v; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.3, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Filas que lee cada mapper');
    const term = document.createElement('pre'); term.className = 'ei-codigo'; el.appendChild(term);
    SIM.note(el, 'Los 16 clientes de la práctica. Sqoop parte el intervalo entre el mínimo y el máximo en trozos de <b>igual anchura</b>, sin mirar cuántas filas caen en cada uno. Compara los ids con huecos con los ids seguidos.');
    const fmt = (v, entera) => (entera ? String(v) : v.toFixed(2));
    function pintar() {
      const c = COLUMNAS[S.col], n = contar(c.valores, S.m, c.entera), l = limites(Math.min(...c.valores), Math.max(...c.valores), S.m, c.entera);
      const ideal = c.valores.length / S.m, peor = Math.max(...n);
      ro.innerHTML = `<span>Filas del mapper más cargado <b data-peor>${peor}</b></span><span>Reparto ideal <b>${ideal.toFixed(1)}</b></span><span>Mappers sin trabajo <b data-vacios>${n.filter((x) => x === 0).length}</b></span>`;
      term.textContent = [`SELECT MIN(${c.col}), MAX(${c.col}) FROM clientes;   -- ${fmt(l[0], c.entera)}, ${fmt(l[S.m], c.entera)}`, '',
        ...n.map((k, i) => `mapper ${i}: WHERE ${c.col} >= ${fmt(l[i], c.entera)} AND ${c.col} ${i === S.m - 1 ? '<=' : '<'} ${fmt(l[i + 1], c.entera)}   -> ${k} fila${k === 1 ? '' : 's'}`)].join('\n');
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const c = COLUMNAS[S.col], n = contar(c.valores, S.m, c.entera), max = c.valores.length;
      const bw = (w - 20) / S.m;
      ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center';
      n.forEach((k, i) => {
        const bh = ((h - 30) * k) / max;
        ctx.fillStyle = k === Math.max(...n) && S.m > 1 ? C.mid : C.c1;
        ctx.fillRect(10 + i * bw + 4, h - 18 - bh, bw - 8, bh);
        ctx.fillStyle = C.ink; ctx.fillText(String(k), 10 + i * bw + bw / 2, h - 22 - bh);
        ctx.fillStyle = C.muted; ctx.fillText(`m${i}`, 10 + i * bw + bw / 2, h - 4);
      });
      ctx.strokeStyle = C.line; ctx.setLineDash([4, 3]);
      const yi = h - 18 - ((h - 30) * (max / S.m)) / max;
      ctx.beginPath(); ctx.moveTo(10, yi); ctx.lineTo(w - 10, yi); ctx.stroke(); ctx.setLineDash([]);
    }
    pintar();
  },
});

/** Estado del simulador incremental: tabla de la base de datos (id -> versión, momento) y copia en HDFS. */
export function nuevoIncremental() {
  const bd = {}; for (let id = 1; id <= 5; id++) bd[id] = { v: 1, t: 0 };
  return { bd, hdfs: [], reloj: 0, last: { append: 0, lastmodified: -1 }, sig: 6, importaciones: 0 };
}

/** Ejecuta una importación incremental. Devuelve cuántas filas ha traído. */
export function importar(st, modo) {
  st.reloj++;
  let traidas;
  if (modo === 'append') {
    traidas = Object.keys(st.bd).map(Number).filter((id) => id > st.last.append);
    for (const id of traidas) st.hdfs.push({ id, v: st.bd[id].v, parte: st.importaciones });
    if (traidas.length) st.last.append = Math.max(...traidas);
  } else {
    traidas = Object.keys(st.bd).map(Number).filter((id) => st.bd[id].t > st.last.lastmodified);
    for (const id of traidas) { st.hdfs = st.hdfs.filter((f) => f.id !== id); st.hdfs.push({ id, v: st.bd[id].v, parte: st.importaciones }); }
    if (st.importaciones > 0) for (const f of st.hdfs) f.parte = 'r'; // el paso de fusión reescribe todo con reducers
    st.last.lastmodified = st.reloj;
  }
  st.hdfs.sort((a, b) => a.id - b.id);
  st.importaciones++;
  return traidas.length;
}

/** Exporta filas [id, nombre] a una tabla {id: nombre}. */
export function exportar(tabla, filas, modo) {
  const res = { tabla: { ...tabla }, error: null, estado: {} };
  if (modo === 'insert') {
    const rep = filas.find(([id]) => id in tabla);
    if (rep) { res.error = `Duplicate entry '${rep[0]}' for key 'PRIMARY'`; res.tabla = { ...tabla }; return res; }
  }
  for (const [id, nombre] of filas) {
    if (id in tabla) { if (modo === 'insert') continue; res.tabla[id] = nombre; res.estado[id] = 'actualizada'; }
    else if (modo === 'updateonly') res.estado[id] = 'ignorada';
    else { res.tabla[id] = nombre; res.estado[id] = 'insertada'; }
  }
  return res;
}

addSims('sqoop', [{
  tab: 'Importación incremental',
  title: 'append frente a lastmodified',
  init(el, SIM) {
    let st = nuevoIncremental(); let modo = 'append'; let msg = 'La tabla tiene 5 filas y todavía no se ha importado nada.';
    const row = SIM.row(el);
    const sel = SIM.select(row, '--incremental', [['append', 'append (--check-column id)'], ['lastmodified', 'lastmodified --merge-key id']], (v) => { modo = v; pintar(); });
    sel.value = modo;
    const row2 = SIM.row(el);
    SIM.button(row2, 'INSERT una fila', () => { st.reloj++; st.bd[st.sig] = { v: 1, t: st.reloj }; msg = `Insertada la fila ${st.sig++} en la base de datos.`; pintar(); });
    SIM.button(row2, 'UPDATE la fila 2', () => { st.reloj++; st.bd[2].v++; st.bd[2].t = st.reloj; msg = `La fila 2 pasa a la versión ${st.bd[2].v} en la base de datos.`; pintar(); });
    SIM.button(row2, 'sqoop import', () => { const n = importar(st, modo); msg = `Importación ${modo}: ${n} fila${n === 1 ? '' : 's'} traída${n === 1 ? '' : 's'}.`; pintar(); });
    SIM.button(row2, 'Empezar de nuevo', () => { st = nuevoIncremental(); msg = 'De vuelta al principio.'; pintar(); });
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    const nota = SIM.note(el, '');
    function pintar() {
      const ids = Object.keys(st.bd).map(Number);
      const obsoletas = st.hdfs.filter((f) => f.v !== st.bd[f.id].v).length;
      const faltan = ids.filter((id) => !st.hdfs.some((f) => f.id === id && f.v === st.bd[id].v)).length;
      const last = modo === 'append' ? st.last.append : st.last.lastmodified < 0 ? '(ninguno)' : `t=${st.last.lastmodified}`;
      ro.innerHTML = `<span>--last-value <b data-last>${last}</b></span><span>Filas en HDFS <b>${st.hdfs.length}</b></span><span>Versiones viejas en HDFS <b data-viejas>${obsoletas}</b></span><span>Filas al día que faltan en HDFS <b data-faltan>${faltan}</b></span>`;
      const bd = ids.map((id) => `<tr><td>${id}</td><td>v${st.bd[id].v}</td><td>t=${st.bd[id].t}</td></tr>`).join('');
      const hd = st.hdfs.map((f) => `<tr><td>${f.id}</td><td style="${f.v !== st.bd[f.id].v ? 'color:var(--bad)' : ''}">v${f.v}</td><td><code>${f.parte === 'r' ? 'part-r-00000' : `part-m-${String(f.parte).padStart(5, '0')}`}</code></td></tr>`).join('') || '<tr><td colspan="3"><em>(vacío)</em></td></tr>';
      caja.innerHTML = `<div style="display:flex;gap:1rem;flex-wrap:wrap"><table class="ei-datos"><thead><tr><th colspan="3">Base de datos</th></tr><tr><th>id</th><th>versión</th><th>modificado</th></tr></thead><tbody>${bd}</tbody></table><table class="ei-datos"><thead><tr><th colspan="3">HDFS</th></tr><tr><th>id</th><th>versión</th><th>fichero</th></tr></thead><tbody>${hd}</tbody></table></div>`;
      nota.innerHTML = `${esc(msg)}<br>En rojo, copias en HDFS que ya no coinciden con la base de datos. <code>append</code> solo mira si el id ha crecido; <code>lastmodified</code> mira la fecha de modificación y, con <code>--merge-key</code>, sustituye la versión vieja.`;
    }
    pintar();
  },
},

{
  tab: 'Exportar',
  title: 'Los modos de sqoop export',
  init(el, SIM) {
    const TABLA = { 10: 'Administración (viejo)', 50: 'Envíos' };
    const FILAS = [[10, 'Administración'], [20, 'Marketing'], [30, 'Compras']];
    let tabla = { ...TABLA }, modo = 'insert', ultimo = null;
    const row = SIM.row(el);
    const sel = SIM.select(row, 'Modo', [['insert', 'Por defecto (INSERT)'], ['updateonly', '--update-key id --update-mode updateonly'], ['allowinsert', '--update-key id --update-mode allowinsert']], (v) => { modo = v; });
    sel.value = modo;
    SIM.button(row, 'sqoop export', () => { ultimo = exportar(tabla, FILAS, modo); tabla = ultimo.tabla; pintar(); });
    SIM.button(row, 'Empezar de nuevo', () => { tabla = { ...TABLA }; ultimo = null; pintar(); });
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    const nota = SIM.note(el, '');
    function pintar() {
      const est = ultimo ? ultimo.estado : {};
      const hd = FILAS.map(([id, n]) => `<tr><td>${id}</td><td>${esc(n)}</td><td>${est[id] ? `<b>${est[id]}</b>` : ''}</td></tr>`).join('');
      const bd = Object.keys(tabla).map(Number).sort((a, b) => a - b).map((id) => `<tr><td>${id}</td><td data-fila="${id}">${esc(tabla[id])}</td></tr>`).join('');
      caja.innerHTML = `<div style="display:flex;gap:1rem;flex-wrap:wrap"><table class="ei-datos"><thead><tr><th colspan="3">HDFS: /export/departamentos</th></tr><tr><th>id</th><th>nombre</th><th>resultado</th></tr></thead><tbody>${hd}</tbody></table><table class="ei-datos"><thead><tr><th colspan="2">Tabla DEPARTAMENTOS</th></tr><tr><th>id</th><th>nombre</th></tr></thead><tbody>${bd}</tbody></table></div>`;
      nota.innerHTML = ultimo?.error
        ? `<b style="color:var(--bad)">El trabajo falla: ${esc(ultimo.error)}.</b> Aquí todo va en una transacción y no se guarda nada; en una exportación grande, las transacciones ya confirmadas sí se quedarían (para evitarlo está <code>--staging-table</code>).`
        : 'La fila 10 ya existe en la tabla; la 20 y la 30 no. Prueba los tres modos, y repite la exportación por defecto dos veces.';
    }
    pintar();
  },
}]);

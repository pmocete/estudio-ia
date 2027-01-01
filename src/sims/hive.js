// Simuladores del tema 8 de BDA: los modos del metastore, tablas internas y externas, y ORDER/SORT/DISTRIBUTE/CLUSTER BY.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Cajas (coordenadas de 0 a 1) y líneas del esquema de un modo del metastore con n clientes. */
export function esquema(modo, n) {
  const cajas = [], lineas = [];
  const caja = (x, y, w, h, t, tipo = 'normal') => { cajas.push({ x, y, w, h, t, tipo }); return cajas.length - 1; };
  const ancho = 0.9 / n, m = 0.05;
  if (modo === 'embebido') {
    for (let i = 0; i < n; i++) {
      const x = m + i * ancho, w = ancho - 0.03, mal = i > 0 ? 'error' : 'normal';
      caja(x, 0.04, w, 0.92, `JVM del proceso ${i + 1}`, 'grupo');
      const d = caja(x + 0.02, 0.16, w - 0.04, 0.18, 'Hive (driver)', mal);
      const ms = caja(x + 0.02, 0.44, w - 0.04, 0.18, 'Metastore', mal);
      const db = caja(x + 0.02, 0.72, w - 0.04, 0.18, i > 0 ? 'Derby: ¡bloqueada!' : 'Derby (metastore_db)', mal);
      lineas.push([d, ms], [ms, db]);
    }
  } else if (modo === 'local') {
    const db = caja(0.35, 0.78, 0.3, 0.17, 'MySQL / PostgreSQL', 'bd');
    for (let i = 0; i < n; i++) {
      const x = m + i * ancho, w = ancho - 0.03;
      caja(x, 0.04, w, 0.6, `JVM del proceso ${i + 1}`, 'grupo');
      const d = caja(x + 0.02, 0.15, w - 0.04, 0.17, 'Hive (driver)');
      const ms = caja(x + 0.02, 0.4, w - 0.04, 0.17, 'Metastore');
      lineas.push([d, ms], [ms, db]);
    }
  } else {
    const anchoC = 0.9 / (n + 1);
    const hs2 = caja(0.08, 0.32, 0.45, 0.15, 'HiveServer2 (puerto 10000)');
    const ms = caja(0.3, 0.58, 0.4, 0.15, 'Servicio metastore (9083)');
    const db = caja(0.35, 0.82, 0.3, 0.14, 'MySQL / PostgreSQL', 'bd');
    for (let i = 0; i < n; i++) lineas.push([caja(m + i * anchoC, 0.04, anchoC - 0.03, 0.14, `Beeline ${i + 1}`), hs2]);
    lineas.push([caja(m + n * anchoC, 0.04, anchoC - 0.03, 0.14, 'Spark'), ms]);
    lineas.push([hs2, ms], [ms, db]);
  }
  return { cajas, lineas };
}

registerTopic({
  id: 'hive',
  simTab: 'Metastore',
  simTitle: 'Los tres modos del metastore',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { modo: 'embebido', n: 1 };
    const row = SIM.row(el);
    const sel = SIM.select(row, 'Modo', [['embebido', 'Embebido'], ['local', 'Local'], ['remoto', 'Remoto']], (v) => { S.modo = v; pintar(); });
    sel.value = S.modo;
    SIM.slider(row, { label: 'Procesos de Hive a la vez', min: 1, max: 3, step: 1, value: 1, fmt: (v) => String(v) }, (v) => { S.n = v; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.5, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Procesos de Hive y del metastore, y quién se conecta con quién');
    const nota = SIM.note(el, '');
    const NOTAS = {
      embebido: 'Todo va en un solo proceso Java, y Derby guarda los metadatos en la carpeta <code>metastore_db</code> del directorio desde el que arrancas. Derby solo deja abrir esa carpeta a un proceso: el segundo falla. (Un solo HiveServer2 con Derby embebido sí podría atender varias sesiones, porque es un único proceso.)',
      local: 'Cada sesión lleva su propio metastore dentro, pero todas comparten una base de datos externa por JDBC. Cada cliente necesita la contraseña de la base de datos.',
      remoto: 'El metastore es un servicio aparte: solo él habla con la base de datos. HiveServer2 atiende a los clientes (Beeline, JDBC) y otros programas, como Spark, leen las mismas tablas preguntando al metastore.',
    };
    function pintar() {
      const java = S.modo === 'remoto' ? 2 : S.n;
      const conex = S.modo === 'remoto' ? 1 : S.modo === 'local' ? S.n : 1;
      ro.innerHTML = `<span>Procesos Java de Hive <b>${java}</b></span><span>Conexiones a la base de datos <b>${conex}</b></span><span>Procesos que funcionan <b data-ok>${S.modo === 'embebido' ? 1 : S.n} de ${S.n}</b></span>`;
      nota.innerHTML = NOTAS[S.modo];
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const { cajas, lineas } = esquema(S.modo, S.n);
      const centro = (c) => [(c.x + c.w / 2) * w, (c.y + c.h / 2) * h];
      ctx.strokeStyle = C.muted; ctx.lineWidth = 1.5;
      for (const [a, b] of lineas) {
        const A = cajas[a], B = cajas[b]; const [x1] = centro(A), [x2] = centro(B);
        ctx.beginPath(); ctx.moveTo(x1, (A.y + A.h) * h); ctx.lineTo(x2, B.y * h); ctx.stroke();
      }
      ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const c of cajas) {
        const x = c.x * w, y = c.y * h, cw = c.w * w, ch = c.h * h;
        if (c.tipo === 'grupo') { ctx.setLineDash([4, 3]); ctx.strokeStyle = C.line; ctx.strokeRect(x, y, cw, ch); ctx.setLineDash([]); ctx.fillStyle = C.muted; ctx.textBaseline = 'top'; ctx.fillText(c.t, x + cw / 2, y + 4); ctx.textBaseline = 'middle'; continue; }
        ctx.fillStyle = c.tipo === 'error' ? C.bad : c.tipo === 'bd' ? C.c2 : C.c1; ctx.globalAlpha = 0.18; ctx.fillRect(x, y, cw, ch); ctx.globalAlpha = 1;
        ctx.strokeStyle = c.tipo === 'error' ? C.bad : c.tipo === 'bd' ? C.c2 : C.c1; ctx.strokeRect(x, y, cw, ch);
        ctx.fillStyle = C.ink; ctx.fillText(c.t, x + cw / 2, y + ch / 2, cw - 6);
      }
    }
    pintar();
  },
});

/** Estado de HDFS y del metastore para el simulador de tablas. */
export function nuevoEstado() { return { hdfs: ['/entrada/ventas.csv'], meta: {} }; }

const LOCATION = { interna: '/user/hive/warehouse/ventas', externa: '/datos/ventas' };

/** Ejecuta una acción sobre el estado y devuelve [sentencia, mensaje]. */
export function accion(st, que, tipo) {
  const t = st.meta.ventas;
  if (que === 'crear') {
    const sql = tipo === 'externa' ? "CREATE EXTERNAL TABLE ventas (…) LOCATION '/datos/ventas';" : 'CREATE TABLE ventas (…);';
    if (t) return [sql, 'Error: la tabla ventas ya existe.'];
    st.meta.ventas = { tipo, location: LOCATION[tipo] };
    if (!st.hdfs.includes(LOCATION[tipo])) st.hdfs.push(LOCATION[tipo]);
    return [sql, `Tabla ${tipo} creada. El metastore apunta su carpeta: ${LOCATION[tipo]}.`];
  }
  if (que === 'cargar') {
    const sql = "LOAD DATA INPATH '/entrada/ventas.csv' INTO TABLE ventas;";
    if (!t) return [sql, 'Error: la tabla ventas no existe.'];
    if (!st.hdfs.includes('/entrada/ventas.csv')) return [sql, 'Error: /entrada/ventas.csv no existe (se movió en la carga anterior).'];
    let destino = `${t.location}/ventas.csv`, k = 1;
    while (st.hdfs.includes(destino)) destino = `${t.location}/ventas_copy_${k++}.csv`;
    st.hdfs = st.hdfs.filter((r) => r !== '/entrada/ventas.csv'); st.hdfs.push(destino);
    return [sql, `El fichero se ha MOVIDO a ${destino}. Nadie ha mirado su contenido.`];
  }
  if (que === 'borrar') {
    const sql = 'DROP TABLE ventas;';
    if (!t) return [sql, 'Error: la tabla ventas no existe.'];
    delete st.meta.ventas;
    if (t.tipo === 'interna') { st.hdfs = st.hdfs.filter((r) => r !== t.location && !r.startsWith(`${t.location}/`)); return [sql, 'Tabla interna borrada: se va la descripción del metastore y también su carpeta con los datos.']; }
    return [sql, `Tabla externa borrada: se va la descripción, pero ${t.location} y sus ficheros siguen en HDFS.`];
  }
  if (que === 'subir') {
    const sql = '$ hdfs dfs -put ventas.csv /entrada/';
    if (st.hdfs.includes('/entrada/ventas.csv')) return [sql, 'put: `/entrada/ventas.csv\': File exists'];
    st.hdfs.push('/entrada/ventas.csv');
    return [sql, 'Fichero subido a /entrada.'];
  }
  return ['', ''];
}

/** Reparte FILAS entre n reducers según la cláusula. Devuelve un array de n listas de filas. */
export const FILAS = [['Ana', 35], ['Luis', 12], ['Marta', 90], ['Pedro', 9], ['Ana', 8], ['Elena', 150], ['Luis', 22], ['Marta', 47], ['Ana', 5], ['Pedro', 20]];
const hash = (s) => { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } return x; }; // FNV-1a
export function repartir(clausula, n) {
  const sal = Array.from({ length: clausula === 'order' ? 1 : n }, () => []);
  FILAS.forEach((f, i) => {
    const r = clausula === 'order' ? 0 : clausula === 'sort' ? i % n : hash(f[0]) % n;
    sal[r].push(f);
  });
  const porImporte = (a, b) => a[1] - b[1];
  for (const s of sal) {
    if (clausula === 'order' || clausula === 'sort') s.sort(porImporte);
    else if (clausula === 'distsort') s.sort((a, b) => a[0].localeCompare(b[0]) || a[1] - b[1]);
    else if (clausula === 'cluster') s.sort((a, b) => a[0].localeCompare(b[0]));
  }
  return sal;
}

addSims('hive', [{
  tab: 'Internas y externas',
  title: 'Qué pasa en HDFS al crear, cargar y borrar una tabla',
  init(el, SIM) {
    let st = nuevoEstado(); let tipo = 'interna';
    let log = ['-- Hay un fichero en /entrada/ventas.csv y todavía ninguna tabla.'];
    const row = SIM.row(el);
    const sel = SIM.select(row, 'Tipo de tabla', [['interna', 'Interna (gestionada)'], ['externa', 'Externa']], (v) => { tipo = v; });
    sel.value = tipo;
    const hacer = (que) => () => { const [sql, msg] = accion(st, que, tipo); log.push(sql, `-- ${msg}`); log = log.slice(-10); pintar(); };
    const row2 = SIM.row(el);
    SIM.button(row2, 'CREATE', hacer('crear'));
    SIM.button(row2, 'LOAD DATA INPATH', hacer('cargar'));
    SIM.button(row2, 'DROP TABLE', hacer('borrar'));
    SIM.button(row2, 'hdfs dfs -put otra vez', hacer('subir'));
    SIM.button(row2, 'Empezar de nuevo', () => { st = nuevoEstado(); log = ['-- De vuelta al principio.']; pintar(); });
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    const term = document.createElement('pre'); term.className = 'ei-codigo'; el.appendChild(term);
    function pintar() {
      const t = st.meta.ventas;
      const meta = t ? `<code>ventas</code>: ${t.tipo}, LOCATION <code>${esc(t.location)}</code>` : '<em>(sin tablas)</em>';
      const arbol = [...st.hdfs].sort().map((r) => `<code>${esc(r)}</code>`).join('<br>') || '<em>(vacío)</em>';
      caja.innerHTML = `<table class="ei-datos"><thead><tr><th>Metastore</th><th>HDFS</th></tr></thead><tbody><tr><td data-meta>${meta}</td><td data-hdfs>${arbol}</td></tr></tbody></table>`;
      term.textContent = log.join('\n');
    }
    pintar();
  },
},

{
  tab: 'Ordenar y repartir',
  title: 'ORDER BY, SORT BY, DISTRIBUTE BY y CLUSTER BY',
  init(el, SIM) {
    const S = { cl: 'order', n: 2 };
    const SQL = { order: 'ORDER BY importe', sort: 'SORT BY importe', dist: 'DISTRIBUTE BY cliente', distsort: 'DISTRIBUTE BY cliente SORT BY cliente, importe', cluster: 'CLUSTER BY cliente' };
    const row = SIM.row(el);
    const sel = SIM.select(row, 'Cláusula', Object.entries(SQL), (v) => { S.cl = v; pintar(); });
    sel.value = S.cl;
    SIM.slider(row, { label: 'Reducers', min: 1, max: 3, step: 1, value: S.n, fmt: (v) => String(v) }, (v) => { S.n = v; pintar(); });
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    SIM.note(el, 'Cada columna es el fichero de salida de un reducer (<code>000000_0</code>, <code>000001_0</code>…); el resultado completo es leerlos uno detrás de otro. El reparto de <code>DISTRIBUTE BY</code> y <code>CLUSTER BY</code> usa un <em>hash</em> del cliente; el de <code>SORT BY</code> solo, uno cualquiera.');
    function pintar() {
      const sal = repartir(S.cl, S.n), todo = sal.flat();
      const ordenado = todo.every((f, i) => i === 0 || todo[i - 1][1] <= f[1]);
      const juntos = sal.every((s, i) => s.every((f) => !sal.some((o, j) => j !== i && o.some((g) => g[0] === f[0]))));
      ro.innerHTML = `<span>Reducers que trabajan <b>${sal.filter((s) => s.length).length}</b></span>${['order', 'sort'].includes(S.cl) ? `<span>Resultado completo ordenado por importe <b data-ordenado>${ordenado ? 'sí' : 'no'}</b></span>` : ''}<span>Cada cliente en un solo fichero <b data-juntos>${juntos ? 'sí' : 'no'}</b></span>`;
      caja.innerHTML = `<div style="display:flex;gap:1rem;flex-wrap:wrap">${sal.map((s, i) => `<table class="ei-datos"><thead><tr><th colspan="2"><code>00000${i}_0</code></th></tr><tr><th>cliente</th><th>importe</th></tr></thead><tbody>${s.map((f) => `<tr><td>${f[0]}</td><td>${f[1]}</td></tr>`).join('') || '<tr><td colspan="2"><em>(vacío)</em></td></tr>'}</tbody></table>`).join('')}</div>`;
    }
    pintar();
  },
}]);

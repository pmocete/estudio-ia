// Simuladores del tema 6 de BDA: una terminal con hdfs dfs, los ficheros de bloque en el disco del DataNode y el desglose de capacidad de dfsadmin -report.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const MB = 1024 * 1024;
const BLOQUE = 128 * MB;

export const LOCALES = {
  'prueba.txt': { tam: 19, texto: 'Hola desde HDFS :)\n' },
  'ventas.csv': { tam: 300 * MB },
  'logs.tar': { tam: 1536 * MB },
};

const nBloques = (tam) => Math.max(1, Math.ceil(tam / BLOQUE));

/** Un HDFS en memoria: rutas absolutas → {dir:true} o {tam, rep, texto}. */
export function nuevoFs() {
  return { '/': { dir: true }, '/user': { dir: true }, '/user/hadoop': { dir: true }, '/tmp': { dir: true } };
}

const padre = (r) => (r.lastIndexOf('/') <= 0 ? '/' : r.slice(0, r.lastIndexOf('/')));
const nombre = (r) => r.slice(r.lastIndexOf('/') + 1);
const abs = (r) => {
  if (!r) return '/user/hadoop';
  let x = r.startsWith('/') ? r : `/user/hadoop/${r}`;
  x = x.replace(/\/+/g, '/');
  return x.length > 1 ? x.replace(/\/$/, '') : x;
};
const hijos = (fs, d) => Object.keys(fs).filter((k) => k !== d && padre(k) === d).sort();
const fecha = '2027-01-11 10:02';
const linea = (fs, r) => {
  const e = fs[r];
  return e.dir
    ? `drwxr-xr-x   - hadoop supergroup ${String(0).padStart(10)} ${fecha} ${r}`
    : `-rw-r--r--   ${e.rep} hadoop supergroup ${String(e.tam).padStart(10)} ${fecha} ${r}`;
};

/** Ejecuta una orden `hdfs dfs …` sobre `fs` (lo modifica). Devuelve el texto de salida. */
export function ejecutar(fs, orden) {
  const p = orden.trim().split(/\s+/);
  if (p[0] === 'hadoop' && p[1] === 'fs') p.splice(0, 2, 'hdfs', 'dfs');
  if (p[0] !== 'hdfs' || p[1] !== 'dfs' || !p[2]) return 'Usa órdenes del tipo: hdfs dfs -ls /';
  const op = p[2];
  const flags = new Set(p.slice(3).filter((x) => x.startsWith('-')));
  const args = p.slice(3).filter((x) => !x.startsWith('-'));
  const noExiste = (r) => `${op.slice(1)}: \`${r}': No such file or directory`;
  switch (op) {
    case '-ls': {
      const r = abs(args[0]);
      if (!fs[r]) return noExiste(args[0] ?? '.');
      if (!fs[r].dir) return linea(fs, r);
      const recorrer = (d) => hijos(fs, d).flatMap((h) => (flags.has('-R') && fs[h].dir ? [h, ...recorrer(h)] : [h]));
      const hs = recorrer(r);
      return hs.length ? [...(flags.has('-R') ? [] : [`Found ${hijos(fs, r).length} items`]), ...hs.map((h) => linea(fs, h))].join('\n') : '';
    }
    case '-mkdir': {
      if (!args.length) return '-mkdir: Not enough arguments';
      for (const a of args) {
        const r = abs(a);
        if (fs[r]) { if (flags.has('-p') && fs[r].dir) continue; return `mkdir: \`${a}': File exists`; }
        if (!fs[padre(r)]) {
          if (!flags.has('-p')) return `mkdir: \`${a}': No such file or directory`;
          const partes = r.split('/').filter(Boolean);
          partes.forEach((_, i) => { const q = `/${partes.slice(0, i + 1).join('/')}`; if (!fs[q]) fs[q] = { dir: true }; });
        } else fs[r] = { dir: true };
      }
      return '';
    }
    case '-put': case '-copyFromLocal': {
      if (args.length < 2) return `${op}: Not enough arguments`;
      const [loc, dst] = args;
      const l = LOCALES[loc.replace(/^.*\//, '')];
      if (!l) return `put: \`${loc}': No such file or directory (ficheros locales: ${Object.keys(LOCALES).join(', ')})`;
      let r = abs(dst);
      if (dst.endsWith('/') && !(fs[r] && fs[r].dir)) return `put: \`${dst}': No such file or directory`;
      if (fs[r] && fs[r].dir) r = `${r === '/' ? '' : r}/${loc.replace(/^.*\//, '')}`;
      if (!fs[padre(r)]) return `put: \`${dst}': No such file or directory`;
      if (fs[r] && !flags.has('-f')) return `put: \`${dst.endsWith('/') || (fs[abs(dst)] && fs[abs(dst)].dir) ? r : dst}': File exists`;
      fs[r] = { tam: l.tam, rep: 3, texto: l.texto };
      return '';
    }
    case '-cat': case '-tail': {
      const r = abs(args[0]);
      if (!fs[r]) return noExiste(args[0]);
      if (fs[r].dir) return `${op.slice(1)}: \`${args[0]}': Is a directory`;
      return fs[r].texto ?? `(${fs[r].tam.toLocaleString('es')} bytes de datos binarios o demasiado largos para mostrarlos aquí)`;
    }
    case '-cp': case '-mv': {
      if (args.length < 2) return `${op}: Not enough arguments`;
      const o = abs(args[0]); let d = abs(args[1]);
      if (!fs[o]) return noExiste(args[0]);
      if (fs[d] && fs[d].dir) d = `${d === '/' ? '' : d}/${nombre(o)}`;
      if (fs[d] && !flags.has('-f')) return `${op.slice(1)}: \`${d}': File exists`;
      if (!fs[padre(d)]) return `${op.slice(1)}: \`${args[1]}': No such file or directory`;
      const afectados = Object.keys(fs).filter((k) => k === o || k.startsWith(`${o}/`));
      for (const k of afectados) { const e = { ...fs[k] }; if (op === '-cp' && !e.dir) e.rep = 3; fs[d + k.slice(o.length)] = e; if (op === '-mv') delete fs[k]; }
      return '';
    }
    case '-rm': {
      if (!args.length) return '-rm: Not enough arguments';
      const out = [];
      for (const a of args) {
        const r = abs(a);
        if (!fs[r]) { if (!flags.has('-f')) out.push(`rm: \`${a}': No such file or directory`); continue; }
        if (['/', '/user', '/user/hadoop'].includes(r)) { out.push(`rm: \`${a}': aquí no se deja borrar (en el simulador)`); continue; }
        if (fs[r].dir && !flags.has('-r') && !flags.has('-R')) { out.push(`rm: \`${a}': Is a directory`); continue; }
        Object.keys(fs).filter((k) => k === r || k.startsWith(`${r}/`)).forEach((k) => delete fs[k]);
        out.push(`Deleted ${a}`);
      }
      return out.join('\n');
    }
    case '-du': {
      const r = abs(args[0]);
      if (!fs[r]) return noExiste(args[0] ?? '.');
      const tam = (k) => Object.keys(fs).filter((x) => (x === k || x.startsWith(`${k === '/' ? '' : k}/`)) && !fs[x].dir).reduce((s, x) => s + fs[x].tam, 0);
      const disco = (k) => Object.keys(fs).filter((x) => (x === k || x.startsWith(`${k === '/' ? '' : k}/`)) && !fs[x].dir).reduce((s, x) => s + fs[x].tam * fs[x].rep, 0);
      const h = (b) => (flags.has('-h') ? (b >= 1024 * MB ? `${(b / 1024 / MB).toFixed(1)} G` : b >= MB ? `${(b / MB).toFixed(1)} M` : `${b}`) : `${b}`);
      const lista = fs[r].dir && !flags.has('-s') ? hijos(fs, r) : [r];
      return lista.map((k) => `${h(tam(k)).padEnd(10)} ${h(disco(k)).padEnd(10)} ${k}`).join('\n');
    }
    case '-setrep': {
      const n = Number(args[0]); const r = abs(args[1]);
      if (!Number.isInteger(n) || n < 1) return '-setrep: el primer argumento es el nuevo factor, un entero';
      if (!fs[r]) return noExiste(args[1]);
      const fich = Object.keys(fs).filter((k) => (k === r || k.startsWith(`${r}/`)) && !fs[k].dir);
      fich.forEach((k) => { fs[k].rep = n; });
      return fich.map((k) => `Replication ${n} set: ${k}`).join('\n');
    }
    default:
      return `${op}: orden no disponible en el simulador. Prueba -ls, -mkdir, -put, -cat, -cp, -mv, -rm, -du, -setrep`;
  }
}

registerTopic({
  id: 'hdfsops',
  simTab: 'Terminal HDFS',
  simTitle: 'Prueba hdfs dfs sobre un HDFS de juguete',
  initSim(el, SIM) {
    let fs = nuevoFs();
    const hist = [];
    const row = SIM.row(el);
    const EJEMPLOS = ['hdfs dfs -ls /', 'hdfs dfs -mkdir /ventas', 'hdfs dfs -put ventas.csv /ventas', 'hdfs dfs -ls /ventas', 'hdfs dfs -mkdir -p docs', 'hdfs dfs -put prueba.txt docs/', 'hdfs dfs -cat docs/prueba.txt', 'hdfs dfs -setrep 2 /ventas/ventas.csv', 'hdfs dfs -du -h /', 'hdfs dfs -rm /ventas'];
    const sel = SIM.select(row, 'Ejemplo', EJEMPLOS.map((e) => [e, e]), (v) => { entrada.value = v; });
    void sel;
    const form = document.createElement('form'); form.style.display = 'flex'; form.style.gap = '0.5rem'; form.style.margin = '0.5rem 0';
    form.innerHTML = '<input type="text" aria-label="Orden" style="flex:1;font-family:monospace;padding:0.3rem" value="hdfs dfs -ls /"><button type="submit">Ejecutar</button>';
    const entrada = form.querySelector('input');
    form.addEventListener('submit', (e) => { e.preventDefault(); correr(entrada.value); });
    el.appendChild(form);
    const row2 = SIM.row(el);
    SIM.button(row2, 'Empezar de nuevo', () => { fs = nuevoFs(); hist.length = 0; pintar(); });
    const term = document.createElement('pre'); term.className = 'ei-codigo'; term.style.maxHeight = '16rem'; term.style.overflow = 'auto'; el.appendChild(term);
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    SIM.note(el, 'Este HDFS de juguete imita un clúster con factor de replicación 3 y ya trae creadas <code>/tmp</code> y <code>/user/hadoop</code> (en un HDFS recién formateado no existen: hay que crearlas). Las rutas que no empiezan por <code>/</code> son relativas a <code>/user/hadoop</code>, y <code>-ls</code> muestra siempre rutas absolutas. Fíjate en la columna del factor de replicación de <code>-ls</code>, en los errores de <code>-put</code> a un fichero que ya existe (usa <code>-f</code>) o de <code>-mkdir</code> sin <code>-p</code>, y en las dos columnas de <code>-du</code>: tamaño de los datos y espacio en disco con las réplicas. La papelera está desactivada, como por defecto: <code>-rm</code> borra en el acto.');
    function correr(o) { if (!o.trim()) return; hist.push(`$ ${o}`); const r = ejecutar(fs, o); if (r) hist.push(r); pintar(); }
    function pintar() {
      term.textContent = hist.length ? hist.slice(-40).join('\n') : '(escribe una orden o elige un ejemplo)';
      term.scrollTop = term.scrollHeight;
      const fichs = Object.keys(fs).filter((k) => !fs[k].dir).sort();
      caja.innerHTML = fichs.length
        ? `<table class="ei-datos"><thead><tr><th>Fichero en HDFS</th><th>Tamaño</th><th>Bloques</th><th>Réplicas</th><th>En disco</th></tr></thead><tbody>${fichs.map((k) => { const e = fs[k]; return `<tr><td><code>${esc(k)}</code></td><td>${e.tam >= MB ? `${(e.tam / MB).toFixed(0)} MB` : `${e.tam} B`}</td><td>${nBloques(e.tam)}</td><td>${e.rep}</td><td>${e.tam >= MB ? `${((e.tam * e.rep) / MB).toFixed(0)} MB` : `${e.tam * e.rep} B`}</td></tr>`; }).join('')}</tbody></table>`
        : '<p>HDFS no tiene ficheros todavía.</p>';
    }
    pintar();
  },
});

// ---------- 2. Los bloques en el disco ----------

export const tamMeta = (b) => 7 + 4 * Math.ceil(b / 512);

addSims('hdfsops', [{
  tab: 'Bloques en disco',
  title: 'El ls -l de la carpeta de bloques de un DataNode',
  init(el, SIM) {
    const S = { exp: 8.5, bloque: 128 }; // tamaño = 10^exp bytes
    const row = SIM.row(el);
    const fmtTam = (t) => (t >= MB ? `${(t / MB).toFixed(1)} MB` : t >= 1024 ? `${(t / 1024).toFixed(1)} KB` : `${t} B`);
    SIM.slider(row, { label: 'Tamaño del fichero', min: 1, max: 9.1, step: 0.05, value: S.exp, fmt: (v) => fmtTam(Math.round(10 ** v)) }, (v) => { S.exp = v; pintar(); });
    const sel = SIM.select(row, 'Bloque', [['64', '64 MB'], ['128', '128 MB'], ['256', '256 MB']], (v) => { S.bloque = Number(v); pintar(); });
    sel.value = '128';
    const ro = SIM.readout(el);
    const term = document.createElement('pre'); term.className = 'ei-codigo'; el.appendChild(term);
    SIM.note(el, 'Cada bloque es un <code>blk_&lt;id&gt;</code> con los datos tal cual y un <code>.meta</code> con una suma CRC de 4 bytes por cada 512 bytes, más 7 de cabecera. Los ids empiezan en 1073741825 (2³⁰ + 1) y el número tras el id en el <code>.meta</code> es el <em>generation stamp</em>.');
    function pintar() {
      const tam = Math.round(10 ** S.exp), b = S.bloque * MB;
      const llenos = Math.floor(tam / b), resto = tam - llenos * b;
      const bs = [...Array(llenos).fill(b), ...(resto ? [resto] : [])];
      const filas = bs.flatMap((t, i) => [[t, `blk_${1073741825 + i}`], [tamMeta(t), `blk_${1073741825 + i}_${1001 + i}.meta`]]);
            term.textContent = ['$ ls -l /datos/datanode/current/BP-…/current/finalized/subdir0/subdir0', `total ${filas.reduce((s, f) => s + 4 * Math.ceil(f[0] / 4096), 0)}`, ...filas.map(([t, n]) => `-rw-rw-r-- 1 hadoop hadoop ${String(t).padStart(10)} ene 11 10:02 ${n}`)].join('\n');
      const meta = filas.filter((_, i) => i % 2).reduce((s, f) => s + f[0], 0);
      ro.innerHTML = `<span>Bloques <b data-bloques>${bs.length}</b></span><span>Ficheros en la carpeta <b>${filas.length}</b></span><span>Bytes de sumas (.meta) <b>${meta.toLocaleString('es')}</b></span><span>Sobrecoste <b>${tam ? ((100 * meta) / tam).toFixed(2) : 0} %</b></span>`;
    }
    pintar();
  },
},

// ---------- 3. Capacidad de un DataNode ----------

{
  tab: 'Capacidad',
  title: 'Cómo se reparte la capacidad de un DataNode en dfsadmin -report',
  init(el, SIM) {
    const C = SIM.col();
    const S = { cap: 4000, used: 2900, non: 120 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Configured Capacity', min: 500, max: 8000, step: 100, value: S.cap, fmt: (v) => `${v} GB` }, (v) => { S.cap = v; ajustar(); pintar(); });
    const sUsed = SIM.slider(row, { label: 'DFS Used', min: 0, max: 8000, step: 10, value: S.used, fmt: (v) => `${v} GB` }, (v) => { S.used = v; ajustar(); pintar(); });
    const sNon = SIM.slider(row, { label: 'Non DFS Used', min: 0, max: 8000, step: 10, value: S.non, fmt: (v) => `${v} GB` }, (v) => { S.non = v; ajustar(); pintar(); });
    void sUsed; void sNon;
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.16, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Barra con DFS Used, Non DFS Used y DFS Remaining');
    const term = document.createElement('pre'); term.className = 'ei-codigo'; el.appendChild(term);
    SIM.note(el, 'Sube el <b>Non DFS Used</b> (logs, ficheros ajenos a HDFS en el mismo disco) y mira cómo se come el <b>DFS Remaining</b> aunque HDFS no haya crecido. <b>Present Capacity</b> es lo que HDFS puede usar: DFS Used + DFS Remaining.');
    function ajustar() { S.used = Math.min(S.used, S.cap); S.non = Math.min(S.non, S.cap - S.used); }
    const G = 1024 ** 3;
    function pintar() {
      const rem = S.cap - S.used - S.non, pres = S.used + rem;
      ro.innerHTML = `<span>DFS Remaining <b>${rem} GB</b></span><span>Present Capacity <b>${pres} GB</b></span><span>DFS Used% (del nodo) <b data-uso>${((100 * S.used) / S.cap).toFixed(2)} %</b></span>`;
      term.textContent = [`Configured Capacity: ${S.cap * G} (${S.cap} GB)`, `DFS Used: ${S.used * G} (${S.used} GB)`, `Non DFS Used: ${S.non * G} (${S.non} GB)`, `DFS Remaining: ${rem * G} (${rem} GB)`, `DFS Used%: ${((100 * S.used) / S.cap).toFixed(2)}%`, `DFS Remaining%: ${((100 * rem) / S.cap).toFixed(2)}%`].join('\n');
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const rem = S.cap - S.used - S.non, tot = S.cap, x0 = 10, ww = w - 20;
      const partes = [[S.used, C.c1, 'DFS Used'], [S.non, C.mid, 'Non DFS Used'], [rem, C.good, 'DFS Remaining']];
      let x = x0;
      ctx.font = '11px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      for (const [v, col, et] of partes) {
        const ancho = (ww * v) / tot;
        ctx.fillStyle = col; ctx.fillRect(x, 8, ancho, h - 26);
        if (ancho > 70) { ctx.fillStyle = C.bg; ctx.fillText(et, x + ancho / 2, 8 + (h - 26) / 2); }
        x += ancho;
      }
      ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.fillText('Configured Capacity = DFS Used + Non DFS Used + DFS Remaining', x0, h - 8);
    }
    ajustar(); pintar();
  },
}]);

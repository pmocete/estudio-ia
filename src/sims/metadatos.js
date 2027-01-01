// Simuladores del tema 7 de BDA: el diario del NameNode (fsimage, edits, checkpoint y arranque), cuándo hay checkpoints y los snapshots.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pad = (n) => String(n).padStart(19, '0');

/** Estado inicial del directorio current del NameNode, justo después de formatear. */
export function nuevoNn() {
  return { txid: 0, inicioInprogress: 1, segmentos: [], imagenes: [0], ops: [] };
}

/** Lista de ficheros de /datos/namenode/current. */
export function listado(nn) {
  return [
    ...nn.segmentos.map(([a, b]) => `edits_${pad(a)}-${pad(b)}`),
    `edits_inprogress_${pad(nn.inicioInprogress)}`,
    ...nn.imagenes.flatMap((n) => [`fsimage_${pad(n)}`, `fsimage_${pad(n)}.md5`]),
    'seen_txid',
    'VERSION',
  ];
}

/** Checkpoint: cierra el segmento en curso, crea fsimage con todo, guarda 2 imágenes y borra edits ya incorporados a ambas. */
export function checkpoint(nn) {
  if (nn.txid >= nn.inicioInprogress) nn.segmentos.push([nn.inicioInprogress, nn.txid]);
  nn.inicioInprogress = nn.txid + 1;
  if (!nn.imagenes.includes(nn.txid)) nn.imagenes.push(nn.txid);
  nn.imagenes = nn.imagenes.slice(-2);
  const minImg = Math.min(...nn.imagenes);
  nn.segmentos = nn.segmentos.filter(([, b]) => b > minImg);
}

registerTopic({
  id: 'metadatos',
  simTab: 'fsimage y edits',
  simTitle: 'El diario del NameNode: operaciones, checkpoint y arranque',
  initSim(el, SIM) {
    let nn = nuevoNn();
    let mensaje = 'HDFS recién formateado: un fsimage vacío (transacción 0) y un segmento de edits abierto.';
    const row = SIM.row(el);
    const op = (texto, n = 1) => () => { for (let i = 0; i < n; i++) { nn.txid++; nn.ops.push(`${nn.txid}: ${texto}`); } mensaje = `${n === 1 ? 'Una operación' : `${n} operaciones`} más en el edits_inprogress (transacciones hasta la ${nn.txid}). El fsimage no cambia.`; pintar(); };
    SIM.button(row, 'mkdir', op('OP_MKDIR'));
    SIM.button(row, 'put (un fichero)', op('OP_ADD + OP_CLOSE', 2));
    SIM.button(row, 'rm', op('OP_DELETE'));
    SIM.button(row, '50 operaciones', op('varias', 50));
    const row2 = SIM.row(el);
    SIM.button(row2, 'Checkpoint (Secondary NameNode)', () => { checkpoint(nn); mensaje = `Checkpoint: el segmento abierto se cierra, se crea fsimage_${nn.txid} con todo lo anterior y se abre un edits_inprogress nuevo. Se conservan las dos últimas imágenes y se borran los edits anteriores a la más antigua (el HDFS real guarda además un margen de edits antiguos).`; pintar(); });
    SIM.button(row2, 'Reiniciar el NameNode', () => {
      const img = Math.max(...nn.imagenes), aplicar = nn.txid - img;
      mensaje = `Arranque: carga fsimage_${img} y aplica ${aplicar} transacción${aplicar === 1 ? '' : 'es'} de los edits (${aplicar ? `de la ${img + 1} a la ${nn.txid}` : 'ninguna pendiente'}). Abre un segmento nuevo (aquí guarda también un fsimage; el HDFS real solo lo hace si la imagen era antigua) y entra en modo seguro hasta recibir los informes de bloques.`;
      checkpoint(nn);
      pintar();
    });
    SIM.button(row2, 'Empezar de nuevo', () => { nn = nuevoNn(); mensaje = 'HDFS recién formateado.'; pintar(); });
    const ro = SIM.readout(el);
    const term = document.createElement('pre'); term.className = 'ei-codigo'; el.appendChild(term);
    const nota = SIM.note(el, '');
    SIM.note(el, 'Simplificaciones: cada clic cuenta una o dos transacciones (un <code>put</code> real genera varias más), y el HDFS real gasta además dos transacciones propias cada vez que abre y cierra un segmento. <code>seen_txid</code> guarda dónde empezó el segmento abierto.');
    function pintar() {
      const img = Math.max(...nn.imagenes);
      ro.innerHTML = `<span>Última transacción <b data-txid>${nn.txid}</b></span><span>Último fsimage <b>${img}</b></span><span>Pendientes de aplicar al arrancar <b data-pendientes>${nn.txid - img}</b></span>`;
      term.textContent = ['$ ls /datos/namenode/current', ...listado(nn), '', '$ cat seen_txid', String(nn.inicioInprogress)].join('\n');
      nota.innerHTML = esc(mensaje);
    }
    pintar();
  },
});

/** Minutos (desde 0) en que hay checkpoint durante `horas` horas. Cada uno dice si lo disparó el reloj o las transacciones. */
export function checkpoints({ opsPorMin, periodo = 60, txns = 1_000_000, comprobar = 1, horas = 24 }) {
  const res = []; let ultimo = 0;
  for (let t = comprobar; t <= horas * 60 + 1e-9; t += comprobar) {
    const pendientes = opsPorMin * (t - ultimo);
    if (pendientes >= txns) { res.push({ t, por: 'txns' }); ultimo = t; } else if (t - ultimo >= periodo) { res.push({ t, por: 'reloj' }); ultimo = t; }
  }
  return res;
}

addSims('metadatos', [{
  tab: 'Cuándo hay checkpoint',
  title: 'Un día de checkpoints según el ritmo de operaciones',
  init(el, SIM) {
    const C = SIM.col();
    const S = { exp: 3, periodo: 60, txnsM: 1 };
    const row = SIM.row(el);
    const ops = () => Math.round(10 ** S.exp);
    SIM.slider(row, { label: 'Operaciones por minuto', min: 1, max: 5, step: 0.05, value: S.exp, fmt: () => ops().toLocaleString('es') }, (v) => { S.exp = v; pintar(); });
    SIM.slider(row, { label: 'checkpoint.period', min: 10, max: 180, step: 10, value: S.periodo, fmt: (v) => `${v} min` }, (v) => { S.periodo = v; pintar(); });
    SIM.slider(row, { label: 'checkpoint.txns', min: 0.25, max: 4, step: 0.25, value: S.txnsM, fmt: (v) => `${v.toLocaleString('es')} millones` }, (v) => { S.txnsM = v; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.2, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Línea de 24 horas con las marcas de cada checkpoint');
    SIM.note(el, 'Marcas <b style="color:var(--c1)">azules</b>: checkpoint por tiempo (pasó <code>checkpoint.period</code>). Marcas <b style="color:var(--mid)">naranjas</b>: por transacciones (se acumularon <code>checkpoint.txns</code>; el Secondary lo comprueba cada minuto). Lo que ocurra antes.');
    const calc = () => checkpoints({ opsPorMin: ops(), periodo: S.periodo, txns: S.txnsM * 1e6 });
    function pintar() {
      const c = calc(), porT = c.filter((x) => x.por === 'txns').length;
      ro.innerHTML = `<span>Checkpoints en 24 h <b data-checkpoints>${c.length}</b></span><span>Por tiempo <b>${c.length - porT}</b></span><span>Por transacciones <b>${porT}</b></span><span>Máximo de edits pendientes <b>${Math.min(ops() * S.periodo, S.txnsM * 1e6 + ops()).toLocaleString('es')}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const x = (t) => 10 + ((w - 20) * t) / (24 * 60);
      ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(10, h / 2); ctx.lineTo(w - 10, h / 2); ctx.stroke();
      ctx.fillStyle = C.muted; ctx.font = '10px system-ui, sans-serif'; ctx.textAlign = 'center';
      for (let hh = 0; hh <= 24; hh += 6) ctx.fillText(`${hh} h`, x(hh * 60), h - 4);
      for (const c of calc()) { ctx.fillStyle = c.por === 'txns' ? C.mid : C.c1; ctx.fillRect(x(c.t) - 1, h / 2 - 12, 2, 24); }
    }
    pintar();
  },
},

{
  tab: 'Snapshots',
  title: 'Un snapshot congela la carpeta sin copiar los bloques',
  init(el, SIM) {
    const INICIAL = () => ({ vivos: { 'clientes.csv': ['b1', 'b2'], 'ventas.csv': ['b3'] }, snaps: {}, n: 0, tam: { b1: 128, b2: 40, b3: 90 }, sig: 4 });
    let S = INICIAL(); let msg = 'La carpeta /proyecto ya permite snapshots (hdfs dfsadmin -allowSnapshot /proyecto).';
    const row = SIM.row(el);
    SIM.button(row, 'createSnapshot', () => { S.n++; S.snaps[`s${S.n}`] = JSON.parse(JSON.stringify(S.vivos)); msg = `Creado /proyecto/.snapshot/s${S.n}: solo se han apuntado metadatos; no se ha copiado ningún bloque.`; pintar(); });
    SIM.button(row, 'rm clientes.csv', () => { if (!S.vivos['clientes.csv']) { msg = 'rm: `/proyecto/clientes.csv\': No such file or directory'; } else { delete S.vivos['clientes.csv']; msg = 'Borrado. Si algún snapshot lo incluye, sus bloques siguen en disco.'; } pintar(); });
    SIM.button(row, 'appendToFile ventas.csv', () => { if (!S.vivos['ventas.csv']) { msg = 'No existe ventas.csv'; } else { const b = `b${S.sig++}`; S.tam[b] = 30; S.vivos['ventas.csv'].push(b); msg = `ventas.csv crece (aquí, con un bloque nuevo, ${b}; en HDFS real primero se rellenaría su último bloque y el snapshot recordaría la longitud antigua). Los snapshots anteriores siguen viendo el fichero como era.`; } pintar(); });
    SIM.button(row, 'cp desde .snapshot/s1', () => {
      if (!S.snaps.s1) { msg = 'No hay snapshot s1.'; } else if (S.vivos['clientes.csv']) { msg = 'cp: `/proyecto/clientes.csv\': File exists'; } else if (!S.snaps.s1['clientes.csv']) { msg = 's1 no contiene clientes.csv.'; } else {
        const nuevos = S.snaps.s1['clientes.csv'].map((b) => { const nb = `b${S.sig++}`; S.tam[nb] = S.tam[b]; return nb; });
        S.vivos['clientes.csv'] = nuevos; msg = 'Recuperado con -cp: es una copia normal, con bloques nuevos. (Con -mv no se puede: el snapshot es de solo lectura.)';
      }
      pintar();
    });
    SIM.button(row, 'deleteSnapshot s1', () => { if (S.snaps.s1) { delete S.snaps.s1; msg = 'Snapshot s1 borrado: los bloques que solo usaba él se liberan.'; } else msg = 'No hay snapshot s1.'; pintar(); });
    SIM.button(row, 'Empezar de nuevo', () => { S = INICIAL(); msg = 'De vuelta al principio.'; pintar(); });
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    const nota = SIM.note(el, '');
    function pintar() {
      const usados = new Set([...Object.values(S.vivos).flat()]);
      const porSnap = new Set(Object.values(S.snaps).flatMap((v) => Object.values(v).flat()));
      const todos = new Set([...usados, ...porSnap]);
      const mb = (set) => [...set].reduce((s, b) => s + S.tam[b], 0);
      const soloSnap = [...porSnap].filter((b) => !usados.has(b));
      ro.innerHTML = `<span>Bloques en disco <b data-bloques>${todos.size}</b> (${mb(todos)} MB)</span><span>Retenidos solo por snapshots <b data-retenidos>${soloSnap.length}</b> (${soloSnap.reduce((s, b) => s + S.tam[b], 0)} MB)</span>`;
      const fila = (ruta, bl) => `<tr><td><code>${esc(ruta)}</code></td><td>${bl.map((b) => `<code style="${usados.has(b) ? '' : 'color:var(--mid)'}">${b}</code>`).join(' ')}</td></tr>`;
      caja.innerHTML = `<table class="ei-datos"><thead><tr><th>Ruta</th><th>Bloques</th></tr></thead><tbody>${Object.entries(S.vivos).map(([f, b]) => fila(`/proyecto/${f}`, b)).join('')}${Object.entries(S.snaps).flatMap(([s, v]) => Object.entries(v).map(([f, b]) => fila(`/proyecto/.snapshot/${s}/${f}`, b))).join('')}</tbody></table>`;
      nota.innerHTML = `${esc(msg)} <br>En naranja, los bloques que ya no usa ningún fichero vivo y siguen en disco porque un snapshot los conserva.`;
    }
    pintar();
  },
}]);

// Simuladores del tema 3 de BDA: YARN y la localidad de datos, las tareas y ficheros de un trabajo MapReduce, y el mapa del ecosistema Hadoop.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const num = (x, d = 0) => x.toLocaleString('es', { maximumFractionDigits: d, minimumFractionDigits: d });

/** Réplicas (3 nodos distintos) del bloque de cada tarea, elegidas con un generador fijo para que se repitan. */
export function replicas(tareas, nodos, semilla = 7) {
  let s = semilla >>> 0 || 1;
  const r = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  return Array.from({ length: tareas }, () => {
    const elegidos = new Set();
    while (elegidos.size < Math.min(3, nodos)) elegidos.add(Math.floor(r() * nodos));
    return [...elegidos];
  });
}

/**
 * Reparte tareas en contenedores por olas: en cada ola cada nodo tiene `huecos` contenedores.
 * Con localidad, una tarea va a un nodo que tenga su bloque si hay hueco; si no, espera a que se libere uno en la
 * siguiente ola o, si en esta ola quedan huecos en otros nodos, se lanza en remoto. Sin localidad, se reparte por turno.
 */
export function asignar({ tareas, nodos, huecos, localidad }) {
  const rep = replicas(tareas, nodos);
  const res = []; // {tarea, nodo, ola, local}
  let pendientes = [...Array(tareas).keys()], ola = 0;
  while (pendientes.length) {
    const libres = Array(nodos).fill(huecos);
    const siguen = [];
    if (localidad) {
      for (const t of pendientes) {
        const n = rep[t].find((k) => libres[k] > 0);
        if (n !== undefined) { libres[n]--; res.push({ tarea: t, nodo: n, ola, local: true }); } else siguen.push(t);
      }
      const quedan = [];
      for (const t of siguen) {
        const n = libres.findIndex((l) => l > 0);
        if (n >= 0) { libres[n]--; res.push({ tarea: t, nodo: n, ola, local: false }); } else quedan.push(t);
      }
      pendientes = quedan;
    } else {
      let k = 0;
      for (const t of pendientes) {
        let intentos = 0;
        while (libres[k % nodos] === 0 && intentos < nodos) { k++; intentos++; }
        if (libres[k % nodos] === 0) { siguen.push(t); continue; }
        const n = k % nodos; libres[n]--; k++;
        res.push({ tarea: t, nodo: n, ola, local: rep[t].includes(n) });
      }
      pendientes = siguen;
    }
    ola++;
  }
  return { res, olas: ola, rep };
}

// ---------- 1. YARN y la localidad ----------

registerTopic({
  id: 'yarn',
  simTab: 'Contenedores y localidad',
  simTitle: 'Dónde se ejecuta cada tarea map: contenedores y localidad',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { tareas: 12, nodos: 4, huecos: 2, localidad: true };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Tareas map (bloques)', min: 1, max: 30, step: 1, value: S.tareas }, (v) => { S.tareas = v; pintar(); });
    SIM.slider(row, { label: 'Nodos (NodeManager)', min: 3, max: 8, step: 1, value: S.nodos }, (v) => { S.nodos = v; pintar(); });
    SIM.slider(row, { label: 'Contenedores por nodo', min: 1, max: 4, step: 1, value: S.huecos }, (v) => { S.huecos = v; pintar(); });
    const l = document.createElement('label'); l.className = 'ctrl ei-sim__check';
    l.innerHTML = '<input type="checkbox" checked><span>Preferir el nodo que tiene el bloque</span>';
    l.querySelector('input').addEventListener('change', (e) => { S.localidad = e.target.checked; pintar(); });
    row.appendChild(l);
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.45, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Contenedores de cada nodo, ola a ola, con las tareas locales y remotas');
    SIM.note(el, 'Cada bloque tiene 3 réplicas en nodos distintos (los números pequeños bajo cada nodo son los bloques que guarda). Una tarea es <b>local</b> (verde) si se ejecuta en un nodo que tiene su bloque, y <b>remota</b> (naranja) si no: entonces el bloque, 128 MB, viaja por la red. Cuando no caben todas las tareas a la vez, se ejecutan por <b>olas</b>: la siguiente empieza al liberarse los contenedores. Simplificaciones: aquí no se dibuja el contenedor del ApplicationMaster, y una tarea pasa a remota en cuanto no hay hueco en sus nodos; el YARN real espera unos instantes por si se libera uno y, si no, prefiere un nodo del mismo rack.');
    const dat = () => asignar(S);
    function pintar() {
      const { res, olas } = dat();
      const loc = res.filter((r) => r.local).length;
      ro.innerHTML = `<span>Locales <b data-locales>${loc}</b></span><span>Remotas <b data-remotas>${res.length - loc}</b></span><span>Por la red <b>${num((res.length - loc) * 128)} MB</b></span><span>Olas <b data-olas>${olas}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const { res, olas, rep } = dat();
      const cw = (w - 20) / S.nodos, top = 46, filas = olas * S.huecos, ch = Math.min(26, (h - top - 10) / Math.max(filas, 1));
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let n = 0; n < S.nodos; n++) {
        const x = 10 + n * cw;
        ctx.fillStyle = C.ink; ctx.fillText(`Nodo ${n + 1}`, x + cw / 2, 12);
        const suyos = rep.map((r, t) => (r.includes(n) ? t + 1 : null)).filter(Boolean);
        ctx.fillStyle = C.muted; ctx.font = '10px system-ui, sans-serif';
        ctx.fillText(suyos.length > 10 ? `${suyos.slice(0, 10).join(' ')} …` : suyos.join(' '), x + cw / 2, 28);
        ctx.font = '12px system-ui, sans-serif';
        for (let o = 0; o < olas; o++) for (let k = 0; k < S.huecos; k++) {
          const y = top + (o * S.huecos + k) * ch;
          ctx.strokeStyle = C.line; ctx.strokeRect(x + 4, y + 1, cw - 8, ch - 2);
        }
        ctx.strokeStyle = C.muted; ctx.setLineDash([4, 3]);
        for (let o = 1; o < olas; o++) { const y = top + o * S.huecos * ch; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cw, y); ctx.stroke(); }
        ctx.setLineDash([]);
        const aqui = res.filter((r) => r.nodo === n);
        const porOla = {};
        for (const r of aqui) {
          const k = (porOla[r.ola] = (porOla[r.ola] ?? -1) + 1);
          const y = top + (r.ola * S.huecos + k) * ch;
          ctx.fillStyle = r.local ? C.good : C.mid; ctx.globalAlpha = 0.85; ctx.fillRect(x + 5, y + 2, cw - 10, ch - 4); ctx.globalAlpha = 1;
          ctx.fillStyle = C.bg; ctx.fillText(`map ${r.tarea + 1}`, x + cw / 2, y + ch / 2);
        }
      }
    }
    pintar();
  },
});

// ---------- 2. Tareas y ficheros de un trabajo ----------

/** Maps, reducers y ficheros de salida de un trabajo con `ficheros` ficheros de `mb` MB cada uno. */
export function trabajo({ ficheros, mb, reducers, bloque = 128 }) {
  // como FileInputFormat: se cortan splits de un bloque mientras lo que queda supere 1,1 bloques
  let porFichero = 0, resto = mb;
  while (resto / bloque > 1.1) { porFichero++; resto -= bloque; }
  if (resto > 0) porFichero++;
  const maps = ficheros * Math.max(1, porFichero);
  const salida = reducers === 0
    ? Array.from({ length: maps }, (_, i) => `part-m-${String(i).padStart(5, '0')}`)
    : Array.from({ length: reducers }, (_, i) => `part-r-${String(i).padStart(5, '0')}`);
  return { maps, salida: ['_SUCCESS', ...salida] };
}

addSims('yarn', [{
  tab: 'Maps, reducers y salida',
  title: 'Cuántas tareas lanza un trabajo y qué ficheros deja',
  init(el, SIM) {
    const C = SIM.col();
    const S = { ficheros: 1, exp: 3, reducers: 1 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Ficheros de entrada', min: 1, max: 1000, step: 1, value: S.ficheros, fmt: (v) => num(v) }, (v) => { S.ficheros = v; pintar(); });
    SIM.slider(row, { label: 'Tamaño de cada fichero', min: 0, max: 4, step: 0.05, value: S.exp, fmt: (v) => { const mb = Math.round(10 ** v); return mb >= 1000 ? `${num(mb / 1000, 1)} GB` : `${mb} MB`; } }, (v) => { S.exp = v; pintar(); });
    SIM.slider(row, { label: 'Reducers', min: 0, max: 8, step: 1, value: S.reducers, fmt: (v) => (v ? v : '0 (solo map)') }, (v) => { S.reducers = v; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.22, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Tareas map y reduce del trabajo');
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    SIM.note(el, 'Se lanza <b>una tarea map por split</b>, y por defecto hay un split por bloque de 128 MB de cada fichero (si el último trozo es menor del 10 % de un bloque, se junta con el anterior): un fichero de 1 MB ocupa su propio split. Compara 1 fichero de 1 GB con 1000 ficheros de 1 MB: el mismo volumen, y 8 maps frente a 1000. Cada <b>reducer</b> escribe un fichero <code>part-r-…</code>; sin reducers, cada map escribe el suyo, <code>part-m-…</code>.');
    const mb = () => Math.round(10 ** S.exp);
    function pintar() {
      const t = trabajo({ ficheros: S.ficheros, mb: mb(), reducers: S.reducers });
      const total = S.ficheros * mb();
      ro.innerHTML = `<span>Volumen total <b>${total >= 1000 ? `${num(total / 1000, 1)} GB` : `${total} MB`}</b></span><span>Tareas map <b data-maps>${num(t.maps)}</b></span><span>Tareas reduce <b>${S.reducers}</b></span><span>Ficheros part <b data-salida>${num(t.salida.length - 1)}</b> (más _SUCCESS)</span>`;
      const lista = t.salida.length > 12 ? [...t.salida.slice(0, 10), '…', t.salida[t.salida.length - 1]] : t.salida;
      caja.innerHTML = `<table class="ei-datos"><thead><tr><th>hdfs dfs -ls /salida</th></tr></thead><tbody>${lista.map((f) => `<tr><td><code>${esc(f)}</code></td></tr>`).join('')}</tbody></table>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const t = trabajo({ ficheros: S.ficheros, mb: mb(), reducers: S.reducers });
      const maxv = 200, m = Math.min(t.maps, maxv);
      ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.muted;
      ctx.fillText(`map${t.maps > maxv ? ` (se dibujan ${maxv} de ${num(t.maps)})` : ''}`, 8, 12);
      const lado = Math.max(3, Math.min(14, (w - 16) / Math.max(m, 1) - 2));
      const porFila = Math.floor((w - 16) / (lado + 2));
      for (let i = 0; i < m; i++) { ctx.fillStyle = C.c1; ctx.fillRect(8 + (i % porFila) * (lado + 2), 22 + Math.floor(i / porFila) * (lado + 2), lado, lado); }
      ctx.fillStyle = C.muted; ctx.fillText('reduce', 8, h - 14);
      for (let i = 0; i < S.reducers; i++) { ctx.fillStyle = C.c2; ctx.fillRect(60 + i * 20, h - 21, 14, 14); }
    }
    pintar();
  },
},

// ---------- 3. Mapa del ecosistema ----------

{
  tab: 'Mapa del ecosistema',
  title: 'Qué hace cada pieza del ecosistema Hadoop',
  init(el, SIM) {
    const CAPAS = [
      ['Ingesta', ['Sqoop', 'Flume']],
      ['Acceso y análisis', ['Hive', 'Pig', 'Spark']],
      ['Procesamiento', ['MapReduce', 'Spark']],
      ['Gestión de recursos', ['YARN']],
      ['Almacenamiento', ['HDFS', 'HBase']],
      ['Coordinación y gestión', ['ZooKeeper', 'Ambari']],
    ];
    const INFO = {
      Sqoop: ['Copia tablas entre bases de datos relacionales (MySQL, Oracle…) y HDFS o Hive, en las dos direcciones, por lotes. Por dentro lanza trabajos MapReduce solo de map.', ['HDFS', 'Hive', 'MapReduce']],
      Flume: ['Recoge flujos continuos de eventos (líneas de log, mensajes) de muchas fuentes y los va dejando en HDFS o HBase.', ['HDFS', 'HBase']],
      Hive: ['Permite consultar ficheros de HDFS como tablas, con HiveQL (casi SQL). Guarda la descripción de las tablas en su metastore y traduce cada consulta a trabajos en el clúster: hoy con Tez; en versiones antiguas, MapReduce o Spark.', ['HDFS', 'MapReduce', 'Spark', 'YARN']],
      Pig: ['Describe transformaciones de datos paso a paso en Pig Latin; su compilador las convierte en trabajos MapReduce.', ['MapReduce', 'HDFS']],
      Spark: ['Motor de procesamiento en memoria, con librerías para SQL, streaming, machine learning y grafos. Lee de HDFS y puede ejecutarse sobre YARN, o por su cuenta.', ['HDFS', 'YARN', 'Hive']],
      MapReduce: ['El motor de procesamiento original de Hadoop: tareas map y reduce que pasan los datos por disco entre etapas. Se ejecuta sobre YARN.', ['YARN', 'HDFS']],
      YARN: ['Reparte la memoria y la CPU del clúster en contenedores entre las aplicaciones (MapReduce, Spark, Hive…). ResourceManager, NodeManagers y un ApplicationMaster por aplicación.', ['MapReduce', 'Spark']],
      HDFS: ['Sistema de ficheros distribuido: guarda los ficheros en bloques replicados entre los DataNodes, y el NameNode sabe dónde está cada uno.', ['YARN', 'HBase', 'Hive', 'Spark']],
      HBase: ['Base de datos NoSQL de familias de columnas sobre HDFS: tablas enormes con lecturas y escrituras rápidas de filas sueltas por su clave. Usa ZooKeeper para coordinarse.', ['HDFS', 'ZooKeeper']],
      ZooKeeper: ['Servicio de coordinación para sistemas distribuidos: configuración compartida, elección de líder, quién está vivo. Lo usan HBase y la alta disponibilidad de HDFS y YARN.', ['HBase', 'HDFS', 'YARN']],
      Ambari: ['Web para instalar, configurar y monitorizar los servicios de un clúster Hadoop.', ['HDFS', 'YARN', 'Hive', 'HBase']],
    };
    const S = { sel: 'Hive' };
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    const info = SIM.note(el, '');
    function pintar() {
      const rel = new Set(INFO[S.sel][1]);
      caja.innerHTML = `<table class="ei-datos"><tbody>${CAPAS.map(([capa, hs]) => `<tr><th style="width:1%">${capa}</th><td style="white-space:normal">${hs.map((hh) => `<button type="button" data-h="${hh}" aria-pressed="${hh === S.sel}" class="${hh === S.sel ? 'sig' : ''}" style="margin:2px 6px 2px 0;${rel.has(hh) && hh !== S.sel ? 'border-color:var(--c1);border-width:2px' : ''}">${hh}</button>`).join('')}</td></tr>`).join('')}</tbody></table>`;
      caja.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { S.sel = b.dataset.h; pintar(); }));
      info.innerHTML = `<b>${S.sel}</b>: ${esc(INFO[S.sel][0])} Se relaciona con: ${INFO[S.sel][1].map((x) => `<b>${x}</b>`).join(', ')} (bordes azules).`;
    }
    pintar();
  },
}]);

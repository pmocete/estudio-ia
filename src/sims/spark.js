// Simuladores del tema 10 de BDA: dónde corre el driver, dependencias estrechas y anchas, y linaje con caché.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Qué proceso corre en cada sitio según el modo. Devuelve {maquina: [...], nodos: [[...], [...], [...]]}. */
export function despliegue(modo, executors) {
  const nodos = [[], [], []];
  if (modo === 'local') return { maquina: ['Driver', 'Executor (mismo proceso, hilos)'], nodos };
  const maquina = ['spark-submit'];
  if (modo === 'client') { maquina.push('Driver'); nodos[0].push('AM (solo pide recursos)'); } else nodos[0].push('AM + Driver');
  for (let i = 0; i < executors; i++) nodos[(i + 1) % 3].push(`Executor ${i + 1}`);
  return { maquina, nodos };
}

registerTopic({
  id: 'spark',
  simTab: 'Dónde corre el driver',
  simTitle: 'spark-submit: local, YARN cliente y YARN clúster',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { modo: 'client', n: 2 };
    const row = SIM.row(el);
    const sel = SIM.select(row, 'Modo', [['local', '--master local[*]'], ['client', '--master yarn --deploy-mode client'], ['cluster', '--master yarn --deploy-mode cluster']], (v) => { S.modo = v; pintar(); });
    sel.value = S.modo;
    SIM.slider(row, { label: '--num-executors', min: 1, max: 4, step: 1, value: S.n, fmt: (v) => String(v) }, (v) => { S.n = v; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Procesos de la aplicación Spark en tu máquina y en los nodos del clúster');
    const nota = SIM.note(el, '');
    const NOTAS = {
      local: 'Todo va en un solo proceso de tu máquina, con tantos hilos como núcleos: no se usa YARN ni el clúster. Sirve para probar con pocos datos.',
      client: 'El driver corre en tu máquina, así que ves los <code>print</code> y los resultados de <code>collect()</code> en tu terminal. Si la cierras, la aplicación muere. En YARN solo hay un ApplicationMaster que pide los contenedores para los executors.',
      cluster: 'El driver corre dentro del ApplicationMaster, en un nodo del clúster. <code>spark-submit</code> solo entrega la aplicación: puedes cerrar la terminal. Lo que imprima el programa va a los registros de YARN (<code>yarn logs -applicationId …</code>).',
    };
    function pintar() {
      const driver = S.modo === 'cluster' ? 'un nodo del clúster' : 'tu máquina';
      ro.innerHTML = `<span>El driver corre en <b data-driver>${driver}</b></span><span>Executors <b>${S.modo === 'local' ? '1 (hilos)' : S.n}</b></span><span>¿Cerrar la terminal mata la aplicación? <b>${S.modo === 'cluster' ? 'no' : 'sí'}</b></span>`;
      nota.innerHTML = NOTAS[S.modo];
      cv.redraw();
    }
    function caja(ctx, x, y, w, h, t, color) {
      ctx.fillStyle = color; ctx.globalAlpha = 0.18; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
      ctx.strokeStyle = color; ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = C.ink; ctx.fillText(t, x + w / 2, y + h / 2, w - 6);
    }
    function grupo(ctx, x, y, w, h, t, activo) {
      ctx.setLineDash([4, 3]); ctx.strokeStyle = activo ? C.muted : C.line; ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
      ctx.fillStyle = activo ? C.muted : C.line; ctx.textBaseline = 'top'; ctx.fillText(t, x + w / 2, y + 4, w - 6); ctx.textBaseline = 'middle';
    }
    function dibujar(ctx, w, h) {
      const d = despliegue(S.modo, S.n);
      ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const mw = w * 0.26, bh = 24;
      grupo(ctx, 8, 8, mw, h - 16, 'Tu máquina', true);
      d.maquina.forEach((t, i) => caja(ctx, 16, 34 + i * (bh + 8), mw - 16, bh, t, t === 'Driver' || t.startsWith('Executor') ? C.c1 : C.c3));
      const x0 = mw + 24, cw = w - x0 - 8, activo = S.modo !== 'local';
      grupo(ctx, x0, 8, cw, h - 16, activo ? 'Clúster (YARN)' : 'Clúster (no se usa)', activo);
      const nw = (cw - 32) / 3;
      for (let k = 0; k < 3; k++) {
        const nx = x0 + 8 + k * (nw + 8);
        grupo(ctx, nx, 30, nw, h - 46, `nodo${k + 1} (NodeManager)`, activo);
        d.nodos[k].forEach((t, i) => caja(ctx, nx + 6, 52 + i * (bh + 6), nw - 12, bh, t, t.includes('Driver') ? C.c1 : t.startsWith('AM') ? C.c3 : C.c2));
      }
    }
    pintar();
  },
});

/** Palabras en 4 particiones, para comparar lo que cruza el shuffle. */
export const PART = [
  ['el', 'dato', 'el', 'el', 'nodo', 'el'],
  ['el', 'nodo', 'el', 'disco', 'el', 'nodo'],
  ['dato', 'el', 'bloque', 'dato', 'el', 'dato'],
  ['el', 'el', 'nodo', 'el', 'dato', 'el'],
];

const OPS = {
  map: { tipo: 'estrecha', salida: 4, txt: 'map(lambda p: (p, 1))' },
  filter: { tipo: 'estrecha', salida: 4, txt: "filter(lambda p: p != 'el')" },
  flatMap: { tipo: 'estrecha', salida: 4, txt: 'flatMap(lambda p: list(p))' },
  coalesce: { tipo: 'estrecha', salida: 2, txt: 'coalesce(2)' },
  reduceByKey: { tipo: 'ancha', salida: 4, txt: 'map(…).reduceByKey(add)' },
  groupByKey: { tipo: 'ancha', salida: 4, txt: 'map(…).groupByKey()' },
  repartition: { tipo: 'ancha', salida: 3, txt: 'repartition(3)' },
};

/** Registros que pasan por el shuffle (0 si la operación es estrecha). */
export function porLaRed(op) {
  if (OPS[op].tipo === 'estrecha') return 0;
  if (op === 'reduceByKey') return PART.reduce((s, p) => s + new Set(p).size, 0);
  return PART.reduce((s, p) => s + p.length, 0);
}

/** Pares [origen, destino] de dependencias entre particiones. */
export function flechas(op) {
  const o = OPS[op], res = [];
  for (let i = 0; i < 4; i++) {
    if (o.tipo === 'ancha') for (let j = 0; j < o.salida; j++) res.push([i, j]);
    else res.push([i, o.salida === 4 ? i : Math.floor(i / 2)]);
  }
  return res;
}

/** Estado del simulador de linaje: 3 particiones, la i en el nodo i. */
export function nuevoLinaje() { return { cache: false, enCache: new Set(), shuffle: new Set(), leidos: 0, trabajos: 0 }; }

/** Ejecuta una acción y devuelve {tareas, leidos, detalle}. */
export function accionLinaje(st, que) {
  st.trabajos++;
  let tareas = 0, leidos = 0; const detalle = [];
  const calcularPalabras = (i) => {
    if (st.cache && st.enCache.has(i)) { detalle.push(`partición ${i}: de la caché`); return; }
    leidos++; detalle.push(`partición ${i}: lee su bloque de HDFS`);
    if (st.cache) st.enCache.add(i);
  };
  if (que === 'conteo') {
    for (let i = 0; i < 3; i++) {
      if (st.shuffle.has(i)) continue;
      tareas++; calcularPalabras(i); st.shuffle.add(i);
    }
    if (tareas === 0) detalle.push('etapa 1 saltada: los ficheros del shuffle siguen ahí');
    tareas += 3; detalle.push('etapa 2: 3 tareas suman por palabra');
  } else {
    for (let i = 0; i < 3; i++) { tareas++; calcularPalabras(i); }
  }
  st.leidos += leidos;
  return { tareas, leidos, detalle };
}

addSims('spark', [{
  tab: 'Estrechas y anchas',
  title: 'Qué transformaciones obligan a mover datos',
  init(el, SIM) {
    const C = SIM.col();
    let op = 'map';
    const row = SIM.row(el);
    const sel = SIM.select(row, 'Transformación', Object.entries(OPS).map(([k, v]) => [k, v.txt]), (v) => { op = v; pintar(); });
    sel.value = op;
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.4, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Particiones antes y después de la transformación, con sus dependencias');
    const nota = SIM.note(el, '');
    function pintar() {
      const o = OPS[op], red = porLaRed(op);
      ro.innerHTML = `<span>Dependencia <b data-tipo>${o.tipo}</b></span><span>Shuffle <b>${o.tipo === 'ancha' ? 'sí' : 'no'}</b></span><span>Etapa nueva <b>${o.tipo === 'ancha' ? 'sí' : 'no'}</b></span><span>Registros por el shuffle <b data-red>${red}</b></span>`;
      nota.innerHTML = o.tipo === 'estrecha'
        ? (op === 'coalesce' ? '<code>coalesce</code> junta particiones vecinas sin barajar: cada partición nueva sale de unas pocas anteriores, sin shuffle.' : 'Cada partición nueva sale de una sola anterior: cada nodo trabaja con lo suyo, y Spark encadena estos pasos en la misma etapa.')
        : (op === 'reduceByKey' ? 'Cada partición combina antes sus propias palabras, así que por la red solo viaja un par por palabra y partición. Compáralo con <code>groupByKey</code>.'
          : op === 'groupByKey' ? 'Viajan por la red todos los pares tal cual: 24, frente a los 12 de <code>reduceByKey</code> con los mismos datos.'
            : 'Reparte todos los registros de nuevo entre 3 particiones: todos pasan por el shuffle.');
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const o = OPS[op], sal = o.salida;
      const bx = (k, n, x) => ({ x, y: 14 + (k * (h - 28)) / n, h: (h - 28) / n - 8 });
      const xl = w * 0.08, xr = w * 0.62, bw = w * 0.3;
      ctx.strokeStyle = o.tipo === 'ancha' ? C.mid : C.c1; ctx.globalAlpha = 0.6;
      for (const [i, j] of flechas(op)) {
        const a = bx(i, 4, xl), b = bx(j, sal, xr);
        ctx.beginPath(); ctx.moveTo(xl + bw, a.y + a.h / 2); ctx.lineTo(xr, b.y + b.h / 2); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i < 4; i++) { const a = bx(i, 4, xl); ctx.strokeStyle = C.line; ctx.strokeRect(xl, a.y, bw, a.h); ctx.fillStyle = C.ink; ctx.fillText(PART[i].join(' '), xl + bw / 2, a.y + a.h / 2, bw - 6); }
      for (let j = 0; j < sal; j++) { const b = bx(j, sal, xr); ctx.strokeStyle = C.line; ctx.strokeRect(xr, b.y, bw, b.h); ctx.fillStyle = C.muted; ctx.fillText(`partición ${j}`, xr + bw / 2, b.y + b.h / 2); }
    }
    pintar();
  },
},

{
  tab: 'Linaje y caché',
  title: 'Qué se recalcula tras un fallo, con caché y sin ella',
  init(el, SIM) {
    let st = nuevoLinaje(); let ultimo = null; let msg = 'palabras = sc.textFile(…).flatMap(…) y conteo = palabras.map(…).reduceByKey(add). Nada se ha calculado todavía: solo hay un plan.';
    const row = SIM.row(el);
    const sel = SIM.select(row, 'palabras.cache()', [['no', 'sin caché'], ['si', 'con caché']], (v) => { st.cache = v === 'si'; if (!st.cache) st.enCache.clear(); msg = st.cache ? 'palabras se guardará en caché la próxima vez que se calcule.' : 'unpersist(): la caché se vacía.'; pintar(); });
    sel.value = 'no';
    const row2 = SIM.row(el);
    SIM.button(row2, 'conteo.collect()', () => { ultimo = accionLinaje(st, 'conteo'); msg = 'Acción sobre conteo.'; pintar(); });
    SIM.button(row2, 'palabras.count()', () => { ultimo = accionLinaje(st, 'palabras'); msg = 'Acción sobre palabras.'; pintar(); });
    SIM.button(row2, 'Se cae el nodo 1', () => { st.enCache.delete(1); st.shuffle.delete(1); ultimo = null; msg = 'El nodo 1 se ha caído (y otro ocupa su lugar): se pierden su caché y sus ficheros del shuffle. Los bloques de HDFS tienen réplicas en otros nodos.'; pintar(); });
    SIM.button(row2, 'Empezar de nuevo', () => { st = nuevoLinaje(); sel.value = 'no'; ultimo = null; msg = 'De vuelta al principio.'; pintar(); });
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    const nota = SIM.note(el, '');
    function pintar() {
      ro.innerHTML = `<span>Tareas de la última acción <b data-tareas>${ultimo ? ultimo.tareas : '—'}</b></span><span>Bloques leídos de HDFS en ella <b data-leidos>${ultimo ? ultimo.leidos : '—'}</b></span><span>Bloques leídos en total <b>${st.leidos}</b></span><span>Trabajos <b>${st.trabajos}</b></span>`;
      const celda = (ok, si, no) => `<td style="${ok ? 'color:var(--good)' : 'color:var(--muted)'}">${ok ? si : no}</td>`;
      caja.innerHTML = `<table class="ei-datos"><thead><tr><th></th><th>nodo 0</th><th>nodo 1</th><th>nodo 2</th></tr></thead><tbody>
        <tr><td>Bloques del fichero (HDFS)</td>${[0, 1, 2].map(() => celda(true, 'en HDFS', '')).join('')}</tr>
        <tr><td>palabras (flatMap)</td>${[0, 1, 2].map((i) => celda(st.enCache.has(i), 'en caché', 'no guardada')).join('')}</tr>
        <tr><td>Ficheros del shuffle</td>${[0, 1, 2].map((i) => celda(st.shuffle.has(i), 'en disco local', '—')).join('')}</tr>
      </tbody></table>`;
      nota.innerHTML = `${esc(msg)}${ultimo ? `<br>${ultimo.detalle.map(esc).join('; ')}.` : ''}`;
    }
    pintar();
  },
}]);

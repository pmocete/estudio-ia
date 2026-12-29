// Simuladores del tema 1 de PIA·A: cuadernos y estado oculto, entornos virtuales, basura entra-basura sale y CPU frente a GPU.
import { registerTopic, addSims } from './registro.js';

const fmt = (x, d = 2) => x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- 1. Un cuaderno y su estado oculto ----------

/** Las cuatro celdas del cuaderno. La memoria guarda cada variable como {v, float}; run(m) devuelve la salida o lanza un NameError. */
export const CELDAS = [
  { codigo: 'precio = 100', run: (m) => { m.precio = { v: 100, float: false }; return ''; } },
  { codigo: 'precio = precio * 1.21   # añade el IVA', run: (m) => { need(m, 'precio'); m.precio = { v: +(m.precio.v * 1.21).toFixed(6), float: true }; return ''; } },
  { codigo: 'descuento = 10', run: (m) => { m.descuento = { v: 10, float: false }; return ''; } },
  { codigo: 'print(precio - descuento)', run: (m) => { need(m, 'precio'); need(m, 'descuento'); return pyNum({ v: m.precio.v - m.descuento.v, float: m.precio.float || m.descuento.float }); } },
];
function need(m, v) { if (!(v in m)) throw new Error(`NameError: name '${v}' is not defined`); }
/** Escribe un número como print() de Python: un int sin decimales, un float con al menos uno (111.0). */
export function pyNum({ v, float }) {
  const r = +v.toFixed(10);
  if (!float) return String(r);
  return Number.isInteger(r) ? r.toFixed(1) : String(r);
}

/** Ejecuta una secuencia de celdas (índices) desde una memoria vacía y devuelve el estado. */
export function ejecutarCuaderno(orden) {
  const mem = {}; const contador = Array(CELDAS.length).fill(null); const salidas = Array(CELDAS.length).fill('');
  let n = 0;
  for (const i of orden) {
    n++; contador[i] = n;
    try { salidas[i] = CELDAS[i].run(mem); } catch (e) { salidas[i] = e.message; }
  }
  return { mem, contador, salidas };
}

registerTopic({
  id: 'entornos',
  simTab: 'Estado oculto',
  simTitle: 'Un cuaderno recuerda lo que ejecutaste, no lo que ves',
  initSim(el, SIM) {
    const S = { orden: [] };
    const caja = document.createElement('div'); caja.className = 'ei-nb'; el.appendChild(caja);
    const row = SIM.row(el);
    SIM.button(row, 'Ejecutar todo (en orden)', () => { S.orden.push(0, 1, 2, 3); pintar(); });
    SIM.button(row, 'Reiniciar el entorno', () => { S.orden = []; pintar(); });
    SIM.button(row, 'Reiniciar y ejecutar todo', () => { S.orden = [0, 1, 2, 3]; pintar(); }, 'pri');
    const ro = SIM.readout(el);
    const memo = document.createElement('div'); el.appendChild(memo);
    SIM.note(el, 'Pulsa ▶ en las celdas en el orden que quieras. El número entre corchetes dice en qué orden se ejecutaron. Prueba a ejecutar dos veces la segunda celda: el IVA se aplica dos veces y el código no lo delata (solo los números entre corchetes). Solo «Reiniciar y ejecutar todo» garantiza que el resultado sale del código tal como está escrito.');

    function pintar() {
      const { mem, contador, salidas } = ejecutarCuaderno(S.orden);
      caja.innerHTML = CELDAS.map((c, i) => `
        <div class="ei-nb__celda">
          <button type="button" data-celda="${i}" aria-label="Ejecutar la celda ${i + 1}">▶</button>
          <span class="ei-nb__n">[${contador[i] ?? ' '}]</span>
          <code>${esc(c.codigo)}</code>
          ${salidas[i] ? `<pre class="ei-nb__out${salidas[i].startsWith('NameError') ? ' ei-nb__err' : ''}" data-salida="${i}">${esc(salidas[i])}</pre>` : ''}
        </div>`).join('');
      caja.querySelectorAll('[data-celda]').forEach((b) => b.addEventListener('click', () => { S.orden.push(+b.dataset.celda); pintar(); }));
      const vars = Object.entries(mem);
      memo.innerHTML = `<table class="ei-tabla"><thead><tr><th>Variable en memoria</th><th>Valor</th></tr></thead><tbody>${
        vars.length ? vars.map(([k, v]) => `<tr><td>${k}</td><td data-var="${k}">${pyNum(v)}</td></tr>`).join('')
          : '<tr><td>(vacía)</td><td>el entorno acaba de arrancar</td></tr>'}</tbody></table>`;
      const ultima = S.orden.length ? S.orden[S.orden.length - 1] : null;
      const ref = ejecutarCuaderno([0, 1, 2, 3]);
      const limpio = S.orden.length > 0 && JSON.stringify(mem) === JSON.stringify(ref.mem) && salidas[3] === ref.salidas[3];
      const raro = S.orden.length && !limpio;
      ro.innerHTML = `<span>Celdas ejecutadas <b data-ejecuciones>${S.orden.length}</b></span>` +
        `<span>Estado <b data-estado>${!S.orden.length ? 'vacío' : limpio ? 'igual que ejecutar todo en orden' : raro ? 'distinto de ejecutar todo en orden' : ''}</b></span>` +
        (ultima !== null && salidas[3] && contador[3] ? `<span>Última salida de la celda 4 <b>${esc(salidas[3].split(':')[0])}</b></span>` : '');
    }
    pintar();
  },
});

// ---------- 2. Entornos virtuales ----------

export const PROYECTOS = {
  A: { nombre: 'Proyecto A (práctica del curso pasado)', necesita: 'numpy<2', instala: '1.26', ok: (v) => v && v.startsWith('1.') },
  B: { nombre: 'Proyecto B (práctica nueva)', necesita: 'numpy>=2', instala: '2.4', ok: (v) => v && v.startsWith('2.') },
};

/** Aplica una lista de acciones ('prepA', 'prepB') en el modo dado y devuelve qué numpy ve cada proyecto. */
export function estadoEntornos(modo, acciones) {
  const envs = modo === 'sistema' ? { sistema: {} } : { sistema: {}, 'entorno-a': {}, 'entorno-b': {} };
  const destino = (p) => (modo === 'sistema' ? 'sistema' : p === 'A' ? 'entorno-a' : 'entorno-b');
  for (const a of acciones) { const p = a.slice(-1); envs[destino(p)].numpy = PROYECTOS[p].instala; }
  const ve = (p) => envs[destino(p)].numpy;
  return { envs, ve, destino };
}

addSims('entornos', [{
  tab: 'Entornos virtuales',
  title: 'Dos proyectos que necesitan versiones distintas de NumPy',
  init(el, SIM) {
    const S = { modo: 'sistema', acciones: [], ejec: {} };
    const row = SIM.row(el);
    SIM.select(row, 'Dónde se instalan las librerías', [['sistema', 'Todo en el Python del sistema'], ['entornos', 'Un entorno virtual por proyecto']], (v) => { S.modo = v; S.acciones = []; S.ejec = {}; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Preparar A (pip install "numpy<2")', () => { S.acciones.push('prepA'); S.ejec = {}; pintar(); });
    SIM.button(row2, 'Preparar B (pip install "numpy>=2")', () => { S.acciones.push('prepB'); S.ejec = {}; pintar(); });
    const row3 = SIM.row(el);
    SIM.button(row3, 'Ejecutar A', () => { S.ejec.A = true; pintar(); }, 'pri');
    SIM.button(row3, 'Ejecutar B', () => { S.ejec.B = true; pintar(); }, 'pri');
    const tabla = document.createElement('div'); el.appendChild(tabla);
    const ro = SIM.readout(el);
    SIM.note(el, 'Prepara A, luego B, y ejecuta los dos. Con todo en el sistema, instalar lo que pide B <b>sustituye</b> la versión que necesitaba A: solo puede haber un NumPy por entorno. Con un entorno por proyecto, cada uno guarda sus versiones.');

    function pintar() {
      const { envs, ve, destino } = estadoEntornos(S.modo, S.acciones);
      tabla.innerHTML = `<table class="ei-tabla"><thead><tr><th>Entorno</th><th>NumPy instalado</th><th>Lo usa</th></tr></thead><tbody>${
        Object.entries(envs).map(([n, pk]) => `<tr><td>${n}</td><td data-env="${n}">${pk.numpy ?? '—'}</td><td>${
          ['A', 'B'].filter((p) => destino(p) === n).map((p) => 'proyecto ' + p).join(', ') || '—'}</td></tr>`).join('')}</tbody></table>`;
      const res = (p) => {
        if (!S.ejec[p]) return 'sin ejecutar';
        const v = ve(p);
        if (!v) return 'error: NumPy no está instalado';
        return PROYECTOS[p].ok(v) ? `funciona con NumPy ${v}` : `error: necesita ${PROYECTOS[p].necesita} y encuentra ${v}`;
      };
      const ra = res('A'), rb = res('B');
      ro.innerHTML = `<span>A <b data-a style="color:${ra.startsWith('error') ? 'var(--bad)' : ''}">${ra}</b></span><span>B <b data-b style="color:${rb.startsWith('error') ? 'var(--bad)' : ''}">${rb}</b></span>`;
    }
    pintar();
  },
}]);

// ---------- 3. Basura entra, basura sale ----------

/** Tres nubes de puntos 2D (clases 0, 1, 2). Devuelve {tr, te} con puntos {x, y, c}. */
export function datosGigo(semilla, rngFn, gauss) {
  const r = rngFn(semilla);
  const centros = [[0.27, 0.3], [0.73, 0.32], [0.5, 0.74]];
  const gen = (n) => Array.from({ length: n }, (_, i) => { const c = i % 3; return { x: centros[c][0] + 0.1 * gauss(r), y: centros[c][1] + 0.1 * gauss(r), c }; });
  return { tr: gen(150), te: gen(150) };
}
/** Ensucia las etiquetas de una fracción p del entrenamiento (las cambia por otra clase). */
export function ensuciar(tr, p, semilla, rngFn) {
  const r = rngFn(semilla + 7);
  const idx = tr.map((_, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
  const malos = new Set(idx.slice(0, Math.round(p * tr.length)));
  return tr.map((q, i) => (malos.has(i) ? { ...q, c: (q.c + 1 + Math.floor(r() * 2)) % 3, malo: true } : q));
}
/** k vecinos: vota entre los k más cercanos; un empate lo decide el más cercano de las clases empatadas. */
export function knn(tr, x, y, k = 7) {
  const d = tr.map((q) => [(q.x - x) ** 2 + (q.y - y) ** 2, q.c]).sort((a, b) => a[0] - b[0]).slice(0, k);
  const v = [0, 0, 0]; d.forEach(([, c]) => v[c]++);
  const max = Math.max(...v);
  return d.find(([, c]) => v[c] === max)[1];
}
/** Con pocos puntos, k no puede ser mayor que un tercio de ellos (si no, siempre votan las otras clases). */
export const kPara = (n) => Math.max(1, Math.min(7, Math.floor(n / 3)));
export function exactitudGigo(tr, te, k = kPara(tr.length)) {
  if (!tr.length) return 0;
  return te.filter((q) => knn(tr, q.x, q.y, k) === q.c).length / te.length;
}

addSims('entornos', [{
  tab: 'Basura entra, basura sale',
  title: 'El mismo algoritmo con datos peores',
  init(el, SIM) {
    const C = SIM.col();
    const S = { p: 0, muestra: 'todo', semilla: 3 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Etiquetas mal puestas en el entrenamiento', min: 0, max: 0.6, step: 0.05, value: 0, fmt: (v) => Math.round(v * 100) + ' %' }, (v) => { S.p = v; pintar(); });
    SIM.select(row, 'Datos de entrenamiento', [['todo', 'Toda la población'], ['izq', 'Solo la mitad izquierda'], ['pocos', 'Solo 9 puntos']], (v) => { S.muestra = v; pintar(); });
    SIM.button(SIM.row(el), 'Otros datos al azar', () => { S.semilla++; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.62, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Puntos de entrenamiento y las zonas que asigna el modelo a cada clase');
    SIM.note(el, 'Un clasificador de vecinos (k = 7, o menos si hay pocos puntos) aprende de los puntos rellenos; el color de fondo es lo que predice en cada zona. La exactitud se mide siempre con otros 150 puntos <b>limpios</b>. Los puntos con aro rojo tienen la etiqueta mal puesta. El algoritmo no cambia: solo cambian los datos.');
    let D, tr;
    function pintar() {
      D = datosGigo(S.semilla, SIM.rng, SIM.gauss);
      tr = ensuciar(D.tr, S.p, S.semilla, SIM.rng);
      if (S.muestra === 'izq') tr = tr.filter((q) => q.x < 0.5);
      if (S.muestra === 'pocos') tr = tr.filter((_, i) => i % 17 === 0);
      const acc = exactitudGigo(tr, D.te);
      const vistas = new Set(tr.map((q) => q.c)).size;
      ro.innerHTML = `<span>Puntos de entrenamiento <b>${tr.length}</b> (k = ${kPara(tr.length)})</span><span>Mal etiquetados <b>${tr.filter((q) => q.malo).length}</b></span>` +
        `<span>Clases que ha visto <b>${vistas} de 3</b></span><span>Exactitud con datos limpios <b data-exactitud>${fmt(acc * 100, 0)} %</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const paso = 8;
      for (let px = 0; px < w; px += paso) for (let py = 0; py < h; py += paso) {
        const c = knn(tr, (px + paso / 2) / w, 1 - (py + paso / 2) / h, kPara(tr.length));
        ctx.globalAlpha = 0.16; ctx.fillStyle = C.cls[c]; ctx.fillRect(px, py, paso, paso);
      }
      ctx.globalAlpha = 1;
      for (const q of tr) {
        const X = q.x * w, Y = (1 - q.y) * h;
        ctx.fillStyle = C.cls[q.c]; ctx.beginPath(); ctx.arc(X, Y, 4.5, 0, 7); ctx.fill();
        if (q.malo) { ctx.strokeStyle = C.bad; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, 7.5, 0, 7); ctx.stroke(); }
      }
    }
    pintar();
  },
}]);

// ---------- 4. CPU frente a GPU ----------

/** Modelo de juguete: la CPU tiene 8 núcleos rápidos; la GPU, 2048 núcleos 4 veces más lentos.
 *  Antes de calcular, la GPU paga un arranque fijo y la copia de los datos, proporcional a cuántos datos hay. */
export const CPU = { nucleos: 8, velocidad: 1 };
export const GPU = { nucleos: 2048, velocidad: 0.25, arranque: 400, copiaPorDato: 0.5 };
export function tiempos(ops, opsPorDato = 100) {
  const datos = Math.ceil(ops / opsPorDato);
  const cpu = Math.ceil(ops / CPU.nucleos) / CPU.velocidad;
  const envio = GPU.arranque + datos * GPU.copiaPorDato;
  const gpu = envio + Math.ceil(ops / GPU.nucleos) / GPU.velocidad;
  return { cpu, gpu, envio };
}

addSims('entornos', [{
  tab: 'CPU frente a GPU',
  title: 'Muchas cuentas pequeñas e independientes',
  init(el, SIM) {
    const C = SIM.col();
    const S = { e: 10, r: 100, t: 0, timer: null };
    const ops = () => 2 ** S.e;
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Multiplicaciones independientes', min: 6, max: 22, step: 1, value: S.e, fmt: (v) => (2 ** v).toLocaleString('es-ES') }, (v) => { S.e = v; parar(); S.t = 0; pintar(); });
    SIM.select(row, 'Operaciones por cada dato copiado', [['100', '100 (como un producto de matrices)'], ['1000', '1000'], ['10', '10'], ['1', '1 (una sola operación por dato)']], (v) => { S.r = +v; parar(); S.t = 0; pintar(); });
    const bAnim = SIM.button(SIM.row(el), 'Lanzar el cálculo', () => animar(), 'pri');
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.34, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Barras de progreso de la CPU y de la GPU');
    SIM.note(el, 'Modelo de juguete, con unidades de tiempo inventadas: la CPU tiene 8 núcleos rápidos; la GPU, 2048 núcleos cuatro veces más lentos, y antes de calcular paga un arranque y la copia de los datos a su memoria, que crece con la cantidad de datos. Con pocas cuentas gana la CPU. Con millones de operaciones gana la GPU, pero solo si se hacen muchas operaciones con cada dato copiado, como en los productos de matrices de una red neuronal.');
    function parar() { clearInterval(S.timer); S.timer = null; bAnim.textContent = 'Lanzar el cálculo'; }
    function animar() {
      if (S.timer) { parar(); return; }
      const { cpu, gpu } = tiempos(ops(), S.r); const fin = Math.max(cpu, gpu);
      S.t = 0; bAnim.textContent = 'Pausa';
      S.timer = setInterval(() => { S.t += fin / 60; if (S.t >= fin) { S.t = fin; parar(); } pintar(); }, 30);
    }
    function pintar() {
      const { cpu, gpu } = tiempos(ops(), S.r);
      const g = cpu < gpu ? 'CPU' : cpu > gpu ? 'GPU' : 'empate';
      ro.innerHTML = `<span>CPU <b data-cpu>${Math.round(cpu).toLocaleString('es-ES')}</b> u.</span><span>GPU <b data-gpu>${Math.round(gpu).toLocaleString('es-ES')}</b> u.</span><span>Gana <b data-gana>${g}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const { cpu, gpu, envio } = tiempos(ops(), S.r); const fin = Math.max(cpu, gpu);
      const t = S.timer || S.t ? S.t : fin;
      ctx.font = '14px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      [['CPU · 8 núcleos', cpu, C.c1], ['GPU · 2048 núcleos', gpu, C.c3]].forEach(([nm, tt, col], i) => {
        const y = h * (0.28 + i * 0.44), x0 = 150, L = w - x0 - 10;
        ctx.fillStyle = C.ink; ctx.textAlign = 'left'; ctx.fillText(nm, 0, y);
        ctx.fillStyle = C.mist; ctx.fillRect(x0, y - 13, L, 26);
        const ini = i === 1 ? envio : 0;
        if (i === 1) { ctx.fillStyle = C.muted; ctx.globalAlpha = 0.5; ctx.fillRect(x0, y - 13, L * Math.min(ini, t) / fin, 26); ctx.globalAlpha = 1; }
        if (t > ini) { ctx.fillStyle = col; ctx.fillRect(x0 + L * ini / fin, y - 13, L * (Math.min(t, tt) - ini) / fin, 26); }
        if (t >= tt) { ctx.fillStyle = C.ink; ctx.textAlign = 'right'; ctx.fillText('listo', x0 + L * tt / fin - 6 < x0 + 40 ? x0 + 40 : x0 + L * tt / fin - 6, y); }
      });
      ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.font = '12px system-ui, sans-serif';
      ctx.fillText('la zona gris de la GPU es el arranque y la copia de los datos', 150, h - 8);
    }
    pintar();
  },
}]);

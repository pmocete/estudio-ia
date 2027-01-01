// Simuladores del tema 1 de BDA: esquema al escribir o al leer, carga completa o incremental, y resultados parciales con un servidor de control.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const num = (x, d = 0) => x.toLocaleString('es', { maximumFractionDigits: d, minimumFractionDigits: d });

// ---------- 1. Esquema al escribir o al leer ----------

/** Registros que llegan de las tiendas. El esquema del almacén es: tienda (texto), fecha (AAAA-MM-DD), importe (número). */
export const REGISTROS = [
  { raw: '{"tienda": "Centro", "fecha": "2026-03-02", "importe": 120.5}' },
  { raw: '{"tienda": "Puerto", "fecha": "2026-03-02", "importe": "98,20"}' },
  { raw: '{"tienda": "Centro", "fecha": "02/03/2026", "importe": 40}' },
  { raw: '{"tienda": "Norte", "fecha": "2026-03-02"}' },
  { raw: '{"tienda": "Norte", "fecha": "2026-03-03", "importe": 75, "cupon": "VERANO"}' },
  { raw: 'foto_estanteria_norte.jpg (2,3 MB)' },
  { raw: '{"tienda": "Puerto", "fecha": "2026-03-03", "importe": 60}' },
];

/** Qué le pasa a un registro en el Data Warehouse (al cargar) y en el Data Lake (al leer para calcular el importe medio). */
export function destino(raw) {
  let o;
  try { o = JSON.parse(raw); } catch { return { dw: ['rechazado', 'no es un registro de venta: no encaja en ninguna tabla'], lake: ['guardado', 'al leer: no es JSON, el análisis lo tiene que saltar', true] }; }
  if (!('importe' in o)) return { dw: ['rechazado', 'falta el importe, que es obligatorio'], lake: ['guardado', 'al leer: sin importe, hay que decidir si se ignora', true] };
  if (typeof o.importe !== 'number') return { dw: ['corregido', `el importe «${o.importe}» se convierte a número al cargar`], lake: ['guardado', 'al leer: el importe es texto con coma; sin convertirlo, el cálculo falla', true] };
  if (!/^\d{4}-\d\d-\d\d$/.test(o.fecha)) return { dw: ['corregido', `la fecha «${o.fecha}» se pasa a AAAA-MM-DD al cargar`], lake: ['guardado', 'al leer: fecha en otro formato; hay que reconocerla', true] };
  if (Object.keys(o).some((k) => !['tienda', 'fecha', 'importe'].includes(k))) return { dw: ['cargado', 'el campo extra «cupon» no está en el esquema y se descarta'], lake: ['guardado', 'al leer: el cupón sigue ahí por si un día se quiere analizar'] };
  return { dw: ['cargado', 'encaja en el esquema'], lake: ['guardado', 'al leer: se usa sin problemas'] };
}

registerTopic({
  id: 'bdaintro',
  simTab: 'Al escribir o al leer',
  simTitle: 'Los mismos registros en un Data Warehouse y en un Data Lake',
  initSim(el, SIM) {
    const S = { modo: 'dw' };
    const row = SIM.row(el);
    SIM.select(row, 'Dónde se guardan', [['dw', 'Data Warehouse (esquema al escribir)'], ['lake', 'Data Lake (esquema al leer)']], (v) => { S.modo = v; pintar(); });
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; el.appendChild(caja);
    SIM.note(el, 'El almacén tiene un esquema fijo: <code>tienda</code>, <code>fecha</code> (AAAA-MM-DD) e <code>importe</code> (número). Todo lo que no encaja se arregla o se rechaza <b>al cargar</b>, así que lo que queda dentro es limpio pero incompleto. El lago lo guarda todo tal cual; los mismos problemas aparecen después, <b>cada vez que alguien lee</b> los datos para un análisis, y cada análisis tiene que resolverlos.');
    function pintar() {
      const filas = REGISTROS.map((r) => ({ raw: r.raw, d: destino(r.raw)[S.modo] }));
      const cuenta = (e) => filas.filter((f) => f.d[0] === e).length;
      ro.innerHTML = S.modo === 'dw'
        ? `<span>Cargados <b data-cargados>${cuenta('cargado')}</b></span><span>Corregidos al cargar <b>${cuenta('corregido')}</b></span><span>Rechazados <b data-rechazados>${cuenta('rechazado')}</b></span>`
        : `<span>Guardados <b data-cargados>${cuenta('guardado')}</b></span><span>Rechazados <b data-rechazados>0</b></span><span>Problemas que quedan para quien lea <b>${filas.filter((f) => f.d[2]).length}</b></span>`;
      const color = { cargado: 'var(--good)', corregido: 'var(--mid)', rechazado: 'var(--bad)', guardado: 'var(--c1)' };
      caja.innerHTML = `<table class="ei-tabla"><thead><tr><th>Registro que llega</th><th>${S.modo === 'dw' ? 'Al cargar' : 'Al guardar'}</th><th>Por qué</th></tr></thead><tbody>${filas.map((f) => `<tr><td class="ei-largo"><code>${esc(f.raw)}</code></td><td><b style="color:${color[f.d[0]]}">${f.d[0]}</b></td><td class="ei-largo">${esc(f.d[1])}</td></tr>`).join('')}</tbody></table>`;
    }
    pintar();
  },
});

/** Trozos contiguos de tamaños crecientes (proporcionales a 1, 2, …, n). */
export function partir(datos, n) {
  const w = [...Array(n).keys()].map((i) => i + 1), W = w.reduce((a, b) => a + b);
  const tam = w.map((x) => Math.max(1, Math.floor((datos.length * x) / W)));
  tam[n - 1] += datos.length - tam.reduce((a, b) => a + b);
  let k = 0;
  return tam.map((t) => datos.slice(k, (k += t)));
}

// ---------- 2. Carga completa o incremental ----------

/** Filas que mueve cada estrategia en `dias` días, con una tabla que crece un `nuevas` % y cambia un `cambian` % cada día. */
export function cargas({ filas, nuevas, cambian, dias }) {
  const completa = [], incremental = [];
  let n = filas;
  for (let d = 1; d <= dias; d++) {
    const alta = Math.round(n * nuevas / 100), mod = Math.round(n * cambian / 100);
    n += alta;
    completa.push(n);
    incremental.push(alta + mod);
  }
  return { completa, incremental, total: { completa: completa.reduce((a, b) => a + b, 0), incremental: incremental.reduce((a, b) => a + b, 0) } };
}

addSims('bdaintro', [{
  tab: 'Completa o incremental',
  title: 'Cuántas filas mueve cada forma de cargar',
  init(el, SIM) {
    const C = SIM.col();
    const S = { exp: 6, nuevas: 0.5, cambian: 1, dias: 30 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Filas en el origen', min: 3, max: 9, step: 0.5, value: S.exp, fmt: (v) => num(Math.round(10 ** v)) }, (v) => { S.exp = v; pintar(); });
    SIM.slider(row, { label: 'Filas nuevas al día', min: 0, max: 5, step: 0.1, value: S.nuevas, fmt: (v) => `${String(v).replace('.', ',')} %` }, (v) => { S.nuevas = v; pintar(); });
    SIM.slider(row, { label: 'Filas modificadas al día', min: 0, max: 100, step: 0.5, value: S.cambian, fmt: (v) => `${String(v).replace('.', ',')} %` }, (v) => { S.cambian = v; pintar(); });
    SIM.slider(row, { label: 'Días', min: 1, max: 90, step: 1, value: S.dias }, (v) => { S.dias = v; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.32, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Filas movidas cada día por la carga completa y por la incremental');
    SIM.note(el, 'La carga <b>completa</b> copia la tabla entera cada día, así que mueve más a medida que la tabla crece. La <b>incremental</b> solo copia las filas nuevas y las modificadas. Si casi todo cambia cada día, la diferencia se reduce: la incremental compensa cuando lo que cambia es una parte pequeña. Y tiene un punto ciego que aquí no se ve: con una marca de fecha o un id creciente, <b>no detecta las filas borradas</b> en el origen.');
    const dat = () => cargas({ filas: Math.round(10 ** S.exp), nuevas: S.nuevas, cambian: S.cambian, dias: S.dias });
    function pintar() {
      const r = dat();
      ro.innerHTML = `<span>Completa, en total <b data-completa>${num(r.total.completa)}</b> filas</span><span>Incremental, en total <b data-incremental>${num(r.total.incremental)}</b> filas</span><span>La incremental mueve <b>${num(100 * r.total.incremental / r.total.completa, 1)} %</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const r = dat(), max = Math.max(...r.completa), n = r.completa.length, x0 = 50, bw = (w - x0 - 10) / n;
      ctx.font = '12px system-ui, sans-serif'; ctx.fillStyle = C.muted; ctx.textAlign = 'left';
      ctx.fillText('filas movidas cada día', x0, 12);
      for (let i = 0; i < n; i++) {
        const hc = (r.completa[i] / max) * (h - 40), hi = (r.incremental[i] / max) * (h - 40);
        ctx.fillStyle = C.c2; ctx.fillRect(x0 + i * bw + 1, h - 20 - hc, Math.max(1, bw / 2 - 1), hc);
        ctx.fillStyle = C.c1; ctx.fillRect(x0 + i * bw + bw / 2, h - 20 - hi, Math.max(1, bw / 2 - 1), Math.max(hi, 1));
      }
      ctx.fillStyle = C.c2; ctx.fillRect(w - 180, 4, 10, 10); ctx.fillStyle = C.ink; ctx.fillText('completa', w - 165, 13);
      ctx.fillStyle = C.c1; ctx.fillRect(w - 95, 4, 10, 10); ctx.fillStyle = C.ink; ctx.fillText('incremental', w - 80, 13);
      ctx.fillStyle = C.muted; ctx.textAlign = 'center'; ctx.fillText(`día 1`, x0 + bw / 2, h - 5); ctx.fillText(`día ${n}`, x0 + (n - 0.5) * bw, h - 5);
    }
    pintar();
  },
},

// ---------- 3. Parciales, combinador y servidor de control ----------

{
  tab: 'Parciales y control',
  title: 'Resultados parciales, combinador y servidor de control',
  init(el, SIM) {
    const C = SIM.col();
    const DATOS = [2, 3, 5, 6, 7, 8, 9, 11, 12, 14, 15, 20];
    const S = { n: 3, caidos: new Set(), modo: 'sumas' };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Trabajadores', min: 2, max: 5, step: 1, value: S.n }, (v) => { S.n = v; S.caidos.clear(); pintar(); });
    SIM.select(row, 'Qué manda cada trabajador', [['sumas', 'Su suma y su cuenta'], ['medias', 'Solo su media']], (v) => { S.modo = v; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Tirar un trabajador', () => { const vivos = [...Array(S.n).keys()].filter((i) => !S.caidos.has(i)); if (vivos.length > 1) S.caidos.add(vivos[vivos.length - 1]); pintar(); });
    SIM.button(row2, 'Reiniciar', () => { S.caidos.clear(); pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Trabajadores con sus trozos de datos, el combinador y el servidor de control');
    SIM.note(el, 'Los datos se reparten en trozos de <b>distinto tamaño</b>, uno por trabajador, como pasa en la realidad (los ficheros no miden todos lo mismo). Si un trabajador cae, el <b>servidor de control</b> lo detecta y le pasa su trozo a otro que siga vivo: el resultado no cambia, solo tarda más. Si los trabajadores mandan solo su media, el combinador promedia medias de trozos de distinto tamaño y se equivoca.');
    function reparto() {
      const trozos = partir(DATOS, S.n);
      const vivos = [...Array(S.n).keys()].filter((i) => !S.caidos.has(i));
      const asignados = Array.from({ length: S.n }, () => []);
      trozos.forEach((t, i) => { const quien = S.caidos.has(i) ? vivos[i % vivos.length] : i; asignados[quien].push(t); });
      return { trozos, asignados, vivos };
    }
    function pintar() {
      const { trozos } = reparto();
      const real = DATOS.reduce((a, b) => a + b, 0) / DATOS.length;
      const res = S.modo === 'sumas'
        ? trozos.reduce((a, t) => a + t.reduce((x, y) => x + y, 0), 0) / trozos.reduce((a, t) => a + t.length, 0)
        : trozos.reduce((a, t) => a + t.reduce((x, y) => x + y, 0) / t.length, 0) / trozos.length;
      ro.innerHTML = `<span>Media real <b>${num(real, 3)}</b></span><span>Media del combinador <b data-media style="color:${Math.abs(res - real) < 1e-9 ? C.good : C.bad}">${num(res, 3)}</b></span><span>Trabajadores caídos <b data-caidos>${S.caidos.size}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const { trozos, asignados } = reparto();
      const bw = Math.min(150, (w - 20) / S.n - 10), y0 = 40, bh = h * 0.42;
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = C.muted; ctx.fillText('Servidor de control: reparte trozos y vigila', w / 2, 14);
      const cx = w / 2, cy = h - 24;
      for (let i = 0; i < S.n; i++) {
        const x = 10 + i * ((w - 20) / S.n) + ((w - 20) / S.n - bw) / 2;
        const caido = S.caidos.has(i);
        ctx.globalAlpha = caido ? 0.35 : 1;
        ctx.strokeStyle = caido ? C.bad : C.line; ctx.lineWidth = 2; ctx.strokeRect(x, y0, bw, bh);
        ctx.fillStyle = C.ink; ctx.fillText(`Trabajador ${i + 1}${caido ? ' ✗' : ''}`, x + bw / 2, y0 + 12);
        asignados[i].forEach((t, k) => {
          const propio = t === trozos[i];
          ctx.fillStyle = propio ? C.c1 : C.c2;
          ctx.fillText(`[${t.join(', ')}]`, x + bw / 2, y0 + 32 + k * 18);
          const s = t.reduce((a, b) => a + b, 0);
          ctx.fillStyle = C.muted;
          ctx.fillText(S.modo === 'sumas' ? `suma ${s}, cuenta ${t.length}` : `media ${num(s / t.length, 2)}`, x + bw / 2, y0 + 32 + k * 18 + 9 + (asignados[i].length > 1 ? 0 : 9));
        });
        ctx.globalAlpha = 1;
        if (!caido) { ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + bw / 2, y0 + bh); ctx.lineTo(cx, cy - 12); ctx.stroke(); }
      }
      ctx.fillStyle = C.ink; ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(S.modo === 'sumas' ? 'Combinador: suma de sumas ÷ suma de cuentas' : 'Combinador: media de las medias', cx, cy);
    }
    pintar();
  },
}]);

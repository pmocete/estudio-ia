// Simuladores del tema 1 de SBD: cuánto se tarda en leer un volumen, las V de una fuente de datos y el viaje de un clic por las capas.
import { registerTopic, addSims } from './registro.js';

/** Formatea bytes en unidades del SI. */
export function fmtBytes(b) {
  const u = ['B', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB'];
  let i = 0;
  while (b >= 1000 && i < u.length - 1) { b /= 1000; i++; }
  return `${b >= 100 ? b.toFixed(0) : b >= 10 ? b.toFixed(1) : b.toFixed(2)} ${u[i]}`.replace('.', ',');
}
/** Formatea segundos en la unidad más legible. */
export function fmtTiempo(s) {
  if (s < 1e-3) return `${(s * 1e6).toFixed(0)} µs`;
  if (s < 1) return `${(s * 1000).toFixed(0)} ms`;
  if (s < 60) return `${s.toFixed(1)} s`.replace('.', ',');
  if (s < 3600) return `${(s / 60).toFixed(1)} min`.replace('.', ',');
  if (s < 86400) return `${(s / 3600).toFixed(1)} h`.replace('.', ',');
  if (s < 365 * 86400) return `${(s / 86400).toFixed(1)} días`.replace('.', ',');
  return `${(s / (365 * 86400)).toFixed(1)} años`.replace('.', ',');
}

const MEDIOS = { disco: { n: 'Disco duro (200 MB/s)', v: 200e6 }, ssd: { n: 'SSD (2 GB/s)', v: 2e9 }, ram: { n: 'Memoria RAM (10 GB/s)', v: 10e9 } };

// ---------- 1. Tiempo de lectura ----------

registerTopic({
  id: 'introbd',
  simTab: 'Tiempo de lectura',
  simTitle: '¿Cuánto se tarda en leer todos los datos?',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { exp: 12, nodos: 1, medio: 'disco' };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Volumen', min: 6, max: 18, step: 0.5, value: S.exp, fmt: (v) => fmtBytes(10 ** v) }, (v) => { S.exp = v; pintar(); });
    SIM.slider(row, { label: 'Máquinas leyendo a la vez', min: 0, max: 4, step: 0.25, value: 0, fmt: (v) => Math.round(10 ** v).toLocaleString('es') }, (v) => { S.nodos = Math.round(10 ** v); pintar(); });
    SIM.select(row, 'Dónde están los datos', Object.entries(MEDIOS).map(([k, m]) => [k, m.n]), (v) => { S.medio = v; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.32, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Tiempo de lectura en una escala logarítmica, de un milisegundo a un siglo');
    SIM.note(el, 'La escala es <b>logarítmica</b>: cada marca es mucho más que la anterior. Subir el volumen un paso de mil (de TB a PB) multiplica el tiempo por mil; repartir los datos entre mil máquinas que leen a la vez lo divide por mil. Esto solo cuenta <b>leer</b>, sin calcular nada y suponiendo que el reparto es perfecto: en la realidad coordinar las máquinas también cuesta (lo verás en el tema 2).');
    const t = () => 10 ** S.exp / MEDIOS[S.medio].v / S.nodos;
    function pintar() {
      ro.innerHTML = `<span>Volumen <b data-vol>${fmtBytes(10 ** S.exp)}</b></span><span>Por máquina <b>${fmtBytes(10 ** S.exp / S.nodos)}</b></span><span>Tiempo <b data-tiempo>${fmtTiempo(t())}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const marcas = [[1e-3, '1 ms'], [1, '1 s'], [60, '1 min'], [3600, '1 h'], [86400, '1 día'], [30 * 86400, '1 mes'], [365 * 86400, '1 año'], [100 * 365 * 86400, '1 siglo']];
      const lo = Math.log10(1e-3), hi = Math.log10(100 * 365 * 86400), x = (s) => 20 + ((Math.log10(s) - lo) / (hi - lo)) * (w - 40);
      const yb = h * 0.55;
      ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, yb); ctx.lineTo(w - 20, yb); ctx.stroke();
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = C.muted;
      for (const [s, l] of marcas) { ctx.beginPath(); ctx.moveTo(x(s), yb - 6); ctx.lineTo(x(s), yb + 6); ctx.stroke(); ctx.fillText(l, x(s), yb + 22); }
      const tt = Math.min(Math.max(t(), 1e-3), 100 * 365 * 86400);
      const col = t() < 60 ? C.good : t() < 86400 ? C.mid : C.bad;
      ctx.fillStyle = col; ctx.globalAlpha = 0.25; ctx.fillRect(20, yb - 14, x(tt) - 20, 28); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(x(tt), yb, 9, 0, 7); ctx.fill();
      ctx.fillStyle = C.ink; ctx.font = '600 14px system-ui, sans-serif'; ctx.fillText(fmtTiempo(t()), Math.min(Math.max(x(tt), 50), w - 50), yb - 24);
    }
    pintar();
  },
});

// ---------- 2. Las V de una fuente de datos ----------

/** Cálculo de las V de una fuente: lo usa el simulador y se puede probar. */
export function vDeFuente({ dispositivos, cadaSeg, bytes, errores }) {
  const porSeg = dispositivos / cadaSeg;
  const alDia = porSeg * 86400;
  return { porSeg, alDia, bytesAno: alDia * bytes * 365, malosDia: alDia * errores / 100 };
}
/** Redondea a dos cifras significativas (1995 → 2000). */
const redondo = (x) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
const FORMATOS = ['Tabla (CSV, SQL)', 'JSON de una API', 'Texto libre', 'Imágenes', 'Vídeo'];

addSims('introbd', [{
  tab: 'Las V',
  title: 'Las V de una fuente de datos',
  init(el, SIM) {
    const C = SIM.col();
    const S = { disp: 2000, cada: 5, bytes: 200, err: 2, capSeg: 5000, disco: 100, fmts: new Set([1]) };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Dispositivos', min: 1, max: 6, step: 0.1, value: Math.log10(S.disp), fmt: (v) => redondo(10 ** v).toLocaleString('es') }, (v) => { S.disp = redondo(10 ** v); pintar(); });
    SIM.slider(row, { label: 'Un mensaje cada', min: 1, max: 3600, step: 1, value: S.cada, fmt: (v) => `${v} s` }, (v) => { S.cada = v; pintar(); });
    SIM.slider(row, { label: 'Tamaño del mensaje', min: 50, max: 5000, step: 50, value: S.bytes, fmt: (v) => `${v} B` }, (v) => { S.bytes = v; pintar(); });
    SIM.slider(row, { label: 'Mensajes erróneos', min: 0, max: 20, step: 0.5, value: S.err, fmt: (v) => `${String(v).replace('.', ',')} %` }, (v) => { S.err = v; pintar(); });
    const checks = document.createElement('div'); checks.className = 'ei-checks'; el.appendChild(checks);
    FORMATOS.forEach((f, i) => {
      const l = document.createElement('label'); l.className = 'ctrl ei-sim__check';
      l.innerHTML = `<input type="checkbox"${S.fmts.has(i) ? ' checked' : ''}><span>${f}</span>`;
      l.querySelector('input').addEventListener('change', (e) => { e.target.checked ? S.fmts.add(i) : S.fmts.delete(i); pintar(); });
      checks.appendChild(l);
    });
    const row2 = SIM.row(el);
    SIM.slider(row2, { label: 'Una máquina procesa (mensajes/s)', min: 500, max: 50000, step: 500, value: S.capSeg, fmt: (v) => v.toLocaleString('es') }, (v) => { S.capSeg = v; pintar(); });
    SIM.slider(row2, { label: 'Disco de una máquina', min: 1, max: 500, step: 1, value: S.disco, fmt: (v) => `${v} TB` }, (v) => { S.disco = v; pintar(); });
    const cv = SIM.canvas(el, 0.48, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Barras de volumen, velocidad, variedad y veracidad comparadas con lo que aguanta una máquina');
    const ro = SIM.readout(el);
    SIM.note(el, 'Las dos primeras barras comparan la fuente con lo que aguanta <b>una</b> máquina (los dos últimos controles son supuestos: cámbialos). Si pasan la línea, una sola máquina no basta y hay que repartir: el <b>volumen</b> se dispara al acumular un año y la <b>velocidad</b> por el ritmo de llegada, aunque los mensajes sean pequeños. La <b>variedad</b> y la <b>veracidad</b> van aparte porque <b>no se arreglan con más máquinas</b>: cada formato nuevo exige otro proceso para integrarlo, y cada mensaje erróneo hay que detectarlo y limpiarlo, haya una máquina o mil.');
    function calc() { return vDeFuente({ dispositivos: S.disp, cadaSeg: S.cada, bytes: S.bytes, errores: S.err }); }
    function pintar() {
      const r = calc();
      ro.innerHTML = `<span>Llegan <b data-porseg>${Math.round(r.porSeg).toLocaleString('es')}</b> mensajes/s</span><span>Al año <b data-ano>${fmtBytes(r.bytesAno)}</b></span><span>Erróneos al día <b>${Math.round(r.malosDia).toLocaleString('es')}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const r = calc();
      const conLimite = [
        ['Volumen (un año)', r.bytesAno / (S.disco * 1e12), fmtBytes(r.bytesAno)],
        ['Velocidad', r.porSeg / S.capSeg, `${Math.round(r.porSeg).toLocaleString('es')} msg/s`],
      ];
      const aparte = [
        ['Variedad', S.fmts.size / FORMATOS.length, `${S.fmts.size} formato${S.fmts.size === 1 ? '' : 's'} que integrar`],
        ['Veracidad', Math.min(r.malosDia / 1e6, 1), `${Math.round(r.malosDia).toLocaleString('es')} mensajes que limpiar al día`],
      ];
      const x0 = 140, xl = x0 + (w - x0 - 20) * 0.5, bh = (h - 48) / 4;
      ctx.font = '13px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      const barra = (n, frac, txt, y, col, max) => {
        const ancho = Math.min(frac, 2) * max;
        ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.fillText(n, 8, y + bh / 2);
        ctx.fillStyle = col; ctx.globalAlpha = 0.8; ctx.fillRect(x0, y + 6, Math.max(ancho, 2), bh - 12); ctx.globalAlpha = 1;
        ctx.fillStyle = C.ink; ctx.fillText(txt + (frac > 2 ? ' →' : ''), Math.min(x0 + ancho + 6, w - 200), y + bh / 2);
      };
      conLimite.forEach(([n, f, t], i) => barra(n, f, t, 8 + i * bh, f > 1 ? C.bad : f > 0.6 ? C.mid : C.good, xl - x0));
      ctx.strokeStyle = C.ink; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(xl, 4); ctx.lineTo(xl, 8 + 2 * bh); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.muted; ctx.textAlign = 'center'; ctx.fillText('límite de una máquina', xl, 8 + 2 * bh + 10);
      const y2 = 8 + 2 * bh + 26;
      ctx.textAlign = 'left'; ctx.fillText('No se arreglan añadiendo máquinas:', 8, y2 - 4);
      aparte.forEach(([n, f, t], i) => barra(n, f, t, y2 + i * bh, C.c5, (w - x0 - 220)));
    }
    pintar();
  },
}]);

// ---------- 3. El viaje de un clic ----------

export const CAPAS = [
  { n: 'Ingesta', p: '¿Cómo llega?', d: 'Recibe los eventos de la app (cada clic en «Comprar») a través de una API. Aquí llegan tal cual, con duplicados (la app reintenta si la red falla) y algún pedido con datos imposibles.' },
  { n: 'Almacenamiento', p: '¿Dónde se guarda?', d: 'Guarda el dato en bruto, repartido entre varios nodos y con copias, para no perderlo y poder reprocesarlo.' },
  { n: 'Procesamiento', p: '¿Cómo se limpia y se calcula?', d: 'Quita duplicados y descarta lo imposible; después agrega (ventas por hora, por producto).' },
  { n: 'Análisis', p: '¿Qué decisión permite?', d: 'El cuadro de mando que mira la dirección: ventas del día, productos estrella.' },
];

addSims('introbd', [{
  tab: 'El viaje de un clic',
  title: 'El viaje de un clic de «Comprar» por las capas',
  init(el, SIM) {
    const C = SIM.col();
    const r = SIM.rng(7);
    const S = { ev: [], limpiar: true, reales: 0, contadas: 0, timer: null, sel: 0, id: 0 };
    const row = SIM.row(el);
    SIM.button(row, 'Comprar (1 clic)', () => lanzar(1), 'sig');
    SIM.button(row, 'Rebajas (40 clics)', () => lanzar(40));
    SIM.button(row, 'Vaciar', () => { S.ev = []; S.reales = 0; S.contadas = 0; pintar(); });
    const cb = document.createElement('label'); cb.className = 'ctrl ei-sim__check';
    cb.innerHTML = '<input type="checkbox" checked><span>Capa de procesamiento activa (limpiar)</span>';
    cb.querySelector('input').addEventListener('change', (e) => { S.limpiar = e.target.checked; });
    row.appendChild(cb);
    SIM.select(SIM.row(el), 'Explicar la capa', CAPAS.map((c, i) => [i, `${i + 1}. ${c.n}`]), (v) => { S.sel = +v; pintar(); });
    const cv = SIM.canvas(el, 0.34, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Eventos que avanzan por las capas de ingesta, almacenamiento, procesamiento y análisis');
    const ro = SIM.readout(el);
    const desc = SIM.note(el, '');
    SIM.note(el, 'Los puntos <b style="color:var(--c4)">rosas</b> son clics duplicados o con datos imposibles (uno de cada cinco, más o menos). Con la capa de procesamiento activa se descartan antes de llegar al cuadro de mando; si la desactivas, llegan todos y la dirección ve <b>más ventas de las que hubo</b>.');
    function lanzar(n) {
      for (let i = 0; i < n; i++) {
        const malo = r() < 0.2;
        if (!malo) S.reales++;
        S.ev.push({ id: S.id++, x: -i * 0.035, y: 0.15 + r() * 0.7, malo, fuera: false, contado: false });
      }
      if (!S.timer) S.timer = setInterval(paso, 30);
      pintar();
    }
    function paso() {
      for (const e of S.ev) {
        if (e.fuera) continue;
        e.x += 0.008;
        if (S.limpiar && e.malo && e.x > 0.625) e.fuera = true;
        if (e.x >= 0.95 && !e.contado) { e.contado = true; S.contadas++; e.fuera = true; }
      }
      S.ev = S.ev.filter((e) => !e.fuera || e.x < 0.7);
      if (S.ev.every((e) => e.fuera)) { clearInterval(S.timer); S.timer = null; S.ev = []; }
      pintar();
    }
    function pintar() {
      const c = CAPAS[S.sel];
      ro.innerHTML = `<span>Compras reales <b data-reales>${S.reales}</b></span><span>Ventas en el cuadro de mando <b data-contadas style="color:${S.contadas > S.reales ? 'var(--bad)' : 'inherit'}">${S.contadas}</b></span>`;
      desc.innerHTML = `<b>${c.n}</b> · ${c.p} ${c.d}`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const cw = w / 4;
      ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center';
      CAPAS.forEach((c, i) => {
        ctx.fillStyle = i === S.sel ? C.mist : C.bg; ctx.fillRect(i * cw + 4, 4, cw - 8, h - 8);
        ctx.strokeStyle = i === S.sel ? C.acc : C.line; ctx.lineWidth = i === S.sel ? 2 : 1; ctx.strokeRect(i * cw + 4, 4, cw - 8, h - 8);
        ctx.fillStyle = C.muted; ctx.fillText(`${i + 1}. ${c.n}`, i * cw + cw / 2, 22);
      });
      for (const e of S.ev) {
        if (e.x < 0 || e.fuera) continue;
        ctx.fillStyle = e.malo ? C.c4 : C.c1;
        ctx.beginPath(); ctx.arc(e.x * w, 30 + e.y * (h - 40), 5, 0, 7); ctx.fill();
      }
    }
    pintar();
  },
}]);

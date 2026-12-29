// Simuladores del tema 8 de MIA (visión por computador).
import { registerTopic, addSims } from './registro.js';

const fmt = (x, d = 2) => x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- Imágenes en escala de grises: {w, h, d: Float32Array} ----------

export function nueva(w, h, v = 0) { return { w, h, d: new Float32Array(w * h).fill(v) }; }
const px = (im, x, y) => im.d[clamp(y, 0, im.h - 1) * im.w + clamp(x, 0, im.w - 1)];

/** Escena de prueba: fondo en degradado, un disco claro, un cuadrado oscuro y un triángulo. */
export function escena(w = 48, h = 48, ruido = 0, seed = 3) {
  const im = nueva(w, h);
  let s = seed >>> 0 || 1;
  const r = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const g = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 70 + (40 * x) / w;
    const u = x / w, t = y / h;
    if ((u - 0.3) ** 2 + (t - 0.32) ** 2 < 0.035) v = 215;
    if (u > 0.58 && u < 0.86 && t > 0.14 && t < 0.42) v = 25;
    if (t > 0.58 && t < 0.88 && Math.abs(u - 0.62) < (t - 0.58) * 0.75) v = 160;
    if (u > 0.1 && u < 0.18 && t > 0.6 && t < 0.9) v = 240;
    im.d[y * w + x] = clamp(v + ruido * g(), 0, 255);
  }
  return im;
}

/** Correlación con un filtro 3x3 (como cv2.filter2D), replicando el borde. */
export function filtrar(im, k) {
  const o = nueva(im.w, im.h), t = Math.round(Math.sqrt(k.length)), m = (t - 1) / 2;
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) {
    let s = 0;
    for (let j = 0; j < t; j++) for (let i = 0; i < t; i++) s += k[j * t + i] * px(im, x + i - m, y + j - m);
    o.d[y * im.w + x] = s;
  }
  return o;
}

export const KERNELS = {
  identidad: { n: 'Identidad', k: [0, 0, 0, 0, 1, 0, 0, 0, 0] },
  media: { n: 'Media 3×3 (suaviza)', k: Array(9).fill(1 / 9) },
  gauss: { n: 'Gaussiano 3×3 (suaviza)', k: [1, 2, 1, 2, 4, 2, 1, 2, 1].map((v) => v / 16) },
  sobelx: { n: 'Sobel X (bordes verticales)', k: [-1, 0, 1, -2, 0, 2, -1, 0, 1] },
  sobely: { n: 'Sobel Y (bordes horizontales)', k: [-1, -2, -1, 0, 0, 0, 1, 2, 1] },
  laplace: { n: 'Laplace (segunda derivada)', k: [0, 1, 0, 1, -4, 1, 0, 1, 0] },
  realce: { n: 'Realce (enfoca)', k: [0, -1, 0, -1, 5, -1, 0, -1, 0] },
};

/** Dibuja una imagen gris en un rectángulo del canvas, píxeles grandes y nítidos. */
function pintarImagen(ctx, im, x, y, w, h, modo = 'gris') {
  const off = document.createElement('canvas');
  off.width = im.w; off.height = im.h;
  const o = off.getContext('2d'), id = o.createImageData(im.w, im.h);
  let lo = 0, hi = 255;
  if (modo === 'auto') { lo = Math.min(...im.d); hi = Math.max(...im.d); if (hi - lo < 1e-9) hi = lo + 1; }
  if (modo === 'abs') { lo = 0; hi = Math.max(1e-9, ...Array.from(im.d, Math.abs)); }
  for (let i = 0; i < im.d.length; i++) {
    const v = modo === 'abs' ? Math.abs(im.d[i]) : im.d[i];
    const g = Math.round(clamp(((v - lo) / (hi - lo)) * 255, 0, 255));
    id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = g; id.data[i * 4 + 3] = 255;
  }
  o.putImageData(id, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, x, y, w, h);
}
function pintarRGB(ctx, w0, h0, rgb, x, y, w, h) {
  const off = document.createElement('canvas');
  off.width = w0; off.height = h0;
  const o = off.getContext('2d'), id = o.createImageData(w0, h0);
  for (let i = 0; i < w0 * h0; i++) { id.data[i * 4] = rgb[i * 3]; id.data[i * 4 + 1] = rgb[i * 3 + 1]; id.data[i * 4 + 2] = rgb[i * 3 + 2]; id.data[i * 4 + 3] = 255; }
  o.putImageData(id, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, x, y, w, h);
}
function rotulo(ctx, C, txt, x, y) { ctx.fillStyle = C.muted; ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(txt, x, y); }

export function rgbAHsv(r, g, b) {
  const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn;
  let h = 0;
  if (d) { if (mx === R) h = 60 * (((G - B) / d) % 6); else if (mx === G) h = 60 * ((B - R) / d + 2); else h = 60 * ((R - G) / d + 4); }
  if (h < 0) h += 360;
  return [Math.round(h), mx ? Math.round((d / mx) * 100) : 0, Math.round(mx * 100)];
}

/** Umbral de Otsu: el que maximiza la varianza entre las dos clases. */
export function otsu(hist) {
  const total = hist.reduce((a, b) => a + b, 0);
  let sum = 0; hist.forEach((c, i) => { sum += i * c; });
  let wB = 0, sumB = 0, mejor = 0, umbral = 0;
  for (let t = 0; t < 256; t++) {
    wB += hist[t]; if (!wB) continue;
    const wF = total - wB; if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB, mF = (sum - sumB) / wF, v = wB * wF * (mB - mF) ** 2;
    if (v > mejor) { mejor = v; umbral = t; }
  }
  return umbral;
}

/** Canny paso a paso. Devuelve las imágenes intermedias. */
export function canny(im, bajo, alto) {
  const g5 = [2, 4, 5, 4, 2, 4, 9, 12, 9, 4, 5, 12, 15, 12, 5, 4, 9, 12, 9, 4, 2, 4, 5, 4, 2].map((v) => v / 159);
  const suave = filtrar(im, g5);
  const gx = filtrar(suave, KERNELS.sobelx.k), gy = filtrar(suave, KERNELS.sobely.k);
  const mag = nueva(im.w, im.h), nms = nueva(im.w, im.h), fin = nueva(im.w, im.h);
  for (let i = 0; i < mag.d.length; i++) mag.d[i] = Math.hypot(gx.d[i], gy.d[i]);
  for (let y = 1; y < im.h - 1; y++) for (let x = 1; x < im.w - 1; x++) {
    const i = y * im.w + x;
    let a = (Math.atan2(gy.d[i], gx.d[i]) * 180) / Math.PI; if (a < 0) a += 180;
    const [dx, dy] = a < 22.5 || a >= 157.5 ? [1, 0] : a < 67.5 ? [1, 1] : a < 112.5 ? [0, 1] : [-1, 1];
    const v = mag.d[i];
    if (v >= px(mag, x + dx, y + dy) && v >= px(mag, x - dx, y - dy)) nms.d[i] = v;
  }
  const pila = [];
  for (let i = 0; i < nms.d.length; i++) if (nms.d[i] >= alto) { fin.d[i] = 255; pila.push(i); }
  while (pila.length) {
    const i = pila.pop(), x = i % im.w, y = (i - x) / im.w;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= im.w || yy >= im.h) continue;
      const j = yy * im.w + xx;
      if (!fin.d[j] && nms.d[j] >= bajo) { fin.d[j] = 255; pila.push(j); }
    }
  }
  const debiles = nueva(im.w, im.h);
  for (let i = 0; i < nms.d.length; i++) debiles.d[i] = nms.d[i] >= alto ? 255 : nms.d[i] >= bajo ? 110 : 0;
  return { suave, mag, nms, debiles, fin, n: fin.d.reduce((s, v) => s + (v > 0), 0) };
}

export function iou(a, b) {
  const ix = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), iy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const inter = ix * iy, area = (c) => (c[2] - c[0]) * (c[3] - c[1]);
  return inter / (area(a) + area(b) - inter);
}

// ---------- 0. Píxeles y color ----------

registerTopic({
  id: 'vision',
  simTab: 'Píxeles y color',
  simTitle: 'Una imagen es una tabla de números',
  initSim(el, SIM) {
    const C = SIM.col();
    const im = escena(24, 24, 0);
    const S = { x: 7, y: 7, r: 200, g: 120, b: 40, numeros: true };
    const row = SIM.row(el);
    SIM.select(row, 'Ver', [['si', 'Con los números de cada píxel'], ['no', 'Solo la imagen']], (v) => { S.numeros = v === 'si'; cv.redraw(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.5, (ctx, w, h) => {
      const lado = Math.min(h - 10, w / 2 - 20), c = lado / im.w;
      pintarImagen(ctx, im, 0, 5, lado, lado);
      ctx.strokeStyle = C.c2; ctx.lineWidth = 2; ctx.strokeRect(S.x * c, 5 + S.y * c, c, c);
      // zoom de 5x5 alrededor del píxel elegido
      const z = Math.min(w - lado - 30, h - 10) / 5, x0 = lado + 24;
      ctx.font = `600 ${Math.max(10, Math.min(15, z / 3.2))}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const v = Math.round(px(im, S.x + i, S.y + j));
        ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x0 + (i + 2) * z, 5 + (j + 2) * z, z - 2, z - 2);
        if (S.numeros) { ctx.fillStyle = v > 128 ? '#111' : '#eee'; ctx.fillText(String(v), x0 + (i + 2.5) * z - 1, 5 + (j + 2.5) * z - 1); }
      }
      ctx.strokeStyle = C.c2; ctx.strokeRect(x0 + 2 * z, 5 + 2 * z, z - 2, z - 2);
    });
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Imagen de 24 por 24 píxeles y el detalle de los valores alrededor del píxel elegido');
    cv.cv.style.cursor = 'crosshair';
    const mover = (e) => {
      const [x, y] = cv.pos(e), lado = Math.min(cv.h - 10, cv.w / 2 - 20), c = lado / im.w;
      if (x < lado && y > 5 && y < 5 + lado) { S.x = clamp(Math.floor(x / c), 0, im.w - 1); S.y = clamp(Math.floor((y - 5) / c), 0, im.h - 1); pintar(); }
    };
    cv.cv.addEventListener('click', mover);
    cv.cv.addEventListener('pointermove', (e) => { if (e.buttons) mover(e); });
    SIM.note(el, 'Haz clic en la imagen: a la derecha ves los 25 números que rodean el píxel elegido. Para el ordenador la imagen es <b>solo eso</b>, una tabla de 24 × 24 = 576 números entre 0 (negro) y 255 (blanco). Una foto de móvil de 12 megapíxeles en color son 36 millones.');
    const caja = document.createElement('div');
    caja.className = 'ei-sim__dos';
    el.appendChild(caja);
    const izq = document.createElement('div'); izq.style.flex = '1 1 260px';
    const der = document.createElement('div'); der.style.flex = '1 1 220px';
    caja.append(izq, der);
    const rr = SIM.row(izq);
    for (const [k, n] of [['r', 'Rojo (R)'], ['g', 'Verde (G)'], ['b', 'Azul (B)']]) SIM.slider(rr, { label: n, min: 0, max: 255, value: S[k] }, (v) => { S[k] = v; pintar(); });
    const muestra = document.createElement('div');
    muestra.style.cssText = 'height:120px;border-radius:12px;border:1px solid var(--line);margin:12px 0';
    der.appendChild(muestra);
    const ro2 = SIM.readout(der);
    SIM.note(el, 'Un píxel en color son <b>tres números</b>: cuánto rojo, verde y azul tiene (RGB, mezcla aditiva de luz). El mismo color se puede describir en <b>HSV</b>: tono (H, en grados de la rueda de color), saturación (S) y brillo (V). HSV separa el «qué color» del «cuánta luz», y por eso es más cómodo para buscar, por ejemplo, todo lo que sea rojo. El gris no es la media: el ojo es más sensible al verde, así que pesa más.');
    function pintar() {
      ro.innerHTML = `<span>Píxel <b>(${S.x}, ${S.y})</b></span><span>Valor <b data-valor>${Math.round(px(im, S.x, S.y))}</b></span><span>Tamaño <b>${im.w} × ${im.h}</b></span>`;
      const [h, s, v] = rgbAHsv(S.r, S.g, S.b);
      const gris = 0.299 * S.r + 0.587 * S.g + 0.114 * S.b;
      muestra.style.background = `rgb(${S.r},${S.g},${S.b})`;
      const hex = '#' + [S.r, S.g, S.b].map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase();
      ro2.innerHTML = `<span>RGB <b>(${S.r}, ${S.g}, ${S.b})</b></span><span>Hex <b>${hex}</b></span><span>HSV <b data-hsv>(${h}°, ${s} %, ${v} %)</b></span><span>Gris <b data-gris>${fmt(gris, 1)}</b> <span style="display:inline-block;width:1.2em;height:1.2em;vertical-align:middle;border-radius:4px;background:rgb(${Math.round(gris)},${Math.round(gris)},${Math.round(gris)})"></span></span>`;
      cv.redraw();
    }
    pintar();
  },
});

addSims('vision', [
  // ---------- 1. Convolución con un filtro ----------
  {
    tab: 'Filtros',
    title: 'Convolución: deslizar un filtro de 3 × 3 por la imagen',
    init(el, SIM) {
      const C = SIM.col();
      const S = { k: 'sobelx', ruido: 0, x: 23, y: 15 };
      const row = SIM.row(el);
      const sel = SIM.select(row, 'Filtro', Object.entries(KERNELS).map(([k, v]) => [k, v.n]), (v) => { S.k = v; pintar(); });
      sel.value = S.k;
      SIM.slider(row, { label: 'Ruido en la imagen', min: 0, max: 60, step: 5, value: 0 }, (v) => { S.ruido = v; pintar(); });
      const ro = SIM.readout(el);
      let im, out;
      const cv = SIM.canvas(el, 0.5, (ctx, w, h) => {
        const lado = Math.min((w - 30) / 2, h - 26), c = lado / im.w;
        rotulo(ctx, C, 'Original (haz clic)', 0, 18);
        pintarImagen(ctx, im, 0, 22, lado, lado);
        const signo = ['sobelx', 'sobely', 'laplace'].includes(S.k);
        rotulo(ctx, C, signo ? 'Resultado (valor absoluto)' : 'Resultado', lado + 30, 18);
        pintarImagen(ctx, out, lado + 30, 22, lado, lado, signo ? 'abs' : 'gris');
        ctx.strokeStyle = C.c2; ctx.lineWidth = 2;
        ctx.strokeRect((S.x - 1) * c, 22 + (S.y - 1) * c, 3 * c, 3 * c);
        ctx.strokeRect(lado + 30 + S.x * c, 22 + S.y * c, c, c);
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'La imagen original y el resultado de aplicarle el filtro elegido');
      cv.cv.style.cursor = 'crosshair';
      cv.cv.addEventListener('click', (e) => {
        const [x, y] = cv.pos(e), lado = Math.min((cv.w - 30) / 2, cv.h - 26), c = lado / im.w;
        const xx = x > lado + 30 ? x - lado - 30 : x;
        S.x = clamp(Math.floor(xx / c), 1, im.w - 2); S.y = clamp(Math.floor((y - 22) / c), 1, im.h - 2); pintar();
      });
      const tw = document.createElement('div');
      tw.className = 'ei-sim__dos';
      el.appendChild(tw);
      SIM.note(el, 'Para cada píxel se coge su ventana de 3 × 3, se multiplica casilla a casilla por el filtro y se suma: ese es el valor del píxel en el resultado. Los filtros de <b>media</b> y <b>gaussiano</b> promedian (quitan ruido y emborronan); <b>Sobel</b> resta un lado menos el otro, así que da 0 en zonas planas y un valor grande donde hay un <b>borde</b>; <b>Laplace</b> responde a los cambios de la pendiente. Sube el ruido y mira cómo los filtros de bordes lo amplifican: por eso Canny suaviza antes. En una CNN los números del filtro no se eligen: se <b>aprenden</b>.');
      function pintar() {
        im = escena(48, 48, S.ruido);
        const k = KERNELS[S.k].k;
        out = filtrar(im, k);
        const ven = [], prod = [];
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = px(im, S.x + i, S.y + j); ven.push(v); prod.push(v * k[(j + 1) * 3 + i + 1]); }
        const res = out.d[S.y * im.w + S.x];
        const tabla = (t, vals, d) => `<div class="ei-np"><div class="ei-np__t">${t}</div><table><tbody>${[0, 1, 2].map((r) => `<tr>${[0, 1, 2].map((c) => `<td>${fmt(vals[r * 3 + c], d)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        const dk = k.some((v) => !Number.isInteger(v)) ? 3 : 0;
        tw.innerHTML = tabla('Ventana de la imagen', ven, 0) + '<div style="align-self:center;font-size:22px">×</div>' + tabla('Filtro', k, dk) + '<div style="align-self:center;font-size:22px">=</div>' + `<div class="ei-np"><div class="ei-np__t">Suma de los 9 productos</div><table><tbody><tr><td class="res" data-salida>${fmt(res, 1)}</td></tr></tbody></table></div>`;
        ro.innerHTML = `<span>Píxel <b>(${S.x}, ${S.y})</b></span><span>Resultado <b>${fmt(res, 1)}</b></span><span>Rango del resultado <b>${fmt(Math.min(...out.d), 0)} … ${fmt(Math.max(...out.d), 0)}</b></span>`;
        cv.redraw();
      }
      pintar();
    },
  },

  // ---------- 2. Histograma, ecualización y umbral ----------
  {
    tab: 'Histograma y umbral',
    title: 'Histograma, ecualización y umbral de Otsu',
    init(el, SIM) {
      const C = SIM.col();
      // imagen de poco contraste: valores entre ~80 y ~160
      const base = escena(64, 64, 6, 9);
      for (let i = 0; i < base.d.length; i++) base.d[i] = Math.round(80 + (base.d[i] / 255) * 80);
      const S = { modo: 'orig', umbral: 120 };
      const row = SIM.row(el);
      SIM.select(row, 'Imagen', [['orig', 'Original (poco contraste)'], ['ecu', 'Ecualizada']], (v) => { S.modo = v; pintar(); });
      const sl = SIM.slider(row, { label: 'Umbral', min: 0, max: 255, value: S.umbral }, (v) => { S.umbral = v; pintar(); });
      SIM.button(row, 'Umbral de Otsu', () => { S.umbral = otsu(hist(actual())); sl.set(S.umbral); pintar(); }, 'pri');
      const ro = SIM.readout(el);
      function hist(im) { const hh = new Array(256).fill(0); im.d.forEach((v) => { hh[clamp(Math.round(v), 0, 255)]++; }); return hh; }
      function ecualizar(im) {
        const hh = hist(im), cdf = []; let a = 0; hh.forEach((c) => { a += c; cdf.push(a); });
        const mn = cdf.find((c) => c > 0), n = im.d.length, o = nueva(im.w, im.h);
        for (let i = 0; i < n; i++) o.d[i] = Math.round(((cdf[Math.round(im.d[i])] - mn) / (n - mn)) * 255);
        return o;
      }
      const ecu = ecualizar(base);
      const actual = () => (S.modo === 'ecu' ? ecu : base);
      const cv = SIM.canvas(el, 0.45, (ctx, w, h) => {
        const im = actual(), lado = Math.min(h - 26, w * 0.24);
        rotulo(ctx, C, 'Imagen', 0, 18); pintarImagen(ctx, im, 0, 22, lado, lado);
        const bin = nueva(im.w, im.h); im.d.forEach((v, i) => { bin.d[i] = v > S.umbral ? 255 : 0; });
        rotulo(ctx, C, `Umbral ${S.umbral}`, lado + 16, 18); pintarImagen(ctx, bin, lado + 16, 22, lado, lado);
        const x0 = 2 * lado + 40, hw = w - x0 - 6, hh = hist(im), mx = Math.max(...hh);
        rotulo(ctx, C, 'Histograma: cuántos píxeles hay de cada valor', x0, 18);
        const y1 = h - 20;
        ctx.fillStyle = C.c1;
        hh.forEach((c, v) => { const bh = (c / mx) * (y1 - 30); ctx.fillRect(x0 + (v / 256) * hw, y1 - bh, Math.max(1, hw / 256), bh); });
        ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0 + hw, y1); ctx.stroke();
        ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'top';
        for (const v of [0, 128, 255]) { ctx.textAlign = v ? (v === 255 ? 'right' : 'center') : 'left'; ctx.fillText(String(v), x0 + (v / 255) * hw, y1 + 4); }
        ctx.strokeStyle = C.bad; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + (S.umbral / 255) * hw, 26); ctx.lineTo(x0 + (S.umbral / 255) * hw, y1); ctx.stroke();
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'La imagen, su versión binarizada con el umbral y su histograma');
      SIM.note(el, 'El <b>histograma</b> cuenta cuántos píxeles hay de cada valor. Esta imagen solo usa valores entre 80 y 160: tiene poco contraste. <b>Ecualizar</b> reparte los valores para que el histograma ocupe todo el rango y quede lo más plano posible. La <b>umbralización</b> pone en blanco lo que pasa del umbral y en negro lo demás. El método de <b>Otsu</b> prueba todos los umbrales y se queda con el que mejor separa los dos grupos (el que maximiza la varianza entre ellos). Funciona bien cuando el histograma tiene dos montañas.');
      function pintar() {
        const im = actual(), arriba = im.d.reduce((s, v) => s + (v > S.umbral), 0);
        const vals = Array.from(im.d);
        ro.innerHTML = `<span>Rango <b>${Math.min(...vals)} … ${Math.max(...vals)}</b></span><span>Umbral <b data-umbral>${S.umbral}</b></span><span>Otsu sugiere <b data-otsu>${otsu(hist(im))}</b></span><span>Píxeles blancos <b data-blancos>${fmt((100 * arriba) / vals.length, 1)} %</b></span>`;
        cv.redraw();
      }
      pintar();
    },
  },

  // ---------- 3. Canny paso a paso ----------
  {
    tab: 'Canny',
    title: 'El detector de bordes de Canny, paso a paso',
    init(el, SIM) {
      const C = SIM.col();
      const S = { paso: 4, ruido: 20, bajo: 40, alto: 100 };
      const row = SIM.row(el);
      const sp = SIM.select(row, 'Paso', [['1', '1. Suavizado gaussiano'], ['2', '2. Gradiente (Sobel)'], ['3', '3. Supresión de no máximos'], ['35', '4a. Doble umbral (fuertes y débiles)'], ['4', '4b. Histéresis: resultado']], (v) => { S.paso = +v; pintar(); });
      sp.value = '4';
      SIM.slider(row, { label: 'Ruido', min: 0, max: 60, step: 5, value: S.ruido }, (v) => { S.ruido = v; pintar(); });
      const row2 = SIM.row(el);
      const sb = SIM.slider(row2, { label: 'Umbral bajo', min: 0, max: 300, step: 5, value: S.bajo }, (v) => { S.bajo = Math.min(v, S.alto); sb.set(S.bajo); pintar(); });
      const sa = SIM.slider(row2, { label: 'Umbral alto', min: 0, max: 400, step: 5, value: S.alto }, (v) => { S.alto = Math.max(v, S.bajo); sa.set(S.alto); pintar(); });
      const ro = SIM.readout(el);
      let im, r;
      const cv = SIM.canvas(el, 0.5, (ctx, w, h) => {
        const lado = Math.min((w - 30) / 2, h - 26);
        rotulo(ctx, C, 'Original', 0, 18); pintarImagen(ctx, im, 0, 22, lado, lado);
        const [t, img, modo] = { 1: ['Suavizada', r.suave, 'gris'], 2: ['Magnitud del gradiente', r.mag, 'auto'], 3: ['Solo los máximos locales', r.nms, 'auto'], 35: ['Fuertes (blanco) y débiles (gris)', r.debiles, 'gris'], 4: ['Bordes finales', r.fin, 'gris'] }[S.paso];
        rotulo(ctx, C, t, lado + 30, 18); pintarImagen(ctx, img, lado + 30, 22, lado, lado, modo);
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'La imagen original y el paso elegido del algoritmo de Canny');
      SIM.note(el, '<b>1.</b> Se suaviza con un filtro gaussiano para que el ruido no cree bordes falsos. <b>2.</b> Se calcula el gradiente con Sobel: dónde cambia la intensidad y en qué dirección. <b>3.</b> Los bordes salen gruesos; se deja solo el píxel que es máximo en la dirección del gradiente, y el borde queda de un píxel de ancho. <b>4.</b> Lo que pasa del umbral alto es borde seguro; lo que queda entre los dos umbrales solo se acepta si está <b>conectado</b> a un borde seguro (histéresis). Así se conservan los bordes largos sin aceptar el ruido suelto.');
      function pintar() {
        im = escena(64, 64, S.ruido, 5);
        r = canny(im, S.bajo, S.alto);
        ro.innerHTML = `<span>Píxeles de borde <b data-bordes>${r.n}</b> de ${im.w * im.h}</span><span>Umbrales <b>${S.bajo} / ${S.alto}</b></span>`;
        cv.redraw();
      }
      pintar();
    },
  },

  // ---------- 4. Tamaño de salida de una convolución ----------
  {
    tab: 'Padding y stride',
    title: 'Cómo cambia el tamaño: filtro, padding y stride',
    init(el, SIM) {
      const C = SIM.col();
      const S = { n: 7, k: 3, p: 0, s: 1, pos: 0 };
      const row = SIM.row(el);
      const tam = () => Math.floor((S.n - S.k + 2 * S.p) / S.s) + 1;
      SIM.slider(row, { label: 'Tamaño de la entrada (N)', min: 4, max: 9, value: S.n }, (v) => { S.n = v; S.pos = 0; pintar(); });
      SIM.slider(row, { label: 'Tamaño del filtro (K)', min: 1, max: 5, step: 2, value: S.k }, (v) => { S.k = v; S.pos = 0; pintar(); });
      SIM.slider(row, { label: 'Padding (P)', min: 0, max: 2, value: S.p }, (v) => { S.p = v; S.pos = 0; pintar(); });
      SIM.slider(row, { label: 'Stride (S)', min: 1, max: 3, value: S.s }, (v) => { S.s = v; S.pos = 0; pintar(); });
      const row2 = SIM.row(el);
      SIM.button(row2, 'Siguiente posición', () => { const m = tam(); S.pos = (S.pos + 1) % Math.max(1, m * m); pintar(); }, 'pri');
      SIM.button(row2, 'Volver al principio', () => { S.pos = 0; pintar(); });
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.48, (ctx, w, h) => {
        const tot = S.n + 2 * S.p, m = tam();
        const c = Math.min((w - 60) / (tot + Math.max(m, 1)), (h - 30) / tot);
        const oy = 24, ox2 = tot * c + 50;
        rotulo(ctx, C, 'Entrada (gris: padding)', 0, 18);
        rotulo(ctx, C, 'Salida', ox2, 18);
        const fi = Math.floor(S.pos / Math.max(m, 1)), co = S.pos % Math.max(m, 1);
        for (let y = 0; y < tot; y++) for (let x = 0; x < tot; x++) {
          const pad = x < S.p || y < S.p || x >= S.p + S.n || y >= S.p + S.n;
          ctx.fillStyle = pad ? C.mist : C.bg; ctx.fillRect(x * c + 1, oy + y * c + 1, c - 2, c - 2);
          ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(x * c + 1, oy + y * c + 1, c - 2, c - 2);
          if (pad) { ctx.fillStyle = C.muted; ctx.font = `${Math.max(9, c / 3)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('0', x * c + c / 2, oy + y * c + c / 2); }
        }
        if (m > 0) {
          ctx.fillStyle = C.c1; ctx.globalAlpha = 0.35;
          ctx.fillRect(co * S.s * c, oy + fi * S.s * c, S.k * c, S.k * c); ctx.globalAlpha = 1;
          ctx.strokeStyle = C.c1; ctx.lineWidth = 3; ctx.strokeRect(co * S.s * c, oy + fi * S.s * c, S.k * c, S.k * c);
          for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
            const hecho = y * m + x <= S.pos;
            ctx.fillStyle = y === fi && x === co ? C.c1 : hecho ? C.mist : C.bg;
            ctx.fillRect(ox2 + x * c + 1, oy + y * c + 1, c - 2, c - 2);
            ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(ox2 + x * c + 1, oy + y * c + 1, c - 2, c - 2);
          }
        }
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Rejilla de entrada con el filtro en su posición actual y rejilla de salida');
      SIM.note(el, 'El filtro (azul) se coloca en cada posición posible y produce <b>un</b> número de la salida. Sin padding, el filtro no cabe centrado en los bordes y la salida encoge: con K = 3 se pierde un píxel por cada lado. El <b>padding</b> añade un marco de ceros para que no encoja (con K = 3, P = 1 conserva el tamaño). El <b>stride</b> es cuántas casillas salta el filtro: con S = 2 la salida es la mitad. Si la división no es exacta, la última columna que no cabe se descarta.');
      function pintar() {
        const m = tam();
        ro.innerHTML = `<span>Salida = ⌊(N − K + 2P) / S⌋ + 1 = ⌊(${S.n} − ${S.k} + ${2 * S.p}) / ${S.s}⌋ + 1 = <b data-tam>${m}</b></span><span>Salida <b>${m} × ${m}</b></span><span>Posición <b>${Math.min(S.pos + 1, m * m)} de ${m * m}</b></span>`;
        cv.redraw();
      }
      pintar();
    },
  },

  // ---------- 5. Mapas de características ----------
  {
    tab: 'Capa convolucional',
    title: 'Dibuja un número: convolución, ReLU y max pooling',
    init(el, SIM) {
      const C = SIM.col();
      const N = 20;
      const FILTROS = [
        ['Horizontal', [-1, -1, -1, 2, 2, 2, -1, -1, -1]],
        ['Vertical', [-1, 2, -1, -1, 2, -1, -1, 2, -1]],
        ['Diagonal ↘', [2, -1, -1, -1, 2, -1, -1, -1, 2]],
        ['Diagonal ↙', [-1, -1, 2, -1, 2, -1, 2, -1, -1]],
      ];
      const EJ = {
        siete: (x, y) => (y >= 3 && y <= 5 && x >= 4 && x <= 15) || (Math.abs(x - (15 - (y - 5) * 0.55)) < 1.6 && y > 5 && y < 17),
        cero: (x, y) => { const d = ((x - 9.5) / 5.5) ** 2 + ((y - 9.5) / 7.5) ** 2; return d < 1.15 && d > 0.55; },
        uno: (x, y) => (Math.abs(x - 10) < 1.5 && y > 2 && y < 17) || (y > 15 && y < 18 && x > 6 && x < 14),
      };
      const im = nueva(N, N);
      const cargar = (f) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) im.d[y * N + x] = f(x, y) ? 1 : 0; };
      cargar(EJ.siete);
      const row = SIM.row(el);
      SIM.button(row, 'Borrar', () => { im.d.fill(0); pintar(); });
      for (const [k, n] of [['siete', 'Un 7'], ['cero', 'Un 0'], ['uno', 'Un 1']]) SIM.button(row, n, () => { cargar(EJ[k]); pintar(); });
      const ro = SIM.readout(el);
      let mapas = [];
      const geo = (w) => { const lado = Math.min(w * 0.3, 260); const mw = (w - lado - 30) / 4 - 10; return { lado, mw }; };
      const cv = SIM.canvas(el, 0.55, (ctx, w, h) => {
        const { lado, mw } = geo(w);
        rotulo(ctx, C, `Entrada ${N}×${N} (dibuja)`, 0, 18);
        pintarImagen(ctx, im, 0, 22, lado, lado);
        ctx.strokeStyle = C.line; ctx.strokeRect(0, 22, lado, lado);
        const x0 = lado + 30, m = Math.min(mw, (h - 70) / 2);
        mapas.forEach(([n, mapa, pool], k) => {
          const x = x0 + k * (mw + 10);
          rotulo(ctx, C, n, x, 18);
          pintarImagen(ctx, mapa, x, 22, m, m, 'auto');
          rotulo(ctx, C, 'tras pooling', x, 22 + m + 22);
          pintarImagen(ctx, pool, x, 22 + m + 26, m, m, 'auto');
        });
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Zona de dibujo y los mapas de características de cuatro filtros, antes y después del max pooling');
      cv.cv.style.cursor = 'crosshair';
      const dibujar = (e) => {
        const [x, y] = cv.pos(e), { lado } = geo(cv.w), c = lado / N;
        const i = Math.floor(x / c), j = Math.floor((y - 22) / c);
        if (i < 0 || j < 0 || i >= N || j >= N) return;
        for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (i + di < N && j + dj < N) im.d[(j + dj) * N + i + di] = e.shiftKey ? 0 : 1;
        pintar();
      };
      cv.cv.addEventListener('pointerdown', (e) => { cv.cv.setPointerCapture(e.pointerId); dibujar(e); });
      cv.cv.addEventListener('pointermove', (e) => { if (e.buttons) dibujar(e); });
      SIM.note(el, 'Dibuja arrastrando en la zona de la izquierda (con Mayús pulsada, borras). Cada uno de los cuatro filtros busca un <b>trazo</b>: horizontal, vertical o diagonal. Su <b>mapa de características</b> brilla donde lo encuentra (tras ReLU, que deja a 0 los valores negativos). El <b>max pooling</b> 2 × 2 se queda con el máximo de cada bloque: la mitad de alto y de ancho, y casi igual aunque muevas el dibujo un píxel. Un 7 enciende el filtro horizontal en su trazo de arriba; un 1, el vertical. En los trazos gruesos varios filtros responden a la vez, porque cada uno detecta también los bordes del trazo. La siguiente capa combinaría estos mapas para detectar formas más grandes.');
      function conv(k) {
        const o = nueva(N - 2, N - 2);
        for (let y = 0; y < N - 2; y++) for (let x = 0; x < N - 2; x++) {
          let s = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) s += k[j * 3 + i] * im.d[(y + j) * N + x + i];
          o.d[y * (N - 2) + x] = Math.max(0, s);
        }
        return o;
      }
      function pool(m) {
        const n = Math.floor(m.w / 2), o = nueva(n, n);
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o.d[y * n + x] = Math.max(m.d[2 * y * m.w + 2 * x], m.d[2 * y * m.w + 2 * x + 1], m.d[(2 * y + 1) * m.w + 2 * x], m.d[(2 * y + 1) * m.w + 2 * x + 1]);
        return o;
      }
      function pintar() {
        mapas = FILTROS.map(([n, k]) => { const m = conv(k); return [n, m, pool(m)]; });
        const fuerza = mapas.map(([n, m]) => [n, m.d.reduce((a, b) => a + b, 0)]);
        const top = fuerza.reduce((a, b) => (b[1] > a[1] ? b : a));
        ro.innerHTML = `<span>Formas <b data-forma>${N}×${N} → ${N - 2}×${N - 2} → ${Math.floor((N - 2) / 2)}×${Math.floor((N - 2) / 2)}</b></span><span>Filtro que más se activa <b data-top>${top[1] > 0 ? top[0] : '—'}</b></span>`;
        cv.redraw();
      }
      pintar();
    },
  },

  // ---------- 6. IoU y NMS ----------
  {
    tab: 'IoU y NMS',
    title: 'Supresión de no máximos: una caja por objeto',
    init(el, SIM) {
      const C = SIM.col();
      const CAJAS = [
        [[10, 12, 46, 52], 0.93], [[13, 9, 49, 50], 0.86], [[7, 15, 44, 56], 0.71], [[16, 18, 42, 46], 0.55],
        [[58, 22, 90, 60], 0.89], [[61, 26, 93, 63], 0.64], [[55, 18, 86, 55], 0.5],
        [[30, 30, 66, 58], 0.38], [[70, 5, 82, 15], 0.22],
      ];
      const S = { umbral: 0.5, conf: 0.3, paso: 0, plan: [] };
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Umbral de IoU para descartar', min: 0.1, max: 0.9, step: 0.05, value: S.umbral, fmt: (v) => fmt(v) }, (v) => { S.umbral = v; reiniciar(); });
      SIM.slider(row, { label: 'Confianza mínima', min: 0, max: 0.9, step: 0.05, value: S.conf, fmt: (v) => fmt(v) }, (v) => { S.conf = v; reiniciar(); });
      const row2 = SIM.row(el);
      const bPaso = SIM.button(row2, 'Un paso', () => { S.paso = Math.min(S.paso + 1, S.plan.length); pintar(); }, 'pri');
      SIM.button(row2, 'Hasta el final', () => { S.paso = S.plan.length; pintar(); });
      SIM.button(row2, 'Reiniciar', () => reiniciar());
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.6, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Cajas candidatas de un detector sobre dos objetos; las elegidas en verde y las descartadas tachadas');
      SIM.note(el, 'Un detector suele proponer <b>varias cajas</b> para el mismo objeto. La <b>IoU</b> (<i>intersection over union</i>) mide cuánto se solapan dos cajas: el área común dividida entre el área total que ocupan, de 0 (no se tocan) a 1 (son iguales). La <b>NMS</b> ordena las cajas por confianza, se queda con la mejor y descarta las que se solapan con ella más que el umbral; luego repite con las que quedan. Con un umbral muy bajo puede borrar un objeto que está pegado a otro; con uno muy alto deja duplicados.');
      function reiniciar() {
        const orden = CAJAS.map((c, i) => i).filter((i) => CAJAS[i][1] >= S.conf).sort((a, b) => CAJAS[b][1] - CAJAS[a][1]);
        const plan = [], vivas = [...orden];
        while (vivas.length) {
          const m = vivas.shift(), quita = [];
          for (const i of [...vivas]) { const u = iou(CAJAS[m][0], CAJAS[i][0]); if (u >= S.umbral) { quita.push([i, u]); vivas.splice(vivas.indexOf(i), 1); } }
          plan.push({ m, quita });
        }
        S.plan = plan; S.paso = 0; pintar();
      }
      function estado() {
        const quedan = new Set(), fuera = new Map();
        S.plan.slice(0, S.paso).forEach(({ m, quita }) => { quedan.add(m); quita.forEach(([i, u]) => fuera.set(i, [m, u])); });
        return { quedan, fuera };
      }
      function pintar() {
        const { quedan, fuera } = estado();
        const fin = S.paso >= S.plan.length;
        const act = S.plan[S.paso - 1];
        ro.innerHTML = `<span>Paso <b>${S.paso} de ${S.plan.length}</b></span><span>Cajas elegidas <b data-quedan>${quedan.size}</b></span><span>Descartadas <b>${fuera.size + CAJAS.filter((c) => c[1] < S.conf).length}</b></span>${act ? `<span>Último paso: se elige la de ${fmt(CAJAS[act.m][1])}${act.quita.length ? ` y se descartan ${act.quita.map(([i, u]) => `${fmt(CAJAS[i][1])} (IoU ${fmt(u)})`).join(', ')}` : ''}</span>` : ''}${fin ? '<span><b>Terminado</b></span>' : ''}`;
        bPaso.disabled = fin;
        cv.redraw();
      }
      function dibujar(ctx, w, h) {
        const sx = w / 100, sy = h / 70;
        ctx.fillStyle = C.mist; ctx.globalAlpha = 0.7;
        ctx.beginPath(); ctx.ellipse(28 * sx, 33 * sy, 15 * sx, 17 * sy, 0, 0, 2 * Math.PI); ctx.fill();
        ctx.beginPath(); ctx.ellipse(74 * sx, 42 * sy, 14 * sx, 17 * sy, 0, 0, 2 * Math.PI); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = C.muted; ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('perro', 28 * sx, 33 * sy); ctx.fillText('gato', 74 * sx, 42 * sy);
        const { quedan, fuera } = estado();
        CAJAS.forEach(([b, p], i) => {
          const baja = p < S.conf;
          const col = quedan.has(i) ? C.good : fuera.has(i) || baja ? C.bad : C.c1;
          ctx.strokeStyle = col; ctx.lineWidth = quedan.has(i) ? 3.5 : 1.8;
          ctx.setLineDash(fuera.has(i) || baja ? [5, 5] : []);
          ctx.globalAlpha = fuera.has(i) || baja ? 0.55 : 1;
          ctx.strokeRect(b[0] * sx, b[1] * sy, (b[2] - b[0]) * sx, (b[3] - b[1]) * sy);
          ctx.setLineDash([]);
          ctx.fillStyle = col; ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          ctx.fillText(fmt(p), b[0] * sx + 3, b[1] * sy - 2);
          ctx.globalAlpha = 1;
        });
      }
      reiniciar();
    },
  },

  // ---------- 7. Segmentación con k-means ----------
  {
    tab: 'Segmentar con k-means',
    title: 'Segmentación por color con k-means',
    init(el, SIM) {
      const C = SIM.col();
      const W = 64, H = 44;
      const rgb = new Uint8ClampedArray(W * H * 3);
      const rnd = SIM.rng(11);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let c = [110 + y * 2, 170 + y, 235];                                       // cielo
        if ((x - 50) ** 2 + (y - 9) ** 2 < 34) c = [250, 215, 60];                   // sol
        if (y > 27 + Math.sin(x / 7) * 2) c = [70 + (x % 7), 150, 60];              // hierba
        if (x > 12 && x < 30 && y > 18 && y < 35) c = [190, 60, 50];                // casa
        if (x > 18 && x < 23 && y > 25 && y < 35) c = [90, 55, 35];                 // puerta
        if (y < 19 && y > 9 && Math.abs(x - 21) < (y - 9) * 1.1) c = [120, 40, 40]; // tejado
        const i = (y * W + x) * 3;
        for (let k = 0; k < 3; k++) rgb[i + k] = c[k] + (rnd() - 0.5) * 30;
      }
      const S = { k: 4, cent: [], lab: new Int32Array(W * H), it: 0, fin: false };
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Número de grupos (k)', min: 2, max: 8, value: S.k }, (v) => { S.k = v; reiniciar(); });
      const row2 = SIM.row(el);
      const bPaso = SIM.button(row2, 'Un paso de k-means', () => { paso(); pintar(); }, 'pri');
      SIM.button(row2, 'Hasta converger', () => { for (let i = 0; i < 50 && !S.fin; i++) paso(); pintar(); });
      SIM.button(row2, 'Reiniciar', () => reiniciar());
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.36, (ctx, w, h) => {
        const ww = Math.min((w - 20) / 2, ((h - 26) * W) / H), hh = (ww * H) / W;
        rotulo(ctx, C, 'Original', 0, 18);
        pintarRGB(ctx, W, H, rgb, 0, 22, ww, hh);
        const seg = new Uint8ClampedArray(W * H * 3);
        for (let i = 0; i < W * H; i++) for (let k = 0; k < 3; k++) seg[i * 3 + k] = S.cent[S.lab[i]][k];
        rotulo(ctx, C, `Cada píxel pintado con el color de su grupo (k = ${S.k})`, ww + 20, 18);
        pintarRGB(ctx, W, H, seg, ww + 20, 22, ww, hh);
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Imagen original y su segmentación en k colores');
      const sw = document.createElement('div');
      sw.className = 'ei-hechos';
      el.appendChild(sw);
      SIM.note(el, 'Cada píxel es un punto en el espacio (R, G, B). K-means (el del clustering de SAA) agrupa esos puntos en <b>k colores</b>: en cada paso asigna cada píxel al centro más cercano y mueve cada centro a la media de sus píxeles. El resultado es una <b>segmentación basada en regiones</b>: zonas de color parecido. Fíjate en sus límites: no sabe qué es una casa, solo de qué color es; con k = 2 junta el tejado y la puerta con la hierba o el cielo, y no separa dos objetos del mismo color.');
      function asignar() {
        let cambio = false;
        for (let i = 0; i < W * H; i++) {
          let b = 0, d = Infinity;
          S.cent.forEach((c, j) => { const dd = (rgb[i * 3] - c[0]) ** 2 + (rgb[i * 3 + 1] - c[1]) ** 2 + (rgb[i * 3 + 2] - c[2]) ** 2; if (dd < d) { d = dd; b = j; } });
          if (S.lab[i] !== b) { cambio = true; S.lab[i] = b; }
        }
        return cambio;
      }
      function paso() {
        if (S.fin) return;
        const suma = S.cent.map(() => [0, 0, 0, 0]);
        for (let i = 0; i < W * H; i++) { const s = suma[S.lab[i]]; s[0] += rgb[i * 3]; s[1] += rgb[i * 3 + 1]; s[2] += rgb[i * 3 + 2]; s[3]++; }
        S.cent = S.cent.map((c, j) => (suma[j][3] ? [suma[j][0] / suma[j][3], suma[j][1] / suma[j][3], suma[j][2] / suma[j][3]] : c));
        S.it++;
        S.fin = !asignar();
      }
      function reiniciar() {
        const r = SIM.rng(5);
        S.cent = Array.from({ length: S.k }, () => { const i = Math.floor(r() * W * H); return [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]]; });
        S.it = 0; S.fin = false; S.lab.fill(-1); asignar(); pintar();
      }
      function pintar() {
        ro.innerHTML = `<span>Iteraciones <b data-iter>${S.it}</b></span><span>Grupos <b data-k>${S.k}</b></span><span>${S.fin ? '<b>Ha convergido</b>: ningún píxel cambia de grupo' : 'Aún cambian píxeles'}</span>`;
        const cuenta = S.cent.map((_, j) => S.lab.reduce((s, l) => s + (l === j), 0));
        sw.innerHTML = S.cent.map((c, j) => `<span style="background:rgb(${c.map(Math.round).join(',')});color:${c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114 > 140 ? '#111' : '#fff'}">${fmt((100 * cuenta[j]) / (W * H), 0)} %</span>`).join('');
        bPaso.disabled = S.fin;
        cv.redraw();
      }
      reiniciar();
    },
  },

  // ---------- 8. Seguimiento de objetos ----------
  {
    tab: 'Seguimiento',
    title: 'Seguimiento por detección: dar a cada objeto su número',
    init(el, SIM) {
      const C = SIM.col();
      const S = { fallo: 0.1, ruido: 1.5, puerta: 8, t: 0, play: false };
      let mundo;
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Detecciones perdidas', min: 0, max: 0.5, step: 0.05, value: S.fallo, fmt: (v) => `${Math.round(v * 100)} %` }, (v) => { S.fallo = v; reiniciar(); });
      SIM.slider(row, { label: 'Ruido de las detecciones', min: 0, max: 5, step: 0.5, value: S.ruido, fmt: (v) => fmt(v, 1) }, (v) => { S.ruido = v; reiniciar(); });
      SIM.slider(row, { label: 'Distancia máxima para asociar', min: 2, max: 30, value: S.puerta }, (v) => { S.puerta = v; reiniciar(); });
      const row2 = SIM.row(el);
      const bPlay = SIM.button(row2, 'Reproducir', () => { S.play = !S.play; bPlay.textContent = S.play ? 'Pausa' : 'Reproducir'; if (S.play) bucle(); }, 'pri');
      SIM.button(row2, 'Un fotograma', () => { avanzar(); pintar(); });
      SIM.button(row2, 'Hasta el final', () => { while (S.t < 120) avanzar(); pintar(); });
      SIM.button(row2, 'Reiniciar', () => reiniciar());
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.55, (ctx, w, h) => dibujar(ctx, w, h));
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'Objetos moviéndose con sus trayectorias de colores según el identificador asignado');
      SIM.note(el, 'Cada fotograma, un detector da posiciones <b>sin nombre</b> (puntos). El seguidor las <b>asocia</b> con las pistas que ya tenía: las empareja de forma voraz, empezando por la pareja pista-detección más cercana (si está a menos de la distancia máxima). Es más simple que el algoritmo húngaro de la página, que busca el mejor emparejamiento global. Lo que no encaja con ninguna pista abre una pista nueva, con un número nuevo; una pista que lleva 5 fotogramas sin detección se cierra. Sube las detecciones perdidas o baja la distancia máxima: los objetos <b>cambian de número</b> (ID switch), que es el error típico del seguimiento. Si la subes demasiado, cuando dos objetos se cruzan se intercambian los números.');
      function reiniciar() {
        const r = SIM.rng(21), g = () => SIM.gauss(r);
        const objs = Array.from({ length: 5 }, (_, k) => ({ x: 10 + r() * 80, y: 10 + r() * 50, vx: (r() - 0.5) * 2.4, vy: (r() - 0.5) * 2.4, k }));
        mundo = { r, g, objs, pistas: [], sig: 1, rastro: [], dets: [], cambios: 0, ultimo: new Map() };
        S.t = 0; avanzar(); pintar();
      }
      function avanzar() {
        if (S.t >= 120) { S.play = false; bPlay.textContent = 'Reproducir'; return; }
        const M = mundo;
        M.objs.forEach((o) => { o.x += o.vx; o.y += o.vy; if (o.x < 4 || o.x > 96) o.vx *= -1; if (o.y < 4 || o.y > 66) o.vy *= -1; });
        M.dets = M.objs.filter(() => M.r() >= S.fallo).map((o) => ({ x: o.x + S.ruido * M.g(), y: o.y + S.ruido * M.g(), k: o.k }));
        // asociación voraz por distancia, de la pareja más cercana a la más lejana
        const pares = [];
        M.pistas.forEach((p, i) => M.dets.forEach((d, j) => { const dd = Math.hypot(p.x - d.x, p.y - d.y); if (dd < S.puerta) pares.push([dd, i, j]); }));
        pares.sort((a, b) => a[0] - b[0]);
        const usP = new Set(), usD = new Set();
        for (const [, i, j] of pares) if (!usP.has(i) && !usD.has(j)) { usP.add(i); usD.add(j); const p = M.pistas[i], d = M.dets[j]; p.x = d.x; p.y = d.y; p.perdido = 0; d.id = p.id; }
        M.pistas.forEach((p, i) => { if (!usP.has(i)) p.perdido++; });
        M.dets.forEach((d, j) => { if (!usD.has(j)) { d.id = M.sig++; M.pistas.push({ id: d.id, x: d.x, y: d.y, perdido: 0 }); } });
        M.pistas = M.pistas.filter((p) => p.perdido < 5);
        M.dets.forEach((d) => { const ant = M.ultimo.get(d.k); if (ant !== undefined && ant !== d.id) M.cambios++; M.ultimo.set(d.k, d.id); M.rastro.push([S.t, d.x, d.y, d.id]); });
        S.t++;
      }
      function bucle() { if (!S.play) return; avanzar(); pintar(); if (S.play) setTimeout(() => requestAnimationFrame(bucle), 60); }
      function pintar() {
        ro.innerHTML = `<span>Fotograma <b>${S.t} de 120</b></span><span>Objetos reales <b>5</b></span><span>Números asignados <b data-ids>${mundo.sig - 1}</b></span><span>Cambios de número <b data-cambios>${mundo.cambios}</b></span>`;
        cv.redraw();
      }
      function dibujar(ctx, w, h) {
        const sx = w / 100, sy = h / 70;
        const color = (id) => [C.c1, C.c2, C.c3, C.c4, C.c5, C.acc, C.bad, C.good][(id - 1) % 8];
        mundo.rastro.filter((r) => r[0] > S.t - 40).forEach(([t, x, y, id]) => { ctx.fillStyle = color(id); ctx.globalAlpha = 0.15 + (0.6 * (t - S.t + 40)) / 40; ctx.beginPath(); ctx.arc(x * sx, y * sy, 2.5, 0, 2 * Math.PI); ctx.fill(); });
        ctx.globalAlpha = 1;
        mundo.objs.forEach((o) => { ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(o.x * sx, o.y * sy, 11, 0, 2 * Math.PI); ctx.stroke(); });
        ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        mundo.dets.forEach((d) => { ctx.fillStyle = color(d.id); ctx.beginPath(); ctx.arc(d.x * sx, d.y * sy, 9, 0, 2 * Math.PI); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(String(d.id), d.x * sx, d.y * sy + 0.5); });
      }
      reiniciar();
    },
  },

  // ---------- 9. ViT: parches ----------
  {
    tab: 'ViT: parches',
    title: 'Vision Transformer: la imagen como una secuencia de parches',
    init(el, SIM) {
      const C = SIM.col();
      const im = escena(96, 96, 0, 2);
      const S = { p: 16 };
      const row = SIM.row(el);
      SIM.select(row, 'Tamaño del parche', [['8', '8 × 8 píxeles'], ['16', '16 × 16 píxeles (ViT-B/16)'], ['32', '32 × 32 píxeles'], ['48', '48 × 48 píxeles']], (v) => { S.p = +v; pintar(); }).value = '16';
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.55, (ctx, w, h) => {
        const lado = Math.min(h - 30, w * 0.38), n = 96 / S.p, c = lado / n;
        rotulo(ctx, C, 'Imagen cortada en parches', 0, 18);
        pintarImagen(ctx, im, 0, 22, lado, lado);
        ctx.strokeStyle = C.c2; ctx.lineWidth = 1.5;
        for (let i = 0; i <= n; i++) { ctx.beginPath(); ctx.moveTo(i * c, 22); ctx.lineTo(i * c, 22 + lado); ctx.moveTo(0, 22 + i * c); ctx.lineTo(lado, 22 + i * c); ctx.stroke(); }
        ctx.fillStyle = C.c2; ctx.font = `600 ${Math.max(9, Math.min(13, c / 3))}px system-ui`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        if (c > 18) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) ctx.fillText(String(j * n + i + 1), i * c + 3, 22 + j * c + 2);
        const x0 = lado + 30, tw = w - x0, tot = n * n;
        rotulo(ctx, C, `Secuencia para el Transformer: ${tot} tokens (+ el token [CLS])`, x0, 18);
        const t = Math.max(8, Math.min(46, Math.sqrt((tw * (h - 40)) / (tot + 1)) - 4));
        const porFila = Math.max(1, Math.floor(tw / (t + 4)));
        const sub = (k) => { const o = nueva(S.p, S.p), fx = (k % n) * S.p, fy = Math.floor(k / n) * S.p; for (let y = 0; y < S.p; y++) for (let x = 0; x < S.p; x++) o.d[y * S.p + x] = im.d[(fy + y) * 96 + fx + x]; return o; };
        ctx.fillStyle = C.acc; ctx.fillRect(x0, 26, t, t);
        ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.max(8, t / 3.5)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('CLS', x0 + t / 2, 26 + t / 2);
        for (let k = 0; k < tot; k++) {
          const q = k + 1, x = x0 + (q % porFila) * (t + 4), y = 26 + Math.floor(q / porFila) * (t + 4);
          if (y + t > h) break;
          pintarImagen(ctx, sub(k), x, y, t, t);
        }
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'La imagen dividida en una rejilla de parches y la secuencia de parches que recibe el Transformer');
      SIM.note(el, 'Un <b>ViT</b> trata la imagen como un texto: cada parche es una «palabra». Cada parche se aplana (16 × 16 × 3 = 768 números en color) y una capa lineal lo convierte en un embedding; se le suma un <b>embedding de posición</b> para que el modelo sepa de dónde venía, y se añade un token especial <b>[CLS]</b> cuya salida se usa para clasificar. Parches más pequeños dan más detalle pero muchos más tokens, y la atención compara <b>todos con todos</b>: el coste crece con el cuadrado.');
      function pintar() {
        const n = (224 / S.p) ** 2;
        ro.innerHTML = `<span>En una imagen de 224 × 224: <b data-tokens>${Number.isInteger(n) ? n : '—'}</b> parches</span><span>Valores por parche (RGB) <b>${S.p * S.p * 3}</b></span><span>Pares que compara la atención <b>${Number.isInteger(n) ? (n * n).toLocaleString('es-ES') : '—'}</b></span>`;
        cv.redraw();
      }
      pintar();
    },
  },

  // ---------- 10. Difusión ----------
  {
    tab: 'Difusión',
    title: 'Modelos de difusión: el proceso de añadir ruido',
    init(el, SIM) {
      const C = SIM.col();
      const T = 1000, betas = Array.from({ length: T }, (_, i) => 1e-4 + ((0.02 - 1e-4) * i) / (T - 1));
      const ab = []; betas.reduce((a, b, i) => { ab[i] = a * (1 - b); return ab[i]; }, 1);
      const x0 = escena(64, 64, 0, 4);
      const r = SIM.rng(3), eps = Float32Array.from({ length: 64 * 64 }, () => SIM.gauss(r));
      const S = { t: 200 };
      const row = SIM.row(el);
      const sl = SIM.slider(row, { label: 'Paso t', min: 0, max: 999, value: S.t }, (v) => { S.t = v; pintar(); });
      const row2 = SIM.row(el);
      for (const t of [0, 50, 200, 500, 999]) SIM.button(row2, `t = ${t}`, () => { S.t = t; sl.set(t); pintar(); });
      const ro = SIM.readout(el);
      const cv = SIM.canvas(el, 0.42, (ctx, w, h) => {
        const lado = Math.min(h - 26, w * 0.34);
        const xt = nueva(64, 64), a = ab[S.t];
        for (let i = 0; i < xt.d.length; i++) xt.d[i] = 127.5 + 127.5 * (Math.sqrt(a) * (x0.d[i] / 127.5 - 1) + Math.sqrt(1 - a) * eps[i]) / 2;
        rotulo(ctx, C, `x_t con t = ${S.t}`, 0, 18);
        pintarImagen(ctx, xt, 0, 22, lado, lado);
        const x1 = lado + 40, gw = w - x1 - 10, gh = h - 50, y1 = 22 + gh;
        rotulo(ctx, C, 'Cuánto queda de la imagen y cuánto es ruido', x1, 18);
        ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + gw, y1); ctx.moveTo(x1, 22); ctx.lineTo(x1, y1); ctx.stroke();
        for (const [f, col] of [[(i) => Math.sqrt(ab[i]), C.c1], [(i) => Math.sqrt(1 - ab[i]), C.c2]]) {
          ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
          for (let i = 0; i < T; i += 5) { const x = x1 + (i / (T - 1)) * gw, y = y1 - f(i) * gh; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.stroke();
        }
        ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x1 + (S.t / (T - 1)) * gw, 22); ctx.lineTo(x1 + (S.t / (T - 1)) * gw, y1); ctx.stroke(); ctx.setLineDash([]);
        ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
        ctx.fillStyle = C.c1; ctx.fillText('imagen: √ᾱ', x1 + gw, 28);
        ctx.fillStyle = C.c2; ctx.fillText('ruido: √(1 − ᾱ)', x1 + gw, 46);
        ctx.fillStyle = C.muted; ctx.textAlign = 'center'; ctx.fillText('0', x1, y1 + 6); ctx.fillText('1000', x1 + gw, y1 + 6);
      });
      cv.cv.setAttribute('role', 'img');
      cv.cv.setAttribute('aria-label', 'La imagen con el ruido del paso t y las curvas de cuánto queda de imagen y de ruido');
      SIM.note(el, 'El <b>proceso directo</b> no se aprende: en cada paso se añade un poco de ruido gaussiano hasta que, tras 1000 pasos, no queda nada de la imagen. Se puede saltar directamente a cualquier paso: x<sub>t</sub> = √ᾱ<sub>t</sub> · x<sub>0</sub> + √(1 − ᾱ<sub>t</sub>) · ruido. Lo que <b>sí</b> se aprende es lo contrario: una red que, viendo x<sub>t</sub> y t, adivina el ruido que se añadió. Para generar una imagen nueva se parte de ruido puro y se le quita ruido paso a paso con esa red. En Stable Diffusion, además, todo esto ocurre en un espacio comprimido por un autoencoder y el texto guía cada paso.');
      function pintar() {
        const a = ab[S.t];
        ro.innerHTML = `<span>Paso <b>${S.t}</b></span><span>Queda de la imagen √ᾱ <b data-alfa>${fmt(Math.sqrt(a), 3)}</b></span><span>Ruido √(1 − ᾱ) <b>${fmt(Math.sqrt(1 - a), 3)}</b></span>`;
        cv.redraw();
      }
      pintar();
    },
  },
]);

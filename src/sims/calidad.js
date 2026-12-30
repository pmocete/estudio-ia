// Simuladores del tema 6 de SBD: cómo engaña un dato malo, el linaje de un ETL y las reglas de limpieza frente al SLA.
import { registerTopic, addSims } from './registro.js';

const coma = (x, d = 1) => x.toFixed(d).replace('.', ',');
const rngDe = (seed) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

// ---------- 1. Cómo engaña un dato malo ----------

/** 500 retrasos reales (horas) y la versión «medida» con un porcentaje de cada tipo de error. */
export function medir({ negativos = 0, centinela = 0, ceros = 0, n = 500, seed = 4 }) {
  const r = rngDe(seed);
  const reales = Array.from({ length: n }, () => Math.round(-Math.log(1 - r()) * 6 * 10) / 10);
  const tipos = reales.map(() => 'ok');
  const marcar = (pct, tipo) => { let k = Math.round((pct / 100) * n); for (let i = 0; i < n && k > 0; i++) { const j = Math.floor(r() * n); if (tipos[j] === 'ok') { tipos[j] = tipo; k--; } } };
  marcar(negativos, 'negativo'); marcar(centinela, 'centinela'); marcar(ceros, 'cero');
  const medidos = reales.map((v, i) => ({ ok: v, negativo: -Math.round(1 + r() * 47), centinela: 9999, cero: 0 }[tipos[i]]));
  const media = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  return { reales, medidos, tipos, mediaReal: media(reales), mediaMedida: media(medidos) };
}

registerTopic({
  id: 'calidad',
  simTab: 'Un dato malo',
  simTitle: 'Cuánto cambia el retraso medio con unos pocos datos malos',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { negativos: 1, centinela: 0, ceros: 0 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Entregas «antes de salir»', min: 0, max: 10, step: 0.5, value: S.negativos, fmt: (v) => `${coma(v)} %` }, (v) => { S.negativos = v; pintar(); });
    SIM.slider(row, { label: 'Retraso desconocido guardado como 9999', min: 0, max: 2, step: 0.2, value: S.centinela, fmt: (v) => `${coma(v)} %` }, (v) => { S.centinela = v; pintar(); });
    SIM.slider(row, { label: 'Nulos rellenados con 0', min: 0, max: 30, step: 1, value: S.ceros, fmt: (v) => `${v} %` }, (v) => { S.ceros = v; pintar(); });
    const cv = SIM.canvas(el, 0.36, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Histograma de retrasos con los datos erróneos marcados');
    const ro = SIM.readout(el);
    const nota = SIM.note(el, '');
    function pintar() {
      const m = medir(S);
      const err = m.mediaMedida - m.mediaReal;
      ro.innerHTML = `<span>Retraso medio real <b data-real>${coma(m.mediaReal)} h</b></span><span>medido <b data-medido style="color:${Math.abs(err) > 0.3 ? C.bad : C.ink}">${coma(m.mediaMedida)} h</b></span><span>error <b>${err >= 0 ? '+' : ''}${coma(err)} h</b></span>`;
      nota.innerHTML = 'Son 500 envíos. Un retraso negativo (la entrega «antes» de la salida) es un dato <b>imposible</b>: falla la exactitud. Un 9999 que el sistema pone cuando no sabe el valor es todavía peor: <b>uno solo</b> de cada quinientos ya dispara la media. Y rellenar los nulos con 0 parece inofensivo, pero se inventa que esos envíos llegaron a su hora. Ninguno da error al calcular: la media sale, solo que <b>mal</b>.';
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const m = medir(S);
      const x0 = 30, y0 = h - 24, ancho = w - x0 - 70, lo = -48, hi = 36, nb = 42;
      const cubo = (v) => Math.max(0, Math.min(nb - 1, Math.floor(((v - lo) / (hi - lo)) * nb)));
      const ok = new Array(nb).fill(0), mal = new Array(nb).fill(0);
      let sent = 0;
      m.medidos.forEach((v, i) => { if (m.tipos[i] === 'centinela') { sent++; return; } (m.tipos[i] === 'ok' ? ok : mal)[cubo(v)]++; });
      const max = Math.max(...ok.map((v, i) => v + mal[i]), 1);
      const bw = ancho / nb;
      ctx.font = '12px system-ui, sans-serif';
      for (let i = 0; i < nb; i++) {
        const hOk = (ok[i] / max) * (y0 - 14), hMal = (mal[i] / max) * (y0 - 14);
        ctx.fillStyle = C.c1; ctx.fillRect(x0 + i * bw + 1, y0 - hOk, bw - 2, hOk);
        ctx.fillStyle = C.bad; ctx.fillRect(x0 + i * bw + 1, y0 - hOk - hMal, bw - 2, hMal);
      }
      ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + ancho, y0); ctx.stroke();
      const X0 = x0 + ((0 - lo) / (hi - lo)) * ancho;
      ctx.strokeStyle = C.mid; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(X0, 10); ctx.lineTo(X0, y0); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (const v of [-48, -24, 0, 12, 24, 36]) ctx.fillText(`${v} h`, x0 + ((v - lo) / (hi - lo)) * ancho, y0 + 6);
      // la caja del 9999, fuera de escala
      const bx = w - 60;
      ctx.strokeStyle = sent ? C.bad : C.line; ctx.strokeRect(bx, 14, 52, y0 - 14);
      ctx.fillStyle = sent ? C.bad : C.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('9999', bx + 26, 28); ctx.font = '600 16px system-ui, sans-serif'; ctx.fillText(String(sent), bx + 26, (y0 + 14) / 2);
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = C.muted;
      ctx.fillText('retraso (horas)', x0 + 6, 4);
    }
    pintar();
  },
});

// ---------- 2. Linaje ----------

export const LINAJE = {
  escaneres: { n: 'CSV de los escáneres', x: 0.09, y: 0.2, de: [], hace: 'Lo exporta cada noche el sistema de los escáneres del almacén.', dueno: 'Operaciones de almacén' },
  web: { n: 'JSON de la web', x: 0.09, y: 0.55, de: [], hace: 'Pedidos de la tienda online, cada hora.', dueno: 'Comercio electrónico' },
  almacenes: { n: 'Maestro de almacenes', x: 0.09, y: 0.88, de: [], hace: 'Una fila por almacén: ciudad, región, responsable.', dueno: 'Dirección de logística' },
  bruto: { n: 'pedidos_bruto', x: 0.3, y: 0.38, de: ['escaneres', 'web'], hace: 'Las dos fuentes tal cual, en el data lake (la «L» de un ELT).', dueno: 'Equipo de datos' },
  limpios: { n: 'pedidos_limpios', x: 0.51, y: 0.38, de: ['bruto'], hace: 'Sin duplicados, con el estado normalizado y sin valores imposibles.', dueno: 'Dirección de logística' },
  retrasos: { n: 'retrasos_por_almacén', x: 0.71, y: 0.82, de: ['limpios', 'almacenes'], hace: 'Une los pedidos con el maestro y agrupa por almacén.', dueno: 'Dirección de logística' },
  panel: { n: 'Panel diario', x: 0.91, y: 0.14, de: ['limpios'], hace: 'Lo mira cada mañana el jefe de tráfico.', dueno: 'Tráfico' },
  modelo: { n: 'Modelo de previsión', x: 0.91, y: 0.48, de: ['limpios'], hace: 'Predice el retraso de cada envío nuevo.', dueno: 'Ciencia de datos' },
  informe: { n: 'Informe mensual', x: 0.91, y: 0.82, de: ['retrasos'], hace: 'Llega a la dirección el día 1 de cada mes.', dueno: 'Dirección general' },
};
/** Todo lo que hay aguas arriba de un nodo (de dónde viene). */
export function origenes(id, g = LINAJE) {
  const vistos = new Set(), pila = [...g[id].de];
  while (pila.length) { const n = pila.pop(); if (!vistos.has(n)) { vistos.add(n); pila.push(...g[n].de); } }
  return vistos;
}
/** Todo lo que hay aguas abajo (a quién afecta si falla). */
export function afectados(id, g = LINAJE) {
  const vistos = new Set(), pila = [id];
  while (pila.length) { const n = pila.pop(); for (const [k, v] of Object.entries(g)) if (v.de.includes(n) && !vistos.has(k)) { vistos.add(k); pila.push(k); } }
  return vistos;
}

addSims('calidad', [{
  tab: 'Linaje',
  title: 'El linaje de los pedidos de FL Logistics: de dónde viene cada tabla y a quién afecta',
  init(el, SIM) {
    const C = SIM.col();
    const S = { sel: 'limpios' };
    const ids = Object.keys(LINAJE);
    const sel = SIM.select(SIM.row(el), 'Tabla o informe', ids.map((k) => [k, LINAJE[k].n]), (v) => { S.sel = v; pintar(); });
    sel.value = S.sel;
    const cv = SIM.canvas(el, 0.5, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Grafo de linaje: fuentes, tablas intermedias e informes');
    const caja = (w, h, k) => { const bw = Math.min(150, w * 0.165), bh = 34; return { x: LINAJE[k].x * w - bw / 2, y: LINAJE[k].y * (h - 20) + 10 - bh / 2, bw, bh }; };
    cv.cv.addEventListener('click', (e) => {
      const [px, py] = cv.pos(e);
      for (const k of ids) { const b = caja(cv.w, cv.h, k); if (px >= b.x && px <= b.x + b.bw && py >= b.y && py <= b.y + b.bh) { S.sel = k; sel.value = k; pintar(); return; } }
    });
    cv.cv.style.cursor = 'pointer';
    const ro = SIM.readout(el);
    const nota = SIM.note(el, '');
    SIM.note(el, 'Pulsa una caja (o elígela en la lista). En <b style="color:var(--c2)">naranja</b>, de dónde viene; en <b style="color:var(--c4)">rosa</b>, lo que se estropea si esa tabla trae datos malos. Así se audita un número raro de un informe: se sigue el linaje hacia atrás hasta encontrar el paso que falló.');
    function pintar() {
      const o = origenes(S.sel), a = afectados(S.sel), N = (s) => [...s].map((k) => LINAJE[k].n).join(', ') || 'nada';
      ro.innerHTML = `<span>Viene de <b data-origenes>${o.size}</b></span><span>Si falla, afecta a <b data-afectados>${a.size}</b></span>`;
      nota.innerHTML = `<b>${LINAJE[S.sel].n}</b> · ${LINAJE[S.sel].hace} Responsable: ${LINAJE[S.sel].dueno}.<br>Viene de: ${N(o)}.<br>Si falla, afecta a: ${N(a)}.`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const o = origenes(S.sel), a = afectados(S.sel);
      ctx.lineWidth = 1.5;
      for (const k of ids) for (const d of LINAJE[k].de) {
        const b1 = caja(w, h, d), b2 = caja(w, h, k);
        const activo = (o.has(d) || d === S.sel) && (o.has(k) || k === S.sel) ? C.c2 : (a.has(k) && (a.has(d) || d === S.sel)) ? C.c4 : C.line;
        ctx.strokeStyle = activo; ctx.beginPath();
        const x1 = b1.x + b1.bw, y1 = b1.y + b1.bh / 2, x2 = b2.x, y2 = b2.y + b2.bh / 2;
        ctx.moveTo(x1, y1); ctx.bezierCurveTo((x1 + x2) / 2, y1, (x1 + x2) / 2, y2, x2, y2); ctx.stroke();
        ctx.fillStyle = activo; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 7, y2 - 4); ctx.lineTo(x2 - 7, y2 + 4); ctx.fill();
      }
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const k of ids) {
        const b = caja(w, h, k), color = k === S.sel ? C.acc : o.has(k) ? C.c2 : a.has(k) ? C.c4 : C.line;
        ctx.fillStyle = k === S.sel ? C.mist : C.bg; ctx.fillRect(b.x, b.y, b.bw, b.bh);
        ctx.strokeStyle = color; ctx.lineWidth = k === S.sel ? 2.5 : 1.5; ctx.strokeRect(b.x, b.y, b.bw, b.bh);
        ctx.fillStyle = C.ink;
        let t = LINAJE[k].n; while (ctx.measureText(t).width > b.bw - 8 && t.length > 4) t = t.slice(0, -2) + '…';
        ctx.fillText(t, b.x + b.bw / 2, b.y + b.bh / 2);
      }
    }
    pintar();
  },
}]);

// ---------- 3. Reglas de limpieza y SLA ----------

/** Un lote sucio de pedidos, reproducible: 2000 pedidos únicos + 40 reenviados. */
export function loteSucio(seed = 9) {
  const r = rngDe(seed), filas = [];
  const variantes = { entregado: ['entregado', 'Entregado', 'entregado ', 'ENTREGADO'], 'en ruta': ['en ruta', ' en ruta', 'En ruta'], cancelado: ['cancelado', 'Cancelado'] };
  for (let i = 0; i < 2000; i++) {
    const u = r(), estado = u < 0.85 ? 'entregado' : u < 0.95 ? 'en ruta' : 'cancelado';
    const v = variantes[estado], texto = r() < 0.12 ? v[1 + Math.floor(r() * (v.length - 1))] : v[0];
    let retraso = estado === 'entregado' ? Math.round(-Math.log(1 - r()) * 6 * 10) / 10 : null;
    let problema = null;
    if (estado === 'entregado') {
      const p = r();
      if (p < 0.012) { retraso = null; problema = 'sin_retraso'; }
      else if (p < 0.022) { retraso = -Math.round(1 + r() * 47); problema = 'imposible'; }
      else if (p < 0.027) { retraso = 9999; problema = 'imposible'; }
    }
    filas.push({ id: `P-${String(i + 1).padStart(5, '0')}`, estado: texto, retraso, problema });
  }
  for (let k = 0; k < 40; k++) { const f = filas[Math.floor(r() * 2000)]; filas.push({ ...f }); }
  return filas;
}

/** Aplica las reglas activas, en orden, y devuelve las filas que quedan tras cada una. */
export function limpiar(filas, { duplicados = true, texto = true, sinRetraso = true, imposibles = true, conservarNulos = true } = {}) {
  const pasos = [{ regla: 'Lote original', filas }];
  let f = filas;
  if (duplicados) { const vistos = new Set(); f = f.filter((x) => { const k = `${x.id}|${x.estado}|${x.retraso}`; if (vistos.has(k)) return false; vistos.add(k); return true; }); pasos.push({ regla: '1. Duplicados', filas: f }); }
  if (texto) { f = f.map((x) => ({ ...x, estado: x.estado.trim().toLowerCase() })); pasos.push({ regla: '2. Texto', filas: f }); }
  if (sinRetraso) { f = f.filter((x) => !(x.estado.trim().toLowerCase() === 'entregado' && x.retraso === null)); pasos.push({ regla: '3. Entregados sin retraso', filas: f }); }
  if (imposibles) { f = f.filter((x) => (x.retraso === null ? conservarNulos : x.retraso >= 0 && x.retraso <= 240)); pasos.push({ regla: '4. Valores imposibles', filas: f }); }
  return pasos;
}

addSims('calidad', [{
  tab: 'Reglas y SLA',
  title: 'Las cuatro reglas de limpieza, una a una, frente al SLA del 2 %',
  init(el, SIM) {
    const C = SIM.col();
    const lote = loteSucio();
    const S = { duplicados: true, texto: true, sinRetraso: true, imposibles: true, conservarNulos: true };
    const row = SIM.row(el);
    const check = (clave, txt) => {
      const l = document.createElement('label'); l.className = 'ctrl ei-sim__check';
      l.innerHTML = `<input type="checkbox"${S[clave] ? ' checked' : ''}><span>${txt}</span>`;
      l.querySelector('input').addEventListener('change', (e) => { S[clave] = e.target.checked; pintar(); });
      row.appendChild(l);
    };
    check('duplicados', '1. Quitar duplicados'); check('texto', '2. Normalizar el estado');
    check('sinRetraso', '3. Quitar entregados sin retraso'); check('imposibles', '4. Quitar retrasos imposibles');
    const row2 = SIM.row(el);
    const l = document.createElement('label'); l.className = 'ctrl ei-sim__check';
    l.innerHTML = '<input type="checkbox" checked><span>En la regla 4, conservar los pedidos sin retraso porque aún no han llegado</span>';
    l.querySelector('input').addEventListener('change', (e) => { S.conservarNulos = e.target.checked; pintar(); });
    row2.appendChild(l);
    const cv = SIM.canvas(el, 0.3, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Filas que quedan tras cada regla de limpieza');
    const ro = SIM.readout(el);
    const nota = SIM.note(el, '');
    function calcular() {
      const pasos = limpiar(lote, S), fin = pasos[pasos.length - 1].filas;
      const unicos = S.duplicados ? pasos[1].filas.length : new Set(lote.map((x) => `${x.id}|${x.estado}|${x.retraso}`)).size;
      const descartadas = unicos - new Set(fin.map((x) => `${x.id}|${x.estado.trim().toLowerCase()}|${x.retraso}`)).size;
      const ent = fin.filter((x) => x.retraso !== null);
      const media = ent.reduce((s, x) => s + x.retraso, 0) / ent.length;
      const estados = new Set(fin.map((x) => x.estado)).size;
      return { pasos, fin, descartadas, pct: (100 * descartadas) / unicos, media, estados, duplicadosQuedan: fin.length - new Set(fin.map((x) => x.id)).size };
    }
    function pintar() {
      const k = calcular();
      const sla = k.pct <= 2, completas = S.duplicados && S.texto && S.sinRetraso && S.imposibles;
      const color = !sla ? C.bad : completas ? C.good : C.mid;
      const texto = !sla ? '(supera el 2 %: avisar al propietario)' : completas ? '(cumple el SLA)' : '(dentro del 2 %, pero el lote sigue sucio: el SLA solo mide lo descartado)';
      ro.innerHTML = `<span>Quedan <b data-quedan>${k.fin.length}</b> filas</span><span>Descartadas <b data-pct style="color:${color}">${coma(k.pct, 2)} %</b> ${texto}</span><span>Retraso medio <b>${coma(k.media)} h</b></span><span>Estados distintos <b>${k.estados}</b></span>`;
      const avisos = [];
      if (!S.duplicados) avisos.push(`quedan ${k.duplicadosQuedan} pedidos repetidos (falla la <b>unicidad</b>)`);
      if (!S.texto) avisos.push(`hay ${k.estados} formas de escribir 3 estados (falla la <b>consistencia</b>), y un filtro por «entregado» se deja fuera las demás`);
      if (!S.sinRetraso && (!S.imposibles || S.conservarNulos)) avisos.push('hay entregados sin retraso (falla la <b>completitud</b>)');
      if (!S.imposibles) avisos.push(`el retraso medio sale ${coma(k.media)} h por los 9999 y los negativos (falla la <b>exactitud</b>)`);
      if (S.imposibles && !S.conservarNulos) avisos.push('la regla 4 se ha llevado por delante todos los pedidos en ruta y cancelados, que no tienen retraso porque aún no hay entrega: un <code>between</code> descarta los nulos');
      nota.innerHTML = 'Los duplicados no cuentan como descartados: no se pierde información al quitarlos. ' + (avisos.length ? 'Ahora mismo: ' + avisos.join('; ') + '.' : `Con las cuatro reglas el lote queda limpio, pero se descarta un ${coma(k.pct, 1)} %, más del 2 % que fija el SLA: hay que avisar a la dirección de logística, la propietaria del dato, de qué se ha quitado y por qué.`);
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const { pasos } = calcular();
      const n = pasos.length, max = lote.length, x0 = 170, bh = Math.min(26, (h - 10) / n - 6);
      ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      pasos.forEach((p, i) => {
        const y = 5 + i * (bh + 6), ancho = ((w - x0 - 70) * p.filas.length) / max;
        ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.fillText(p.regla, 8, y + bh / 2);
        ctx.fillStyle = i === n - 1 ? C.c1 : C.mid; ctx.fillRect(x0, y, ancho, bh);
        ctx.fillStyle = C.ink; ctx.fillText(String(p.filas.length), x0 + ancho + 6, y + bh / 2);
      });
    }
    pintar();
  },
}]);

// Simuladores del tema 3 de SBD: qué bytes se leen con un formato por filas o por columnas, y un clúster con maestro y trabajadores.
import { registerTopic, addSims } from './registro.js';

export const COLUMNAS = ['id', 'fecha', 'almacén', 'ciudad', 'peso', 'retraso'];
export const FILAS = 8;
export const BLOQUE = 8; // celdas por bloque de disco (más que una fila: en un disco real, un bloque guarda muchas filas)
export const CONSULTAS = {
  media: { n: 'Retraso medio de todos los envíos', celdas: (f, c) => c === 5 },
  grupo: { n: 'Envíos por almacén y ciudad', celdas: (f, c) => c === 2 || c === 3 },
  uno: { n: 'Ver el envío nº 4 entero', celdas: (f) => f === 3 },
};

/** Posición en disco de la celda (f, c) según el formato. */
export const posicion = (formato, f, c) => (formato === 'filas' ? f * COLUMNAS.length + c : c * FILAS + f);

/** Bloques que hay que leer para una consulta: los que contienen alguna celda necesaria. */
export function bloquesLeidos(formato, consulta) {
  const q = CONSULTAS[consulta], b = new Set();
  for (let f = 0; f < FILAS; f++) for (let c = 0; c < COLUMNAS.length; c++) if (q.celdas(f, c)) b.add(Math.floor(posicion(formato, f, c) / BLOQUE));
  return b;
}

// ---------- 1. Filas o columnas ----------

registerTopic({
  id: 'arquitectura',
  simTab: 'Filas o columnas',
  simTitle: '¿Qué hay que leer del disco? Formato por filas (CSV) o por columnas (Parquet)',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { formato: 'filas', consulta: 'media' };
    const row = SIM.row(el);
    SIM.select(row, 'Formato', [['filas', 'Por filas (CSV, JSON)'], ['columnas', 'Por columnas (Parquet, ORC)']], (v) => { S.formato = v; pintar(); });
    SIM.select(row, 'Consulta', Object.entries(CONSULTAS).map(([k, q]) => [k, q.n]), (v) => { S.consulta = v; pintar(); });
    const cv = SIM.canvas(el, 0.62, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Tabla de envíos y su disposición en el disco, con los bloques que se leen');
    const ro = SIM.readout(el);
    SIM.note(el, 'Arriba, la tabla; abajo, cómo queda escrita en el disco, celda tras celda. El disco no lee celdas sueltas, sino <b>bloques</b> (aquí, de 8 celdas, algo más de una fila): si un bloque tiene algo que la consulta necesita, se lee entero. Por filas, una columna está desperdigada por todo el fichero y hay que leerlo entero; por columnas, sus valores están juntos. Pero mira la tercera consulta: para ver un envío completo, el formato por columnas pierde.');
    function pintar() {
      const b = bloquesLeidos(S.formato, S.consulta), total = (FILAS * COLUMNAS.length) / BLOQUE;
      ro.innerHTML = `<span>Bloques leídos <b data-bloques>${b.size}</b> de ${total}</span><span>Se lee el <b data-pct>${Math.round((b.size / total) * 100)} %</b> del fichero</span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const q = CONSULTAS[S.consulta], b = bloquesLeidos(S.formato, S.consulta);
      const nc = COLUMNAS.length, cw = Math.min(70, (w - 20) / nc), ch = Math.min(20, h * 0.045), x0 = (w - cw * nc) / 2, y0 = 22;
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      COLUMNAS.forEach((n, c) => { ctx.fillStyle = C.muted; ctx.fillText(n, x0 + c * cw + cw / 2, y0 - 10); });
      for (let f = 0; f < FILAS; f++) for (let c = 0; c < nc; c++) {
        const need = q.celdas(f, c);
        ctx.fillStyle = need ? C.c2 : C.mist; ctx.fillRect(x0 + c * cw + 1, y0 + f * ch + 1, cw - 2, ch - 2);
        ctx.fillStyle = need ? C.bg : C.muted; ctx.fillText(`${f + 1}·${c + 1}`, x0 + c * cw + cw / 2, y0 + f * ch + ch / 2);
      }
      // disco
      const total = FILAS * nc, yd = y0 + FILAS * ch + 46, porFila = w < 500 ? 16 : 24, dw = (w - 20) / porFila, dh = 22;
      ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.fillText('En el disco (bloques de 8 celdas):', 10, yd - 14);
      for (let p = 0; p < total; p++) {
        let f, c;
        if (S.formato === 'filas') { f = Math.floor(p / nc); c = p % nc; } else { c = Math.floor(p / FILAS); f = p % FILAS; }
        const x = 10 + (p % porFila) * dw, y = yd + Math.floor(p / porFila) * (dh + 14), leido = b.has(Math.floor(p / BLOQUE));
        ctx.fillStyle = q.celdas(f, c) ? C.c2 : C.mist; ctx.globalAlpha = leido ? 1 : 0.45; ctx.fillRect(x + 1, y, dw - 2, dh); ctx.globalAlpha = 1;
        ctx.fillStyle = C.muted; ctx.textAlign = 'center'; ctx.font = '10px system-ui, sans-serif'; ctx.fillText(`${f + 1}·${c + 1}`, x + dw / 2, y + dh / 2);
        if (p % BLOQUE === 0) {
          ctx.strokeStyle = leido ? C.acc : C.line; ctx.lineWidth = leido ? 2.5 : 1; ctx.strokeRect(x + 0.5, y - 1, dw * BLOQUE - 1, dh + 2); ctx.lineWidth = 1;
        }
      }
      ctx.font = '12px system-ui, sans-serif';
    }
    pintar();
  },
});

// ---------- 2. El clúster ----------

/** Un paso del reparto: el maestro asigna tareas pendientes a trabajadores vivos y libres. */
export function asignar(st) {
  for (const t of st.workers) {
    if (!t.vivo || t.tarea !== null) continue;
    const k = st.cola.shift();
    if (k === undefined) return;
    t.tarea = k; t.prog = 0;
  }
}

addSims('arquitectura', [{
  tab: 'El clúster',
  title: 'Un maestro reparte el trabajo; si cae un trabajador, reasigna su parte',
  init(el, SIM) {
    const C = SIM.col();
    const TAREAS = 24, DUR = 18;
    const S = { nw: 4, st: null, timer: null, tick: 0 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Trabajadores', min: 2, max: 8, step: 1, value: S.nw }, (v) => { S.nw = v; reiniciar(); });
    SIM.button(row, '▶ Repartir y ejecutar', () => { if (!S.st || terminado()) reiniciar(); arrancar(); }, 'sig');
    SIM.button(row, 'Tirar un nodo', () => tirar());
    SIM.button(row, 'Reiniciar', () => reiniciar());
    const cv = SIM.canvas(el, 0.45, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Nodo maestro, cola de tareas y trabajadores procesando bloques de datos');
    const ro = SIM.readout(el);
    SIM.note(el, 'Los 24 cuadrados son trozos de los datos (tareas). El <b>maestro</b> no procesa nada: mantiene la cola y da una tarea a cada trabajador libre. Si tiras un nodo en mitad del trabajo, la tarea que tenía a medias vuelve a la cola y la hace otro: el resultado final es el mismo, solo se tarda un poco más. (Simplificación: aquí las tareas que el nodo caído ya había terminado se dan por buenas; si su resultado estaba solo en el disco de ese nodo, también habría que repetirlas.) Con más trabajadores se acaba antes, mientras haya tareas para todos.');
    function reiniciar() {
      clearInterval(S.timer); S.timer = null; S.tick = 0;
      S.st = { cola: [...Array(TAREAS).keys()], hechas: [], workers: Array.from({ length: S.nw }, (_, i) => ({ i, vivo: true, tarea: null, prog: 0, hechas: 0 })), caidas: 0 };
      pintar();
    }
    const terminado = () => S.st.hechas.length === TAREAS;
    function arrancar() {
      if (S.timer) return;
      S.timer = setInterval(() => {
        S.tick++;
        asignar(S.st);
        for (const t of S.st.workers) {
          if (!t.vivo || t.tarea === null) continue;
          if (++t.prog >= DUR) { S.st.hechas.push(t.tarea); t.hechas++; t.tarea = null; }
        }
        asignar(S.st);
        if (terminado() || S.st.workers.every((t) => !t.vivo)) { clearInterval(S.timer); S.timer = null; }
        pintar();
      }, 40);
    }
    function tirar() {
      if (!S.st) reiniciar();
      const vivos = S.st.workers.filter((t) => t.vivo);
      if (vivos.length <= 1) return;
      const v = vivos.find((t) => t.tarea !== null) || vivos[0];
      v.vivo = false; S.st.caidas++;
      if (v.tarea !== null) { S.st.cola.unshift(v.tarea); v.tarea = null; }
      pintar();
    }
    function pintar() {
      const st = S.st;
      ro.innerHTML = `<span>Hechas <b data-hechas>${st.hechas.length}</b> de ${TAREAS}</span><span>En cola <b>${st.cola.length}</b></span><span>Nodos caídos <b data-caidos>${st.caidas}</b></span><span>Tiempo <b>${S.tick}</b> ticks</span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const st = S.st, sq = Math.min(16, (w - 40) / TAREAS);
      ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      // maestro y cola
      const mw = Math.min(260, w - 40), mx = (w - mw) / 2;
      ctx.strokeStyle = C.acc; ctx.lineWidth = 2; ctx.strokeRect(mx, 8, mw, 44); ctx.lineWidth = 1;
      ctx.fillStyle = C.ink; ctx.fillText('Maestro (driver)', w / 2, 20);
      const caben = Math.max(1, Math.floor((mw - 50) / (sq + 2)));
      st.cola.slice(0, caben).forEach((k, i) => { ctx.fillStyle = C.c1; ctx.fillRect(mx + 8 + i * (sq + 2), 32, sq, 12); });
      if (st.cola.length > caben) { ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.fillText(`+${st.cola.length - caben}`, mx + mw - 20, 38); ctx.font = '600 13px system-ui, sans-serif'; }
      // trabajadores
      const n = st.workers.length, ww = (w - 20) / n;
      st.workers.forEach((t, i) => {
        const x = 10 + i * ww, y = h * 0.42;
        ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(w / 2, 52); ctx.lineTo(x + ww / 2, y); ctx.stroke();
        ctx.fillStyle = t.vivo ? C.mist : C.bg; ctx.fillRect(x + 4, y, ww - 8, h * 0.5);
        ctx.strokeStyle = t.vivo ? C.line : C.bad; ctx.lineWidth = t.vivo ? 1 : 2; ctx.strokeRect(x + 4, y, ww - 8, h * 0.5); ctx.lineWidth = 1;
        ctx.fillStyle = t.vivo ? C.muted : C.bad; ctx.font = '12px system-ui, sans-serif';
        ctx.fillText(t.vivo ? `Trabajador ${i + 1}` : `✕ caído`, x + ww / 2, y + 14);
        if (t.tarea !== null) {
          ctx.fillStyle = C.c2; ctx.fillRect(x + ww / 2 - 12, y + 26, 24, 24);
          ctx.fillStyle = C.good; ctx.fillRect(x + ww / 2 - 12, y + 54, (24 * t.prog) / DUR, 4);
        }
        const porF = Math.max(1, Math.floor((ww - 16) / 10));
        for (let k = 0; k < t.hechas; k++) { ctx.fillStyle = C.good; ctx.fillRect(x + 8 + (k % porF) * 10, y + 66 + Math.floor(k / porF) * 10, 8, 8); }
      });
    }
    reiniciar();
  },
}]);

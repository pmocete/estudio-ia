// Simuladores del tema 5 de SBD: carga completa o incremental, batch / streaming / tiempo real, y Lambda frente a Kappa.
import { registerTopic, addSims } from './registro.js';

const num = (x) => Math.round(x).toLocaleString('es-ES');
const coma = (x, d = 1) => x.toFixed(d).replace('.', ',');

// ---------- 1. Carga completa o incremental ----------

/** Filas que se mueven cada día con cada tipo de carga. El día 0 las dos copian todo. */
export function cargas({ inicial, nuevas, modificadas, dias = 30 }) {
  const completa = [], incremental = [];
  for (let d = 0; d <= dias; d++) {
    completa.push(inicial + d * nuevas);
    incremental.push(d === 0 ? inicial : nuevas + modificadas);
  }
  return { completa, incremental };
}

registerTopic({
  id: 'procesamiento',
  simTab: 'Completa o incremental',
  simTitle: 'Cuántas filas mueve cada carga, día a día',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { inicial: 1000, nuevas: 50, modificadas: 5 }; // en miles
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Filas al empezar', min: 100, max: 5000, step: 100, value: S.inicial, fmt: (v) => `${num(v * 1000)}` }, (v) => { S.inicial = v; pintar(); });
    SIM.slider(row, { label: 'Filas nuevas al día', min: 1, max: 500, step: 1, value: S.nuevas, fmt: (v) => `${num(v * 1000)}` }, (v) => { S.nuevas = v; pintar(); });
    SIM.slider(row, { label: 'Filas modificadas al día', min: 0, max: 100, step: 1, value: S.modificadas, fmt: (v) => `${num(v * 1000)}` }, (v) => { S.modificadas = v; pintar(); });
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Filas movidas cada día por la carga completa y por la incremental');
    const ro = SIM.readout(el);
    SIM.note(el, 'La <b>completa</b> copia cada día la tabla entera, que no para de crecer. La <b>incremental</b> solo mueve lo nuevo y lo modificado desde la última carga; a cambio, necesita saber <b>qué ha cambiado</b> (una columna con la fecha de actualización, por ejemplo). Los borrados en el origen no aparecen como «cambios»: hay que marcarlos (borrado lógico) o hacer de vez en cuando una carga completa.');
    function pintar() {
      const r = cargas({ inicial: S.inicial * 1000, nuevas: S.nuevas * 1000, modificadas: S.modificadas * 1000 });
      const sum = (a) => a.reduce((s, x) => s + x, 0);
      ro.innerHTML = `<span>Día 30: completa <b data-completa>${num(r.completa[30])}</b> filas</span><span>incremental <b data-incremental>${num(r.incremental[30])}</b></span><span>En el mes la completa mueve <b>×${coma(sum(r.completa) / sum(r.incremental))}</b> más filas</span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const r = cargas({ inicial: S.inicial * 1000, nuevas: S.nuevas * 1000, modificadas: S.modificadas * 1000 });
      const max = Math.max(...r.completa), x0 = 64, y0 = h - 26, ancho = w - x0 - 10, alto = y0 - 12;
      const X = (d) => x0 + (d / 30) * ancho, Y = (v) => y0 - (v / max) * alto;
      ctx.font = '12px system-ui, sans-serif';
      ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, 12); ctx.lineTo(x0, y0); ctx.lineTo(w - 10, y0); ctx.stroke();
      ctx.fillStyle = C.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (const f of [0, 0.5, 1]) ctx.fillText(max * f >= 1e6 ? `${coma((max * f) / 1e6)} M` : `${num((max * f) / 1000)} k`, x0 - 6, Y(max * f));
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (const d of [0, 10, 20, 30]) { ctx.textAlign = d === 30 ? 'right' : 'center'; ctx.fillText(`día ${d}`, X(d) + (d === 30 ? 4 : 0), y0 + 6); }
      const bw = Math.max(2, ancho / 31 / 2 - 1);
      for (let d = 0; d <= 30; d++) {
        ctx.fillStyle = C.c2; ctx.fillRect(X(d) - bw, Y(r.completa[d]), bw, y0 - Y(r.completa[d]));
        ctx.fillStyle = C.c1; ctx.fillRect(X(d), Y(r.incremental[d]), bw, Math.max(1, y0 - Y(r.incremental[d])));
      }
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = C.c2; ctx.fillRect(x0 + 10, 16, 10, 10); ctx.fillStyle = C.ink; ctx.fillText('completa', x0 + 26, 21);
      ctx.fillStyle = C.c1; ctx.fillRect(x0 + 110, 16, 10, 10); ctx.fillStyle = C.ink; ctx.fillText('incremental', x0 + 126, 21);
    }
    pintar();
  },
});

// ---------- 2. Batch, streaming y tiempo real ----------

/** Llegadas aleatorias (proceso de Poisson) durante `dur` segundos y la latencia de cada dato según el modo. */
export function simular({ llegada, capacidad, modo, intervalo = 30, dur = 60, seed = 3 }) {
  const r = (() => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; })();
  const llegadas = [];
  for (let t = -Math.log(1 - r()) / llegada; t < dur; t += -Math.log(1 - r()) / llegada) llegadas.push(t);
  const servicio = 1 / capacidad, lat = [];
  let libre = 0;
  if (modo === 'batch') {
    let i = 0;
    for (let corte = intervalo; i < llegadas.length; corte += intervalo) {
      const lote = [];
      while (i < llegadas.length && llegadas[i] < corte) lote.push(llegadas[i++]);
      libre = Math.max(libre, corte) + servicio * lote.length;
      for (const t of lote) lat.push(libre - t);
    }
  } else {
    for (const t of llegadas) { libre = Math.max(libre, t) + servicio; lat.push(libre - t); }
  }
  return { llegadas, lat };
}

addSims('procesamiento', [{
  tab: 'Batch, streaming o tiempo real',
  title: 'Cuánto tarda en salir el resultado de cada dato',
  init(el, SIM) {
    const C = SIM.col();
    const S = { modo: 'batch', llegada: 5, capacidad: 10, intervalo: 30, plazo: 1 };
    const row = SIM.row(el);
    SIM.select(row, 'Procesamiento', [['batch', 'Batch (por lotes)'], ['streaming', 'Streaming'], ['real', 'Tiempo real']], (v) => { S.modo = v; pintar(); });
    SIM.slider(row, { label: 'Datos que llegan por segundo', min: 1, max: 20, step: 1, value: S.llegada }, (v) => { S.llegada = v; pintar(); });
    SIM.slider(row, { label: 'Datos que procesa por segundo', min: 1, max: 20, step: 1, value: S.capacidad }, (v) => { S.capacidad = v; pintar(); });
    const row2 = SIM.row(el);
    const sInt = SIM.slider(row2, { label: 'Un lote cada', min: 5, max: 60, step: 5, value: S.intervalo, fmt: (v) => `${v} s` }, (v) => { S.intervalo = v; pintar(); });
    const sPlazo = SIM.slider(row2, { label: 'Plazo máximo', min: 0.2, max: 5, step: 0.1, value: S.plazo, fmt: (v) => `${coma(v)} s` }, (v) => { S.plazo = v; pintar(); });
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Latencia de cada dato según el segundo en que llega');
    const ro = SIM.readout(el);
    const nota = SIM.note(el, '');
    function datos() { return simular({ llegada: S.llegada, capacidad: S.capacidad, modo: S.modo === 'batch' ? 'batch' : 'streaming', intervalo: S.intervalo }); }
    function pintar() {
      sInt.closest('.ctrl').style.display = S.modo === 'batch' ? '' : 'none';
      sPlazo.closest('.ctrl').style.display = S.modo === 'real' ? '' : 'none';
      const { lat } = datos();
      const media = lat.reduce((s, x) => s + x, 0) / lat.length, max = Math.max(...lat);
      const fuera = lat.filter((x) => x > S.plazo).length;
      ro.innerHTML = `<span>Latencia media <b data-media>${coma(media)} s</b></span><span>máxima <b data-max>${coma(max)} s</b></span>` +
        (S.modo === 'real' ? `<span>Fuera de plazo <b data-fuera style="color:${fuera ? C.bad : C.good}">${fuera} de ${lat.length}</b></span>` : `<span>${lat.length} datos en un minuto</span>`);
      const satura = S.capacidad <= S.llegada;
      nota.innerHTML = {
        batch: `Los datos <b>esperan</b> a que llegue la hora del lote y a que se procese el lote entero: la latencia es del orden del intervalo del lote (en un informe real, de horas o días), y nadie la necesita menor. ${satura ? 'Ahora procesa más despacio de lo que llegan: cada lote tarda más que el anterior.' : ''}`,
        streaming: satura
          ? 'Llegan tantos datos como el sistema procesa, o más: se forma una <b>cola</b> y la latencia <b>crece sin parar</b> cuanto más dure. En streaming, la velocidad de proceso tiene que superar, de media, a la de llegada.'
          : 'Cada dato se procesa en cuanto llega: el resultado sale en una fracción de segundo. Si a veces llegan varios juntos, esperan un poco en cola, pero <b>no hay un plazo</b> que cumplir. (Spark hace streaming con micro-lotes de, por ejemplo, 1 o 2 segundos.)',
        real: fuera
          ? `Igual que el streaming, pero <b>con plazo</b>: ${fuera} datos salen tarde, y en tiempo real eso es un fallo del sistema (un tren que no frena a tiempo). Sube la capacidad o relaja el plazo.`
          : 'Todos los datos salen antes del plazo. En tiempo real eso es obligatorio, y además <b>no se puede perder ninguno</b>: el sistema tiene que estar preparado para el peor momento, no para la media.',
      }[S.modo];
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const { llegadas, lat } = datos();
      const ymax = Math.max(...lat, S.modo === 'real' ? S.plazo : 0) * 1.1 || 1;
      const x0 = 52, y0 = h - 26, ancho = w - x0 - 10, alto = y0 - 10;
      const X = (t) => x0 + (t / 60) * ancho, Y = (v) => y0 - (v / ymax) * alto;
      ctx.font = '12px system-ui, sans-serif';
      ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, 10); ctx.lineTo(x0, y0); ctx.lineTo(w - 10, y0); ctx.stroke();
      ctx.fillStyle = C.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (const f of [0, 0.5, 1]) ctx.fillText(`${coma(ymax / 1.1 * f)} s`, x0 - 6, Y(ymax / 1.1 * f));
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (const t of [0, 15, 30, 45, 60]) { ctx.textAlign = t === 60 ? 'right' : 'center'; ctx.fillText(`${t} s`, X(t) + (t === 60 ? 4 : 0), y0 + 6); }
      if (S.modo === 'batch') {
        ctx.strokeStyle = C.mid; ctx.setLineDash([3, 4]);
        for (let c = S.intervalo; c <= 60; c += S.intervalo) { ctx.beginPath(); ctx.moveTo(X(c), 10); ctx.lineTo(X(c), y0); ctx.stroke(); }
        ctx.setLineDash([]);
      }
      if (S.modo === 'real') {
        ctx.strokeStyle = C.bad; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(x0, Y(S.plazo)); ctx.lineTo(w - 10, Y(S.plazo)); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = C.bad; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('plazo', w - 12, Y(S.plazo) - 2);
      }
      llegadas.forEach((t, i) => {
        ctx.fillStyle = S.modo === 'real' ? (lat[i] > S.plazo ? C.bad : C.good) : C.c1;
        ctx.beginPath(); ctx.arc(X(t), Y(lat[i]), 2.6, 0, 7); ctx.fill();
      });
      ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('latencia de cada dato, según el segundo en que llega', x0 + 8, 12);
    }
    pintar();
  },
}]);

// ---------- 3. Lambda frente a Kappa ----------

export const HORAS = 72;
/** Eventos por hora (con un 10 % de duplicados reenviados) durante tres días. */
export function eventosPorHora(seed = 5) {
  const r = (() => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; })();
  return Array.from({ length: HORAS }, (_, h) => {
    const reales = Math.round(200 + 150 * Math.sin(((h % 24) - 6) / 24 * 2 * Math.PI) + 60 * r());
    return { reales, duplicados: Math.round(reales * 0.1) };
  });
}

/**
 * Lo que muestra la capa de servicio al final de cada hora, frente a la cuenta verdadera.
 * El error: el código de streaming no descarta los duplicados hasta la hora `arreglo`.
 * Lambda: la capa batch (correcta) recalcula todo cada 24 h; la de streaming solo cubre lo posterior.
 * Kappa: un solo código; al arreglarlo, con `replay` se reprocesa el histórico guardado en el log.
 */
export function servido({ arquitectura, arreglo, replay = true, ev = eventosPorHora() }) {
  const verdad = [], muestra = [];
  let acum = 0;
  const cuentaStream = (h) => ev[h].reales + (h < arreglo ? ev[h].duplicados : 0);
  for (let h = 0; h < HORAS; h++) {
    acum += ev[h].reales;
    verdad.push(acum);
    if (arquitectura === 'lambda') {
      const corte = Math.floor(h / 24) * 24; // al empezar las horas 24 y 48, la capa batch recalcula lo anterior
      let s = 0;
      for (let k = 0; k <= h; k++) s += k < corte ? ev[k].reales : cuentaStream(k);
      muestra.push(s);
    } else {
      let s = 0;
      const reprocesado = replay && h >= arreglo;
      for (let k = 0; k <= h; k++) s += reprocesado ? ev[k].reales : cuentaStream(k);
      muestra.push(s);
    }
  }
  return { verdad, muestra };
}

addSims('procesamiento', [{
  tab: 'Lambda o Kappa',
  title: 'Un error en el código de streaming: quién lo corrige',
  init(el, SIM) {
    const C = SIM.col();
    const S = { arq: 'lambda', arreglo: 60, replay: true };
    const ev = eventosPorHora();
    const row = SIM.row(el);
    SIM.select(row, 'Arquitectura', [['lambda', 'Lambda (batch + streaming)'], ['kappa', 'Kappa (solo streaming)']], (v) => { S.arq = v; pintar(); });
    SIM.slider(row, { label: 'Arreglo del código', min: 0, max: 72, step: 1, value: S.arreglo, fmt: (v) => (v >= 72 ? 'nunca' : `hora ${v}`) }, (v) => { S.arreglo = v; pintar(); });
    const w = document.createElement('label'); w.className = 'ctrl ei-sim__check';
    w.innerHTML = '<input type="checkbox" checked><span>Al arreglarlo, reprocesar el histórico (replay)</span>';
    row.appendChild(w);
    const chk = w.querySelector('input');
    chk.addEventListener('change', () => { S.replay = chk.checked; pintar(); });
    const cv = SIM.canvas(el, 0.4, (ctx, wd, h) => dibujar(ctx, wd, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Eventos de más que muestra el panel, hora a hora');
    const ro = SIM.readout(el);
    const nota = SIM.note(el, '');
    function pintar() {
      w.style.display = S.arq === 'kappa' ? '' : 'none';
      const { verdad, muestra } = servido({ arquitectura: S.arq, arreglo: S.arreglo, replay: S.replay, ev });
      const fin = muestra[HORAS - 1] - verdad[HORAS - 1], peor = Math.max(...muestra.map((m, i) => m - verdad[i]));
      ro.innerHTML = `<span>Programas que mantener <b>${S.arq === 'lambda' ? 2 : 1}</b></span><span>Error máximo <b data-peor>${num(peor)}</b> eventos</span><span>Error al final <b data-fin style="color:${fin ? C.bad : C.good}">${num(fin)}</b></span>`;
      nota.innerHTML = S.arq === 'lambda'
        ? 'El panel suma dos vistas: la de la <b>capa batch</b>, que cada 24 h recalcula todo el histórico con su propio código (correcto), y la de la <b>capa de streaming</b>, que solo cubre lo llegado desde entonces. El error del streaming nunca dura más de un día: la capa batch lo borra en cada recálculo. A cambio, la misma lógica está escrita <b>dos veces</b>, y las dos tienen que dar lo mismo.'
        : `Hay un solo programa, así que el error llega enseguida al panel y se acumula: no hay capa batch que lo corrija. ${S.replay ? 'Al arreglarlo se <b>reproducen</b> los eventos guardados en el log (como Kafka) y el histórico queda bien, pero hay que conservar todos los eventos y reprocesarlos cuesta tiempo (aquí se hace al instante).' : 'Sin replay, el código arreglado solo cuenta bien lo que llega <b>a partir de ahora</b>: el histórico se queda mal para siempre.'}`;
      cv.redraw();
    }
    function dibujar(ctx, wd, h) {
      const { verdad, muestra } = servido({ arquitectura: S.arq, arreglo: S.arreglo, replay: S.replay, ev });
      const err = muestra.map((m, i) => m - verdad[i]);
      const ymax = Math.max(...err, 100) * 1.1, x0 = 52, y0 = h - 26, ancho = wd - x0 - 10, alto = y0 - 14;
      const X = (hh) => x0 + (hh / HORAS) * ancho, Y = (v) => y0 - (v / ymax) * alto;
      ctx.font = '12px system-ui, sans-serif';
      ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, 10); ctx.lineTo(x0, y0); ctx.lineTo(wd - 10, y0); ctx.stroke();
      ctx.fillStyle = C.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (const f of [0, 0.5, 1]) ctx.fillText(num(ymax / 1.1 * f), x0 - 6, Y(ymax / 1.1 * f));
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (const hh of [0, 24, 48, 72]) { ctx.textAlign = hh === 72 ? 'right' : 'center'; ctx.fillText(`${hh} h`, X(hh) + (hh === 72 ? 4 : 0), y0 + 6); }
      if (S.arq === 'lambda') {
        ctx.strokeStyle = C.mid; ctx.setLineDash([3, 4]);
        for (const c of [24, 48]) { ctx.beginPath(); ctx.moveTo(X(c), 14); ctx.lineTo(X(c), y0); ctx.stroke(); }
        ctx.setLineDash([]); ctx.fillStyle = C.muted; ctx.textAlign = 'left';
        ctx.fillText('recálculo batch', X(24) + 4, 14);
      }
      if (S.arreglo < HORAS) {
        ctx.strokeStyle = C.good; ctx.beginPath(); ctx.moveTo(X(S.arreglo), 14); ctx.lineTo(X(S.arreglo), y0); ctx.stroke();
        ctx.fillStyle = C.good; ctx.textAlign = S.arreglo > 60 ? 'right' : 'left'; ctx.fillText('arreglo', X(S.arreglo) + (S.arreglo > 60 ? -4 : 4), 30);
      }
      ctx.strokeStyle = C.bad; ctx.lineWidth = 2; ctx.beginPath();
      err.forEach((e, i) => { if (i === 0) ctx.moveTo(X(i + 1), Y(e)); else ctx.lineTo(X(i + 1), Y(e)); });
      ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('eventos de más que muestra el panel', x0 + 8, y0 - 18);
    }
    pintar();
  },
}]);

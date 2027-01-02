// Simuladores del tema 7 de SBD: sharding y réplicas, el teorema CAP en una partición y la guía para elegir dónde guardar.
import { registerTopic, addSims } from './registro.js';

const pct = (x) => `${Math.round(x)} %`;

// ---------- 1. Sharding y réplicas ----------

export const CIUDADES = [['Valencia', 40], ['Alicante', 18], ['Madrid', 16], ['Castellón', 10], ['Murcia', 9], ['Sevilla', 7]]; // % de pedidos
export const TROZOS = 6;
/** Hash sencillo de un texto (FNV-1a). */
export const hash = (t) => { let h = 2166136261; for (const c of String(t)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Reparto de 1200 pedidos en `TROZOS` trozos, por ciudad (rangos) o por hash del id. Devuelve, por trozo, cuántos pedidos y de qué ciudades. */
export function trocear(clave) {
  const trozos = Array.from({ length: TROZOS }, () => ({ n: 0, ciudades: new Set() }));
  let id = 1;
  CIUDADES.forEach(([c, p], ci) => {
    for (let k = 0; k < p * 12; k++, id++) {
      const t = clave === 'ciudad' ? ci : hash(`P-${id}`) % TROZOS;
      trozos[t].n++; trozos[t].ciudades.add(c);
    }
  });
  return trozos;
}
/** Nodos que guardan cada trozo: el trozo t va al nodo t % nodos y sus réplicas a los siguientes. */
export function colocar(nodos, replicas) {
  return Array.from({ length: TROZOS }, (_, t) => Array.from({ length: Math.min(replicas, nodos) }, (_, r) => (t + r) % nodos));
}

registerTopic({
  id: 'nosql',
  simTab: 'Trozos y copias',
  simTitle: 'Sharding y réplicas: repartir datos y sobrevivir a caídas',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { nodos: 3, replicas: 2, clave: 'hash', caidos: new Set() };
    const row = SIM.row(el);
    SIM.select(row, 'Nodos', [['3', '3 nodos'], ['2', '2 nodos'], ['6', '6 nodos']], (v) => { S.nodos = Number(v); S.caidos = new Set([...S.caidos].filter((n) => n < v)); pintar(); });
    SIM.slider(row, { label: 'Copias de cada trozo (como mucho, una por nodo)', min: 1, max: 3, step: 1, value: S.replicas }, (v) => { S.replicas = v; pintar(); });
    SIM.select(row, 'Clave de reparto', [['hash', 'Hash del id del pedido'], ['ciudad', 'Ciudad (un trozo por ciudad)']], (v) => { S.clave = v; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Levantar todos los nodos', () => { S.caidos.clear(); pintar(); });
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Nodos del clúster con los trozos que guarda cada uno');
    cv.cv.style.cursor = 'pointer';
    const ancho = (w) => (w - 20) / S.nodos;
    cv.cv.addEventListener('click', (e) => {
      const [x] = cv.pos(e), n = Math.floor((x - 10) / ancho(cv.w));
      if (n >= 0 && n < S.nodos) { S.caidos.has(n) ? S.caidos.delete(n) : S.caidos.add(n); pintar(); }
    });
    const ro = SIM.readout(el);
    const nota = SIM.note(el, '');
    function estado() {
      const tr = trocear(S.clave), col = colocar(S.nodos, S.replicas);
      const vivo = col.map((ns) => ns.some((n) => !S.caidos.has(n)));
      const total = tr.reduce((s, t) => s + t.n, 0), disp = tr.reduce((s, t, i) => s + (vivo[i] ? t.n : 0), 0);
      const porNodo = Array.from({ length: S.nodos }, (_, n) => col.reduce((s, ns, t) => s + (ns[0] === n ? tr[t].n : 0), 0));
      const trozosVal = tr.map((t, i) => (t.ciudades.has('Valencia') ? i : -1)).filter((i) => i >= 0);
      return { tr, col, vivo, total, disp, porNodo, trozosVal };
    }
    function pintar() {
      const e = estado();
      const max = Math.max(...e.porNodo), min = Math.min(...e.porNodo);
      ro.innerHTML = `<span>Pedidos disponibles <b data-disp style="color:${e.disp < e.total ? C.bad : C.good}">${pct((100 * e.disp) / e.total)}</b></span><span>Trozos que mira «pedidos de Valencia» <b data-val>${e.trozosVal.length} de ${TROZOS}</b></span><span>Pedidos de los que es primario: el que más / el que menos <b data-carga>${max} / ${min}</b></span>`;
      const perdidos = e.vivo.filter((v) => !v).length;
      const tope = S.replicas > S.nodos ? ` Con ${S.nodos} nodos no caben ${S.replicas} copias distintas: se guardan ${S.nodos}.` : '';
      nota.innerHTML = `Pulsa un nodo para tirarlo (o levantarlo).${tope} ${perdidos ? `<b>${perdidos} trozo${perdidos > 1 ? 's' : ''} sin ninguna copia viva</b>: sus pedidos no se pueden leer. Con más copias por trozo, hacen falta más caídas para perder datos.` : S.caidos.size ? 'Aunque hay nodos caídos, cada trozo tiene al menos una copia viva: el sistema sigue respondiendo.' : 'Cada trozo vive en tantos nodos como copias hayas elegido.'} ${S.clave === 'ciudad' ? 'Con un trozo por ciudad, buscar los pedidos de Valencia toca un solo trozo, pero ese trozo es enorme (el 40 % de los pedidos) y su nodo trabaja mucho más que los demás.' : 'Con el hash, los trozos quedan casi iguales y la carga se reparte, pero una consulta por ciudad tiene que preguntar a todos los trozos y juntar las respuestas.'}`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const e = estado(), aw = ancho(w), maxN = Math.max(...e.tr.map((t) => t.n));
      ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      for (let n = 0; n < S.nodos; n++) {
        const x = 10 + n * aw, caido = S.caidos.has(n);
        ctx.fillStyle = caido ? C.mist : C.bg; ctx.fillRect(x + 4, 6, aw - 8, h - 12);
        ctx.strokeStyle = caido ? C.bad : C.line; ctx.lineWidth = caido ? 2 : 1; ctx.strokeRect(x + 4, 6, aw - 8, h - 12);
        ctx.fillStyle = caido ? C.bad : C.muted; ctx.fillText(caido ? `Nodo ${n + 1} · caído` : `Nodo ${n + 1}`, x + aw / 2, 20);
        const mios = e.col.map((ns, t) => (ns.includes(n) ? t : -1)).filter((t) => t >= 0);
        const slot = Math.min(34, (h - 48) / Math.max(mios.length, 1));
        mios.forEach((t, k) => {
          const y = 34 + k * slot, primario = e.col[t][0] === n, bw = (aw - 24) * (0.25 + (0.75 * e.tr[t].n) / maxN);
          ctx.globalAlpha = caido ? 0.3 : primario ? 1 : 0.55;
          ctx.fillStyle = C.cls[t % 5]; ctx.fillRect(x + 12, y, bw, slot - 6);
          ctx.globalAlpha = 1;
          ctx.fillStyle = C.ink; ctx.textAlign = 'left';
          ctx.fillText(`T${t + 1}${primario ? '' : ' (copia)'} · ${e.tr[t].n}`, x + 16, y + (slot - 6) / 2);
          ctx.textAlign = 'center';
        });
      }
    }
    pintar();
  },
});

// ---------- 2. El teorema CAP en una partición ----------

/**
 * Dos lados de un clúster con una copia del stock cada uno. Con la red cortada:
 * CP: el lado sin mayoría (B) rechaza operaciones; AP: los dos responden y las copias se separan.
 * Al reconectar en AP se juntan las ventas de los dos lados, y el stock puede quedar negativo (sobreventa).
 */
export function cap(modo, acciones, inicial = 3) {
  let a = inicial, b = inicial, red = true, ventas = 0;
  const log = [];
  for (const acc of acciones) {
    if (acc === 'cortar') { red = false; log.push('Se corta la red entre A y B.'); continue; }
    if (acc === 'unir') {
      red = true;
      const m = inicial - ventas;
      if (a === m && b === m) log.push('Vuelve la red: las copias coinciden.');
      else if (modo === 'CP') { log.push(`Vuelve la red: B se pone al día copiando de A (stock = ${m}).`); a = b = m; }
      else { log.push(`Vuelve la red: las copias no coinciden (A=${a}, B=${b}). Se reconcilian juntando las ventas de los dos lados: stock = ${m}${m < 0 ? ', <b>negativo: se vendió lo que no había</b>' : ''}.`); a = b = m; }
      continue;
    }
    const [op, lado] = acc.split('-');
    if (!red && modo === 'CP' && lado === 'B') { log.push(`${op === 'vender' ? 'Venta' : 'Lectura'} en B: <b>rechazada</b>, B no tiene mayoría y espera a la red.`); continue; }
    if (op === 'leer') { log.push(`Lectura en ${lado}: stock = ${lado === 'A' ? a : b}.`); continue; }
    const v = lado === 'A' ? a : b;
    if (v <= 0) { log.push(`Venta en ${lado}: sin stock, no se vende.`); continue; }
    ventas++;
    if (lado === 'A') a--; else b--;
    if (red) { a = b = Math.min(a, b); log.push(`Venta en ${lado}: stock ${v} → ${v - 1}, copiado a los dos lados.`); }
    else log.push(`Venta en ${lado}: stock ${v} → ${v - 1} solo en ${lado}.`);
  }
  return { a, b, red, ventas, log, sobreventa: Math.max(0, ventas - inicial) };
}

addSims('nosql', [{
  tab: 'CAP',
  title: 'Se corta la red: ¿consistencia o disponibilidad?',
  init(el, SIM) {
    const C = SIM.col();
    const S = { modo: 'CP', acciones: [] };
    const row = SIM.row(el);
    SIM.select(row, 'El sistema prioriza', [['CP', 'Consistencia (CP)'], ['AP', 'Disponibilidad (AP)']], (v) => { S.modo = v; pintar(); });
    SIM.button(row, 'Empezar de nuevo', () => { S.acciones = []; pintar(); });
    const row2 = SIM.row(el);
    const btnRed = SIM.button(row2, 'Cortar la red', () => { S.acciones.push(cap(S.modo, S.acciones).red ? 'cortar' : 'unir'); pintar(); }, 'sig');
    SIM.button(row2, 'Vender 1 en A', () => { S.acciones.push('vender-A'); pintar(); });
    SIM.button(row2, 'Vender 1 en B', () => { S.acciones.push('vender-B'); pintar(); });
    SIM.button(row2, 'Leer en A', () => { S.acciones.push('leer-A'); pintar(); });
    SIM.button(row2, 'Leer en B', () => { S.acciones.push('leer-B'); pintar(); });
    const cv = SIM.canvas(el, 0.26, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Dos grupos de nodos con su copia del stock y el enlace de red entre ellos');
    const ro = SIM.readout(el);
    const log = document.createElement('div'); log.className = 'ei-scroll'; el.appendChild(log);
    const nota = SIM.note(el, '');
    function pintar() {
      const r = cap(S.modo, S.acciones);
      btnRed.textContent = r.red ? 'Cortar la red' : 'Restablecer la red';
      ro.innerHTML = `<span>Stock en A <b data-a>${r.a}</b></span><span>Stock en B <b data-b>${r.b}</b></span><span>Unidades vendidas <b data-ventas style="color:${r.sobreventa ? C.bad : C.ink}">${r.ventas}</b> de 3${r.sobreventa ? ` · <b style="color:${C.bad}">${r.sobreventa} vendida${r.sobreventa > 1 ? 's' : ''} sin existir</b>` : ''}</span>`;
      log.innerHTML = r.log.length ? `<ol>${r.log.map((l) => `<li>${l}</li>`).join('')}</ol>` : '<p class="note">Quedan 3 unidades de un producto, con una copia del stock en cada lado del clúster (A tiene la mayoría de los nodos). Prueba a cortar la red y vender en los dos lados.</p>';
      nota.innerHTML = S.modo === 'CP'
        ? 'En <b>CP</b>, con la red cortada el lado B (en minoría) deja de atender: el cliente que pregunta allí recibe un error o espera. A cambio, nunca se ve ni se vende un stock que no es el real. MongoDB, con su configuración por defecto, se comporta así: solo el lado con mayoría tiene primario.'
        : 'En <b>AP</b>, los dos lados siguen atendiendo con la red cortada, cada uno con su copia. Nadie recibe un error, pero las copias se separan: si se vende en los dos lados, se puede vender más de lo que había, y al volver la red hay que reconciliar. Aquí se reconcilia de la mejor forma posible, sumando las ventas de los dos lados. Cassandra, por defecto, haría algo más simple: quedarse con la escritura más reciente, que borra las ventas del otro lado como si no hubieran ocurrido.';
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const r = cap(S.modo, S.acciones);
      const caja = (x, nombre, valor, nodos, apagado) => {
        ctx.fillStyle = C.bg; ctx.fillRect(x, 8, w * 0.3, h - 16);
        ctx.strokeStyle = apagado ? C.bad : C.line; ctx.lineWidth = apagado ? 2 : 1; ctx.strokeRect(x, 8, w * 0.3, h - 16);
        ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(`${nombre} · ${nodos}`, x + w * 0.15, 16);
        ctx.fillStyle = apagado ? C.bad : C.ink; ctx.font = '600 28px system-ui, sans-serif'; ctx.textBaseline = 'middle';
        ctx.fillText(String(valor), x + w * 0.15, h / 2 + 8);
        if (apagado) { ctx.font = '12px system-ui, sans-serif'; ctx.fillText('no atiende', x + w * 0.15, h - 24); }
      };
      caja(w * 0.05, 'Lado A', r.a, '2 nodos', false);
      caja(w * 0.65, 'Lado B', r.b, '1 nodo', !r.red && S.modo === 'CP');
      ctx.strokeStyle = r.red ? C.good : C.bad; ctx.lineWidth = 3; ctx.setLineDash(r.red ? [] : [6, 6]);
      ctx.beginPath(); ctx.moveTo(w * 0.35, h / 2); ctx.lineTo(w * 0.65, h / 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = r.red ? C.good : C.bad; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(r.red ? 'red conectada' : 'red cortada (partición)', w / 2, h / 2 - 6);
    }
    pintar();
  },
}]);

// ---------- 3. Dónde guardar ----------

/** Recomendación a partir de las tres preguntas de la guía. */
export function recomendar({ estructura, quien, crece, desfase }) {
  if (quien === 'nadie') return { sitio: 'Data lake (almacenamiento de objetos)', por: 'Nadie lo consulta todavía: se guarda en bruto, barato y en cualquier formato, por si acaso.' };
  if (quien === 'informe') return { sitio: estructura === 'fija' ? 'Data warehouse' : 'Data lake o lakehouse', por: estructura === 'fija' ? 'Lo leen informes y análisis sin prisa, con datos limpios y estructurados: es lo que hace un data warehouse.' : 'Se analiza sin prisa, pero la estructura cambia: un data lake (o un lakehouse, que le añade tablas con transacciones) lo admite sin forzar un esquema.' };
  // base operacional para una app
  if (crece === 'poco') {
    if (estructura === 'cambia') return { sitio: 'Documental, o relacional con una columna JSON', por: 'Crece poco, así que una máquina basta, pero los registros no tienen todos los mismos campos: una base documental, o una relacional que guarde la parte variable en una columna JSON.' };
    return { sitio: 'Base relacional', por: desfase === 'no' ? 'Estructura fija, crece poco y no admite desfases: una base relacional con transacciones ACID (saldos, facturación).' : 'Estructura fija y crece poco: una base relacional en una máquina basta y es lo más conocido.' };
  }
  if (desfase === 'no') return { sitio: 'NoSQL con consistencia fuerte, o relacional distribuida', por: 'Mucho volumen y ninguna tolerancia al dato viejo: se consigue, pero cada escritura tiene que esperar a sus copias. Un NoSQL ajustado para esperar a la mayoría, o una relacional que se reparta en varias máquinas.' };
  if (estructura === 'cambia') return { sitio: 'NoSQL documental distribuido', por: 'Una app que pide respuesta en milisegundos, datos que crecen mucho, un desfase breve que no hace daño y registros con campos distintos: un documental repartido en nodos.' };
  return { sitio: 'NoSQL distribuido (clave-valor o columna ancha)', por: 'Una app que pide respuesta en milisegundos, datos que crecen mucho y un desfase breve que no hace daño, con una estructura simple y fija: un NoSQL repartido en nodos, como una clave-valor o una de columna ancha.' };
}

addSims('nosql', [{
  tab: 'Dónde guardar',
  title: 'Tres preguntas para decidir dónde vive un dato',
  init(el, SIM) {
    const C = SIM.col();
    const S = { caso: 'pedidos', estructura: 'cambia', quien: 'app', crece: 'mucho', desfase: 'si' };
    const CASOS = {
      pedidos: ['Los pedidos de FL Logistics (los de frío llevan temperatura)', { estructura: 'cambia', quien: 'app', crece: 'mucho', desfase: 'si' }],
      saldos: ['Los saldos de las cuentas de un banco', { estructura: 'fija', quien: 'app', crece: 'poco', desfase: 'no' }],
      ventas: ['Las ventas de los últimos cinco años, para el informe trimestral', { estructura: 'fija', quien: 'informe', crece: 'mucho', desfase: 'si' }],
      fotos: ['Fotos de albaranes que quizá se analicen algún día', { estructura: 'cambia', quien: 'nadie', crece: 'mucho', desfase: 'si' }],
      megusta: ['Los «me gusta» de una red social', { estructura: 'fija', quien: 'app', crece: 'mucho', desfase: 'si' }],
    };
    const row = SIM.row(el);
    const sCaso = SIM.select(row, 'Caso', [...Object.entries(CASOS).map(([k, [t]]) => [k, t]), ['libre', 'Responder yo las preguntas']], (v) => { S.caso = v; if (v !== 'libre') Object.assign(S, CASOS[v][1]); sync(); pintar(); });
    const row2 = SIM.row(el);
    const sel = {
      estructura: SIM.select(row2, '¿Cómo de fija es la estructura?', [['fija', 'Fija: siempre las mismas columnas'], ['cambia', 'Cambia, o sin esquema previo']], (v) => cambiar('estructura', v)),
      quien: SIM.select(row2, '¿Quién lo consulta y con qué prisa?', [['app', 'Una app, en milisegundos'], ['informe', 'Informes y análisis, sin prisa'], ['nadie', 'Nadie aún: en bruto, por si acaso']], (v) => cambiar('quien', v)),
    };
    const row3 = SIM.row(el);
    sel.crece = SIM.select(row3, '¿Cuánto va a crecer?', [['poco', 'Poco'], ['mucho', 'Mucho']], (v) => cambiar('crece', v));
    sel.desfase = SIM.select(row3, '¿Se admite un dato desfasado un momento?', [['si', 'Sí, unos segundos no importan'], ['no', 'No, nunca']], (v) => cambiar('desfase', v));
    function cambiar(k, v) { S[k] = v; S.caso = 'libre'; sCaso.value = 'libre'; pintar(); }
    function sync() { for (const k of Object.keys(sel)) sel[k].value = S[k]; }
    const SITIOS = [
      ['lake', 'Data lake (objetos)', 'En bruto, barato, cualquier formato'],
      ['dw', 'Data warehouse', 'Limpio y estructurado, para informes'],
      ['rel', 'Base relacional', 'Esquema fijo, ACID, una máquina'],
      ['nosql', 'NoSQL distribuido', 'Esquema flexible, muchos nodos, milisegundos'],
    ];
    const tabla = document.createElement('table'); tabla.className = 'ei-sitios';
    tabla.innerHTML = `<thead><tr><th>Destino</th><th>Para qué es bueno</th></tr></thead><tbody>${SITIOS.map(([k, n, d]) => `<tr data-k="${k}"><td>${n}</td><td>${d}</td></tr>`).join('')}</tbody>`;
    const caja = document.createElement('div'); caja.className = 'ei-scroll'; caja.appendChild(tabla); el.appendChild(caja);
    const ro = SIM.readout(el);
    const nota = SIM.note(el, '');
    SIM.note(el, 'Sirve para orientarse, no es una receta que dé la respuesta: en la realidad casi todas las empresas combinan varios sistemas, cada uno para un tipo de dato.');
    function pintar() {
      const r = recomendar(S);
      ro.innerHTML = `<span>Encaja mejor <b data-sitio style="color:${C.acc}">${r.sitio}</b></span>`;
      nota.innerHTML = r.por;
      const marcados = /lake/i.test(r.sitio) ? ['lake'] : r.sitio === 'Data warehouse' ? ['dw'] : r.sitio === 'Base relacional' ? ['rel'] : /relacional/.test(r.sitio) ? ['nosql', 'rel'] : ['nosql'];
      for (const tr of tabla.querySelectorAll('tbody tr')) {
        const si = marcados.includes(tr.dataset.k);
        tr.style.background = si ? C.mist : ''; tr.style.fontWeight = si ? '600' : '';
        tr.firstElementChild.style.boxShadow = si ? `inset 4px 0 0 ${C.acc}` : '';
      }
      const op = S.quien !== 'app';
      sel.crece.closest('.ctrl').style.opacity = op ? 0.45 : 1; sel.desfase.closest('.ctrl').style.opacity = op ? 0.45 : 1;
    }
    sync(); pintar();
  },
}]);

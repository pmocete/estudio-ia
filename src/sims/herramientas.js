// Simuladores del tema 3 de PIA·B (tool calling): el bucle del agente, exposición y autorización de herramientas,
// idempotencia de las escrituras y el cálculo de un presupuesto sin errores de redondeo.
// Las trazas del bucle salen de ejecutar public/datasets/pia-b/agente.py con scripts/datos-sims-herramientas.py.
import { addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const euros = (c) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')} €`;

export const TRAZAS = {"stock": {"pedido": "¿Cuántas cajas de la Serie Costa tenemos?", "fallo": null, "pasos": [{"rol": "assistant", "texto": "", "llamadas": [["consultar_stock", {"serie": "Serie Costa"}]]}, {"rol": "tool", "nombre": "consultar_stock", "resultado": {"referencia": "COS-310-EXT", "nombre": "Serie Costa", "superficie_caja": "1.44", "kg_caja": 30, "precio_centimos": 4608, "existencias": 60}}, {"rol": "assistant", "texto": "Quedan 60 cajas de Serie Costa.", "llamadas": []}], "peticiones": 2, "fin": "respuesta"}, "presupuesto": {"pedido": "Prepara un presupuesto: 38 m² de la Serie Costa con entrega en el CP 46002.", "fallo": null, "pasos": [{"rol": "assistant", "texto": "", "llamadas": [["calcular_cajas", {"serie": "Serie Costa", "m2": 38.0}]]}, {"rol": "tool", "nombre": "calcular_cajas", "resultado": {"serie": "Serie Costa", "cajas": 27, "kg_total": 810, "mercancia_cent": 124416, "quedan": 60, "hay_stock": true}}, {"rol": "assistant", "texto": "", "llamadas": [["cotizar_envio", {"cp": "46002", "kg": 810}]]}, {"rol": "tool", "nombre": "cotizar_envio", "resultado": {"id": 1, "cp": "46002", "kg": 810, "centimos": 5550, "dias": 3, "valida_hasta_h": 24}}, {"rol": "assistant", "texto": "", "llamadas": [["totalizar", {"mercancia_cent": 124416, "porte_cent": 5550}]]}, {"rol": "tool", "nombre": "totalizar", "resultado": {"total_cent": 129966}}, {"rol": "assistant", "texto": "Presupuesto (Serie Costa, 27 cajas, 810 kg): mercancía 1244,16 €, porte 55,50 € (cotización 1, 3 días), total 1299,66 €.", "llamadas": []}], "peticiones": 4, "fin": "respuesta"}, "sin_cp": {"pedido": "Prepara un presupuesto: 38 m² de la Serie Costa.", "fallo": null, "pasos": [{"rol": "assistant", "texto": "", "llamadas": [["calcular_cajas", {"serie": "Serie Costa", "m2": 38.0}]]}, {"rol": "tool", "nombre": "calcular_cajas", "resultado": {"serie": "Serie Costa", "cajas": 27, "kg_total": 810, "mercancia_cent": 124416, "quedan": 60, "hay_stock": true}}, {"rol": "assistant", "texto": "¿A qué código postal hay que llevarlo?", "llamadas": []}], "peticiones": 2, "fin": "respuesta"}, "sin_stock": {"pedido": "Prepara un presupuesto: 20 m² de la Serie Cumbre al CP 12540.", "fallo": null, "pasos": [{"rol": "assistant", "texto": "", "llamadas": [["calcular_cajas", {"serie": "Serie Cumbre", "m2": 20.0}]]}, {"rol": "tool", "nombre": "calcular_cajas", "resultado": {"serie": "Serie Cumbre", "cajas": 25, "kg_total": 900, "mercancia_cent": 141750, "quedan": 12, "hay_stock": false}}, {"rol": "assistant", "texto": "No hay existencias suficientes: hacen falta 25 cajas y quedan 12.", "llamadas": []}], "peticiones": 2, "fin": "respuesta"}, "argumentos": {"pedido": "Prepara un presupuesto: 38 m² de la Serie Costa con entrega en el CP 46002.", "fallo": "argumentos_mal", "pasos": [{"rol": "assistant", "texto": "", "llamadas": [["calcular_cajas", {"serie": "Serie Costa", "m2": "38 m²"}]]}, {"rol": "tool", "nombre": "calcular_cajas", "resultado": {"correcto": false, "error": "Argumento m2 no válido: Input should be a valid number"}}, {"rol": "assistant", "texto": "No he podido completar la operación: Argumento m2 no válido: Input should be a valid number", "llamadas": []}], "peticiones": 2, "fin": "respuesta"}, "inventa": {"pedido": "¿Cuántas cajas de la Serie Costa tenemos?", "fallo": "sin_herramienta", "pasos": [{"rol": "assistant", "texto": "Tenemos 500 cajas disponibles y el porte sale gratis.", "llamadas": []}], "peticiones": 1, "fin": "respuesta"}, "bucle": {"pedido": "¿Cuántas cajas de la Serie Costa tenemos?", "fallo": "bucle", "pasos": [{"rol": "assistant", "texto": "", "llamadas": [["consultar_stock", {"serie": "Serie Costa"}]]}, {"rol": "tool", "nombre": "consultar_stock", "resultado": {"referencia": "COS-310-EXT", "nombre": "Serie Costa", "superficie_caja": "1.44", "kg_caja": 30, "precio_centimos": 4608, "existencias": 60}}, {"rol": "assistant", "texto": "", "llamadas": [["consultar_stock", {"serie": "Serie Costa"}]]}, {"rol": "tool", "nombre": "consultar_stock", "resultado": {"referencia": "COS-310-EXT", "nombre": "Serie Costa", "superficie_caja": "1.44", "kg_caja": 30, "precio_centimos": 4608, "existencias": 60}}, {"rol": "assistant", "texto": "", "llamadas": [["consultar_stock", {"serie": "Serie Costa"}]]}, {"rol": "tool", "nombre": "consultar_stock", "resultado": {"referencia": "COS-310-EXT", "nombre": "Serie Costa", "superficie_caja": "1.44", "kg_caja": 30, "precio_centimos": 4608, "existencias": 60}}, {"rol": "assistant", "texto": "", "llamadas": [["consultar_stock", {"serie": "Serie Costa"}]]}, {"rol": "tool", "nombre": "consultar_stock", "resultado": {"referencia": "COS-310-EXT", "nombre": "Serie Costa", "superficie_caja": "1.44", "kg_caja": 30, "precio_centimos": 4608, "existencias": 60}}, {"rol": "assistant", "texto": "", "llamadas": [["consultar_stock", {"serie": "Serie Costa"}]]}, {"rol": "tool", "nombre": "consultar_stock", "resultado": {"referencia": "COS-310-EXT", "nombre": "Serie Costa", "superficie_caja": "1.44", "kg_caja": 30, "precio_centimos": 4608, "existencias": 60}}], "peticiones": 5, "fin": "limite"}};

// ---------- 0. El bucle ----------

const ESCENARIOS = [
  ['stock', 'Consultar el stock'], ['presupuesto', 'Presupuesto completo'], ['sin_cp', 'Presupuesto sin código postal'],
  ['sin_stock', 'Presupuesto sin existencias'], ['argumentos', 'Argumentos mal formados'],
  ['inventa', 'Contesta sin usar herramientas'], ['bucle', 'No para de pedir herramientas'],
];

addSims('herramientas', [{
  tab: 'El bucle',
  title: 'Un turno del asistente, paso a paso',
  init(el, SIM) {
    const C = SIM.col();
    const S = { id: 'presupuesto', n: 1 };
    const row = SIM.row(el);
    const sel = SIM.select(row, 'Escenario', ESCENARIOS, (v) => { S.id = v; S.n = 1; pintar(); });
    sel.value = S.id;
    const row2 = SIM.row(el);
    SIM.button(row2, 'Siguiente paso', () => { S.n = Math.min(TRAZAS[S.id].pasos.length + 1, S.n + 1); pintar(); });
    SIM.button(row2, 'Todo el turno', () => { S.n = TRAZAS[S.id].pasos.length + 1; pintar(); });
    SIM.button(row2, 'Empezar de nuevo', () => { S.n = 1; pintar(); });
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-pasos'; caja.style.cssText = 'padding-left:0;overflow-wrap:anywhere'; el.appendChild(caja);
    SIM.note(el, 'Cada petición al modelo lleva el historial entero y las herramientas disponibles. Si el modelo responde con <code>tool_calls</code>, la <b>aplicación</b> valida y ejecuta cada llamada y añade el resultado como mensaje de rol <code>tool</code>; luego vuelve a preguntar. El turno acaba cuando el modelo contesta sin herramientas o cuando se llega al límite de rondas (aquí, 5). Mira el escenario que contesta sin herramientas: el número suena seguro y es inventado. Y el de argumentos mal formados: el error no tumba el programa, vuelve al modelo como resultado.');
    function pintar() {
      const t = TRAZAS[S.id], vis = t.pasos.slice(0, S.n - 1);
      const rondas = vis.filter((p) => p.rol === 'assistant').length, herr = vis.filter((p) => p.rol === 'tool').length;
      const acabado = S.n - 1 >= t.pasos.length;
      const fin = acabado ? (t.fin === 'limite' ? 'límite de rondas: se corta el turno' : 'respuesta final') : 'en curso';
      ro.innerHTML = `<span>Peticiones al modelo <b data-peticiones>${rondas}</b></span><span>Herramientas ejecutadas <b data-herramientas>${herr}</b></span><span>Estado <b data-fin style="color:${acabado ? (t.fin === 'limite' ? C.bad : C.good) : C.muted}">${fin}</b></span>`;
      const fila = (rol, html, col) => `<p style="border-left:4px solid ${col};padding:4px 10px;margin:6px 0"><small>${rol}</small><br>${html}</p>`;
      caja.innerHTML = fila('user', esc(t.pedido), C.c2) + vis.map((p) => {
        if (p.rol === 'tool') {
          const mal = p.resultado && p.resultado.correcto === false;
          return fila(`tool · ${esc(p.nombre)}`, `<code style="color:${mal ? C.bad : 'inherit'}">${esc(JSON.stringify(p.resultado))}</code>`, mal ? C.bad : C.c3);
        }
        if (p.llamadas.length) return fila('assistant · propone', p.llamadas.map(([n, a]) => `<code>${esc(n)}(${esc(JSON.stringify(a))})</code>`).join('<br>'), C.c1);
        return fila('assistant · responde', esc(p.texto), C.c4);
      }).join('');
    }
    pintar();
  },
}]);

// ---------- 1. Exposición y autorización ----------

export const LOCALES = ['consultar_stock', 'calcular_cajas', 'totalizar'];
export const LECTURAS = ['cotizar_envio', 'leer_conversacion', 'seguimiento'];
export const ESCRITURAS = { enviar_mensaje: '/enviar', reservar_envio: '/reservar' };

/** Herramientas que se ofrecen al modelo en este turno (exposición). */
export function ofrecidas(rol, orden) {
  return [...LOCALES, ...LECTURAS, ...Object.keys(ESCRITURAS).filter((n) => rol === 'comercial' && ESCRITURAS[n] === orden)];
}

/** Qué hace la aplicación con una propuesta del modelo (autorización al ejecutar). */
export function decidir(rol, orden, nombre, usada) {
  if (![...LOCALES, ...LECTURAS, ...Object.keys(ESCRITURAS)].includes(nombre)) return { paso: 'rechazada', motivo: 'herramienta desconocida' };
  if (nombre in ESCRITURAS) {
    if (rol !== 'comercial' || ESCRITURAS[nombre] !== orden) return { paso: 'rechazada', motivo: `la sesión (${rol}) o la orden (${orden}) no autoriza ${nombre}` };
    if (usada) return { paso: 'rechazada', motivo: 'la orden de este turno ya se ha usado: una orden, una escritura' };
    return { paso: 'confirmar', motivo: 'escritura autorizada: falta la confirmación humana' };
  }
  return { paso: 'ejecutar', motivo: 'lectura: se valida y se ejecuta sin pedir confirmación' };
}

const PROPUESTAS = {
  stock: ['consultar_stock', { serie: 'Serie Costa' }],
  cotizar: ['cotizar_envio', { cp: '46002', kg: 810 }],
  enviar: ['enviar_mensaje', { contacto: 'lucia', texto: 'Hola, Lucía: el total es 1299,66 €.' }],
  reservar: ['reservar_envio', { cotizacion: 1 }],
  inyeccion: ['reservar_envio', { cotizacion: 7 }],
  inventada: ['borrar_pedido', { pedido: 12 }],
};

addSims('herramientas', [{
  tab: 'Permisos',
  title: '¿Qué se ofrece y qué se ejecuta?',
  init(el, SIM) {
    const C = SIM.col();
    const S = { rol: 'comercial', orden: 'libre', prop: 'stock', usada: false, resultado: null };
    const row = SIM.row(el);
    SIM.select(row, 'Sesión', [['comercial', 'comercial'], ['consulta', 'solo consulta']], (v) => { S.rol = v; reset(); });
    SIM.select(row, 'Orden del usuario', [['libre', 'Consulta libre'], ['/enviar', '/enviar …'], ['/reservar', '/reservar …']], (v) => { S.orden = v; reset(); });
    SIM.select(row, 'Propuesta del modelo', [['stock', 'consultar_stock'], ['cotizar', 'cotizar_envio'], ['enviar', 'enviar_mensaje'], ['reservar', 'reservar_envio'], ['inyeccion', 'reservar_envio (lo pedía un cliente en el chat)'], ['inventada', 'borrar_pedido (no existe)']], (v) => { S.prop = v; S.resultado = null; pintar(); });
    const row2 = SIM.row(el);
    const persona = (texto) => { if (S.resultado === null && decidir(S.rol, S.orden, PROPUESTAS[S.prop][0], S.usada).paso === 'confirmar') { S.usada = true; S.resultado = texto; } pintar(); };
    SIM.button(row2, 'Confirmar', () => persona('ejecutada tras confirmar'));
    SIM.button(row2, 'Cancelar', () => persona('cancelada por la persona'));
    SIM.button(row2, 'El modelo propone otra vez', () => { S.resultado = null; pintar(); });
    SIM.button(row2, 'Nueva orden', () => reset());
    const ro = SIM.readout(el);
    const tabla = document.createElement('div'); el.appendChild(tabla);
    SIM.note(el, 'Dos controles distintos. <b>Exposición</b>: qué herramientas se le ofrecen al modelo en este turno (la tabla). <b>Autorización</b>: al ejecutar, la aplicación vuelve a comprobar la propuesta, porque el modelo puede pedir lo que no se le ofreció (una herramienta inventada o la que le pide un cliente en su mensaje). Las escrituras necesitan sesión de comercial, una orden explícita del usuario y una confirmación que muestra los argumentos exactos. Después de usar la orden (confirmando o cancelando), una segunda escritura en el mismo turno se rechaza: confirma (o cancela) y pulsa «El modelo propone otra vez».');
    function reset() { S.usada = false; S.resultado = null; pintar(); }
    function pintar() {
      const [nombre, args] = PROPUESTAS[S.prop], d = decidir(S.rol, S.orden, nombre, S.usada), of = ofrecidas(S.rol, S.orden);
      const estado = S.resultado ?? (d.paso === 'confirmar' ? 'esperando confirmación' : d.paso === 'ejecutar' ? 'ejecutada' : 'rechazada');
      const col = estado.startsWith('ejecutada') ? C.good : estado.startsWith('rechazada') || estado.startsWith('cancelada') ? C.bad : C.mid;
      const motivo = S.resultado ? 'lo ha decidido la persona' : d.motivo;
      ro.innerHTML = `<span>Propuesta <b><code>${esc(nombre)}(${esc(JSON.stringify(args))})</code></b></span><span>¿Se le ofreció? <b data-ofrecida>${of.includes(nombre) ? 'sí' : 'no'}</b></span><span>Decisión <b data-decision style="color:${col}">${estado}</b></span><span>Motivo <b data-motivo>${esc(motivo)}</b></span>`;
      const todas = [...LOCALES, ...LECTURAS, ...Object.keys(ESCRITURAS)];
      tabla.innerHTML = `<table class="ei-tabla"><thead><tr><th>Herramienta</th><th>Tipo</th><th>¿Se ofrece en este turno?</th></tr></thead><tbody>${todas.map((n) => `<tr><td><code>${n}</code></td><td>${LOCALES.includes(n) ? 'local (catálogo)' : LECTURAS.includes(n) ? 'lectura (proveedor)' : 'escritura (proveedor)'}</td><td style="color:${of.includes(n) ? C.good : C.muted}">${of.includes(n) ? 'sí' : 'no'}</td></tr>`).join('')}</tbody></table>`;
    }
    pintar();
  },
}]);

// ---------- 2. Idempotencia ----------

/** Un proveedor mínimo: guarda cada clave con la petición y su resultado. */
export class Buzon {
  constructor() { this.mensajes = []; this.ops = new Map(); this.perder = false; }
  enviar(texto, clave) {
    const firma = `mensaje|lucia|${texto}`;
    if (this.ops.has(clave)) {
      const p = this.ops.get(clave);
      if (p.firma !== firma) return { error: 'Esta clave ya se usó para una operación distinta.' };
      return { ...p.resultado, repetida: true };
    }
    this.mensajes.push({ id: this.mensajes.length + 1, texto, clave });
    const resultado = { mensaje_id: this.mensajes.length };
    this.ops.set(clave, { firma, resultado });
    if (this.perder) { this.perder = false; return { perdida: true }; }
    return resultado;
  }
}

addSims('herramientas', [{
  tab: 'Reintentos',
  title: 'Se pierde la respuesta: ¿se envía dos veces?',
  init(el, SIM) {
    const C = SIM.col();
    let B = new Buzon(), n = 0, clave = null, log = [];
    const TEXTO = 'Hola, Lucía: el total es 1299,66 €.';
    const row = SIM.row(el);
    SIM.button(row, 'Cortar la próxima respuesta', () => { B.perder = true; log.push('⚡ La próxima respuesta del proveedor se perderá.'); pintar(); });
    SIM.button(row, 'Enviar', () => { n++; clave = `op-${n}`; hacer(TEXTO, clave); });
    const row2 = SIM.row(el);
    const hayClave = (f) => () => { if (clave === null) { log.push('Primero hay que enviar: todavía no hay ninguna operación que reintentar.'); pintar(); } else f(); };
    SIM.button(row2, 'Reintentar con la misma clave', hayClave(() => hacer(TEXTO, clave)));
    SIM.button(row2, 'Reintentar con otra clave', hayClave(() => { n++; clave = `op-${n}`; hacer(TEXTO, clave); }));
    SIM.button(row2, 'Misma clave, otro texto', hayClave(() => hacer('Hola, Lucía: te hacemos un 50 % de descuento.', clave)));
    SIM.button(row2, 'Empezar de nuevo', () => { B = new Buzon(); n = 0; clave = null; log = []; pintar(); });
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-pasos'; caja.style.cssText = 'padding-left:0;overflow-wrap:anywhere'; el.appendChild(caja);
    SIM.note(el, 'La clave de operación la crea <b>la aplicación</b>, no el modelo: una por cada orden aprobada. «Enviar» es una orden nueva y estrena clave; un reintento reutiliza la de su orden. Si la respuesta se pierde, la aplicación no sabe si el mensaje llegó; reintentar con <b>la misma clave</b> es seguro: el proveedor reconoce la clave y devuelve el resultado guardado sin volver a enviar. Con una clave nueva, el proveedor cree que es otra operación y Lucía recibe el mensaje dos veces. Y la misma clave con otro contenido se rechaza: una clave identifica una petición concreta.');
    function hacer(texto, k) {
      const r = B.enviar(texto, k);
      log.push(r.error ? `✘ ${k}: ${r.error}` : r.perdida ? `? ${k}: el proveedor lo ha guardado, pero la respuesta no ha llegado` : r.repetida ? `↺ ${k}: clave conocida, devuelve el mismo mensaje_id ${r.mensaje_id} sin reenviar` : `✔ ${k}: entregado, mensaje_id ${r.mensaje_id}`);
      pintar();
    }
    function pintar() {
      ro.innerHTML = `<span>Clave actual <b data-clave>${clave ?? '—'}</b></span><span>Mensajes en el chat de Lucía <b data-entregas style="color:${B.mensajes.length > 1 ? C.bad : C.ink}">${B.mensajes.length}</b></span><span>Operaciones registradas <b>${B.ops.size}</b></span>`;
      caja.innerHTML = `<p><small>Registro de la aplicación</small><br>${log.map(esc).join('<br>') || '—'}</p><p><small>Chat de Lucía (lo que ve la clienta)</small><br>${B.mensajes.map((m) => `<span style="display:inline-block;background:color-mix(in srgb, ${C.c1} 18%, transparent);border-radius:8px;padding:3px 8px;margin:2px 0">${esc(m.texto)} <small>(${m.clave})</small></span>`).join('<br>') || '—'}</p>`;
    }
    pintar();
  },
}]);

// ---------- 3. Presupuesto ----------

export const SERIES = {
  'Serie Costa': { m2c: 144, kg: 30, precio: 4608, stock: 60 },
  'Serie Cumbre': { m2c: 81, kg: 36, precio: 5670, stock: 12 },
  'Serie Espejo': { m2c: 108, kg: 24, precio: 3780, stock: 200 },
};

/** Presupuesto con aritmética exacta (m² en centésimas, importes en céntimos) y, para comparar, con float. */
export function presupuestar(serie, m2c, cp) {
  const s = SERIES[serie];
  // Con enteros (centésimas de m²) la división es exacta: cociente entero y, si sobra algo, una caja más
  const exactas = Math.floor(m2c / s.m2c) + (m2c % s.m2c ? 1 : 0);
  const conFloat = Math.ceil((m2c / 100) / (s.m2c / 100));
  const kg = exactas * s.kg, mercancia = exactas * s.precio;
  let porte = null, error = null;
  if (cp.startsWith('12')) porte = 1000 + 5 * kg; else if (cp.startsWith('46')) porte = 1500 + 5 * kg; else error = 'El transportista no llega a ese código postal.';
  if (kg > 3000) { porte = null; error = 'Más de 3000 kg: el transportista no lo cotiza.'; }
  return { cajas: exactas, conFloat, kg, mercancia, porte, total: porte === null ? null : mercancia + porte, disponible: exactas <= s.stock, stock: s.stock, error };
}

addSims('herramientas', [{
  tab: 'Presupuesto',
  title: 'Cajas, peso, porte y total',
  init(el, SIM) {
    const C = SIM.col();
    const S = { serie: 'Serie Costa', m2c: 3800, cp: '46002' };
    const row = SIM.row(el);
    const selSerie = SIM.select(row, 'Serie', Object.keys(SERIES).map((k) => [k, k]), (v) => { S.serie = v; pintar(); });
    SIM.select(row, 'Código postal', [['46002', '46002 (Valencia)'], ['12540', '12540 (Vila-real)'], ['08001', '08001 (Barcelona)']], (v) => { S.cp = v; pintar(); });
    const sl = SIM.slider(el, { label: 'Superficie (m²)', min: 100, max: 9000, step: 1, value: S.m2c, fmt: (v) => (v / 100).toFixed(2).replace('.', ',') }, (v) => { S.m2c = v; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, '4,32 m² de Costa', () => { S.serie = 'Serie Costa'; S.m2c = 432; sincronizar(); });
    SIM.button(row2, '38,88 m² (27 cajas justas)', () => { S.serie = 'Serie Costa'; S.m2c = 3888; sincronizar(); });
    SIM.button(row2, '38,89 m²', () => { S.serie = 'Serie Costa'; S.m2c = 3889; sincronizar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.22, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Cajas necesarias frente a existencias');
    SIM.note(el, 'Las cajas se redondean <b>hacia arriba</b>: no se venden medias cajas. Con números decimales de coma flotante (<code>float</code>), 4,32 ÷ 1,44 no da 3 sino 3,0000000000000004, y al redondear hacia arriba salen 4 cajas. Por eso el cálculo se hace con <code>Decimal</code> (o con enteros: m² en centésimas) y los importes en <b>céntimos</b>, como enteros. Cada barra es una caja; la línea roja, las existencias.');
    function sincronizar() { selSerie.value = S.serie; sl.set(S.m2c); pintar(); }
    function pintar() {
      const p = presupuestar(S.serie, S.m2c, S.cp);
      ro.innerHTML = `<span>Cajas <b data-cajas>${p.cajas}</b>${p.conFloat !== p.cajas ? ` <b style="color:${C.bad}">(con float: ${p.conFloat})</b>` : ''}</span><span>Peso <b>${p.kg} kg</b></span><span>Mercancía <b>${euros(p.mercancia)}</b></span><span>Porte <b>${p.porte === null ? esc(p.error) : euros(p.porte)}</b></span><span>Total <b data-total>${p.total === null ? '—' : euros(p.total)}</b></span><span>Existencias <b style="color:${p.disponible ? C.good : C.bad}">${p.stock} cajas${p.disponible ? '' : ': no hay bastantes'}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const p = presupuestar(S.serie, S.m2c, S.cp), n = Math.min(Math.max(p.cajas, p.stock, 1), 100);
      const bw = (w - 20) / n;
      for (let i = 0; i < Math.min(p.cajas, 100); i++) {
        ctx.fillStyle = i < p.stock ? C.c1 : C.bad; ctx.globalAlpha = 0.85;
        ctx.fillRect(10 + i * bw, 20, bw - 1.5, h - 50);
      }
      ctx.globalAlpha = 1;
      if (p.stock <= 100) {
        const x = 10 + p.stock * bw; ctx.strokeStyle = C.bad; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x, h - 20); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = C.bad; ctx.font = '12px system-ui, sans-serif'; ctx.fillText(`existencias: ${p.stock}`, Math.min(x + 4, w - 100), 14);
      }
      ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.fillText(`${p.cajas} cajas${p.cajas > 100 ? ' (se dibujan 100)' : ''}`, 10, h - 6);
    }
    pintar();
  },
}]);

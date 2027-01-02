// Simuladores del tema 1 de PIA·B: la memoria de una conversación, la frontera de validación, la generación
// restringida token a token, el streaming y decidir con un umbral.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- 1. La memoria de la conversación ----------

/** Tokens aproximados de un texto: una cuarta parte de sus caracteres (una aproximación habitual). */
export const tokens = (s) => Math.ceil(s.length / 4);
const SISTEMA = { role: 'system', content: 'Eres el asistente de una fábrica de cerámica. Responde breve.' };
export const TURNOS = [
  'Hola, me llamo Laura García.',
  'Busco pavimento para una terraza de 40 metros cuadrados.',
  '¿Tenéis también piezas para el borde de la piscina?',
  '¿Recuerdas cómo me llamo?',
  '¿Cuántos metros te dije?',
];
/** El «modelo»: solo sabe lo que va en los mensajes que recibe. */
function responder(i, msgs) {
  const todo = msgs.map((m) => m.content).join(' ');
  if (i === 0) return 'Encantado, Laura. ¿En qué te ayudo?';
  if (i === 1) return 'Para exterior, un gres antideslizante. Con un 10 % de margen, unos 44 m².';
  if (i === 2) return 'Sí, hay piezas de borde antideslizantes.';
  if (i === 3) return todo.includes('Laura') ? 'Sí: te llamas Laura García.' : 'No lo sé: en lo que he recibido no aparece tu nombre.';
  return todo.includes('40 metros') ? 'Me dijiste 40 metros cuadrados.' : 'No lo sé: no me ha llegado ese dato.';
}
/** Los mensajes que la aplicación envía en cada petición según cómo guarde el historial. */
export function simularChat(modo, ventana, n) {
  const historial = [], peticiones = [];
  for (let i = 0; i < n; i++) {
    const nuevo = { role: 'user', content: TURNOS[i] };
    let enviados;
    if (modo === 'nada') enviados = [SISTEMA, nuevo];
    else if (modo === 'completo') enviados = [SISTEMA, ...historial, nuevo];
    else {
      let usados = tokens(SISTEMA.content) + tokens(nuevo.content);
      const elegidos = [nuevo];
      for (let k = historial.length - 1; k >= 0; k--) {
        const t = tokens(historial[k].content);
        if (usados + t > ventana) break;
        elegidos.unshift(historial[k]); usados += t;
      }
      enviados = [SISTEMA, ...elegidos];
    }
    const respuesta = responder(i, enviados);
    peticiones.push({ enviados, respuesta, tokens: enviados.reduce((s, m) => s + tokens(m.content), 0) });
    historial.push(nuevo, { role: 'assistant', content: respuesta });
  }
  return peticiones;
}

registerTopic({
  id: 'contratos',
  simTab: 'Memoria',
  simTitle: '¿Quién recuerda la conversación?',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { modo: 'completo', ventana: 50, n: 1 };
    const row = SIM.row(el);
    SIM.select(row, 'La aplicación guarda', [['completo', 'Todo el historial'], ['nada', 'Nada'], ['ventana', 'Una ventana de tokens']], (v) => { S.modo = v; pintar(); });
    SIM.slider(row, { label: 'Ventana (tokens)', min: 30, max: 120, step: 5, value: S.ventana, fmt: (v) => String(v) }, (v) => { S.ventana = v; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Siguiente turno', () => { S.n = Math.min(TURNOS.length, S.n + 1); pintar(); });
    SIM.button(row2, 'Empezar de nuevo', () => { S.n = 1; pintar(); });
    const ro = SIM.readout(el);
    const chat = document.createElement('div'); chat.className = 'ei-salida'; el.appendChild(chat);
    const peticion = document.createElement('pre'); peticion.className = 'ei-codigo'; peticion.style.whiteSpace = 'pre-wrap'; el.appendChild(peticion);
    const cv = SIM.canvas(el, 0.28, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Tokens enviados en cada petición');
    SIM.note(el, 'El «modelo» solo sabe lo que va en la petición que recibe (el recuadro de código). Con <b>todo el historial</b>, cada petición es más larga que la anterior. Sin guardar <b>nada</b>, no puede saber tu nombre. Con una <b>ventana</b>, se conservan las instrucciones y los mensajes más recientes que caben, y lo primero que dijiste es lo primero que se pierde. Los tokens se estiman como caracteres ÷ 4.');
    function pintar() {
      const ps = simularChat(S.modo, S.ventana, S.n), p = ps[S.n - 1];
      chat.innerHTML = `<small>Conversación que ve la persona</small>${ps.map((q, i) => `<div><b>Tú:</b> ${esc(TURNOS[i])}</div><div${i === S.n - 1 ? ' data-respuesta' : ''}><b>Asistente:</b> ${esc(q.respuesta)}</div>`).join('')}`;
      peticion.textContent = `# Petición ${S.n}: lo que recibe el modelo\nmessages = [\n${p.enviados.map((m) => `  {"role": "${m.role}", "content": "${m.content}"},`).join('\n')}\n]`;
      ro.innerHTML = `<span>Turno <b>${S.n}</b> de ${TURNOS.length}</span><span>Mensajes enviados <b data-mensajes>${p.enviados.length}</b></span><span>Tokens de esta petición <b data-tokens>${p.tokens}</b></span><span>Tokens procesados en total <b data-total>${ps.reduce((s, q) => s + q.tokens, 0)}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const todas = simularChat(S.modo, S.ventana, TURNOS.length), max = Math.max(150, ...todas.map((q) => q.tokens));
      const bw = (w - 20) / TURNOS.length, y = (v) => h - 22 - ((h - 40) * v) / max;
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
      todas.forEach((q, i) => {
        const x = 10 + i * bw, activa = i < S.n;
        ctx.globalAlpha = activa ? 0.9 : 0.2; ctx.fillStyle = i === S.n - 1 ? C.c2 : C.c1;
        ctx.fillRect(x + 8, y(q.tokens), bw - 16, h - 22 - y(q.tokens)); ctx.globalAlpha = 1;
        ctx.fillStyle = C.muted; ctx.fillText(`petición ${i + 1}`, x + bw / 2, h - 6);
        if (activa) { ctx.fillStyle = C.ink; ctx.fillText(String(q.tokens), x + bw / 2, y(q.tokens) - 4); }
      });
      if (S.modo === 'ventana') {
        ctx.strokeStyle = C.bad; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(10, y(S.ventana)); ctx.lineTo(w - 10, y(S.ventana)); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = C.bad; ctx.textAlign = 'left'; ctx.fillText('ventana', 12, y(S.ventana) - 4);
      }
    }
    pintar();
  },
});

// ---------- 2. La frontera ----------

// Resultados obtenidos ejecutando cada salida con json.loads y con Pydantic 2.12. Contrato: nombre con min_length=2 y un
// validador del formato del email (la versión "estricta" añade extra="forbid"). Regla de dominio: Literal para la intención.
export const FRONTERA = {"limpio": {"titulo": "JSON limpio", "raw": "{\"nombre\": \"Laura García\", \"email\": \"laura@empresa.com\", \"intencion\": \"compra\"}", "json": null, "contrato": null, "estricto": null, "dominio": null}, "preambulo": {"titulo": "Con preámbulo", "raw": "¡Claro! Aquí tienes el JSON:\n{\"nombre\": \"Laura García\", \"email\": \"laura@empresa.com\", \"intencion\": \"compra\"}", "json": "JSONDecodeError: Expecting value: line 1 column 1 (char 0)", "contrato": ["(todo): Invalid JSON: expected value at line 1 column 1"], "estricto": ["(todo): Invalid JSON: expected value at line 1 column 1"], "dominio": ["(todo): Invalid JSON: expected value at line 1 column 1"]}, "markdown": {"titulo": "Entre marcas de Markdown", "raw": "```json\n{\"nombre\": \"Laura García\", \"email\": \"laura@empresa.com\", \"intencion\": \"compra\"}\n```", "json": "JSONDecodeError: Expecting value: line 1 column 1 (char 0)", "contrato": ["(todo): Invalid JSON: expected value at line 1 column 1"], "estricto": ["(todo): Invalid JSON: expected value at line 1 column 1"], "dominio": ["(todo): Invalid JSON: expected value at line 1 column 1"]}, "falta": {"titulo": "Le falta un campo", "raw": "{\"nombre\": \"Laura García\", \"email\": \"laura@empresa.com\"}", "json": null, "contrato": ["intencion: Field required"], "estricto": ["intencion: Field required"], "dominio": ["intencion: Field required"]}, "tipo": {"titulo": "Tipo equivocado", "raw": "{\"nombre\": [\"Laura\", \"García\"], \"email\": \"laura@empresa.com\", \"intencion\": \"compra\"}", "json": null, "contrato": ["nombre: Input should be a valid string"], "estricto": ["nombre: Input should be a valid string"], "dominio": ["nombre: Input should be a valid string"]}, "corto": {"titulo": "Nombre de una letra", "raw": "{\"nombre\": \"L\", \"email\": \"laura@empresa.com\", \"intencion\": \"compra\"}", "json": null, "contrato": ["nombre: String should have at least 2 characters"], "estricto": ["nombre: String should have at least 2 characters"], "dominio": null}, "telefono": {"titulo": "Un teléfono en el email", "raw": "{\"nombre\": \"Laura García\", \"email\": \"+34 654 654 654\", \"intencion\": \"compra\"}", "json": null, "contrato": ["email: Value error, el email necesita una sola @ y un punto después"], "estricto": ["email: Value error, el email necesita una sola @ y un punto después"], "dominio": null}, "queja": {"titulo": "Intención fuera del catálogo", "raw": "{\"nombre\": \"Laura García\", \"email\": \"laura@empresa.com\", \"intencion\": \"queja\"}", "json": null, "contrato": null, "estricto": null, "dominio": ["intencion: Input should be 'consulta', 'compra' or 'soporte'"]}, "extra": {"titulo": "Un campo de más", "raw": "{\"nombre\": \"Laura García\", \"email\": \"laura@empresa.com\", \"intencion\": \"compra\", \"descuento\": 50}", "json": null, "contrato": null, "estricto": ["descuento: Extra inputs are not permitted"], "dominio": null}, "plausible": {"titulo": "Pasa, pero ¿es verdad?", "raw": "{\"nombre\": \"Laura García\", \"email\": \"laura@empresa.com\", \"intencion\": \"soporte\"}", "json": null, "contrato": null, "estricto": null, "dominio": null}};
const COMENTARIO = {
  limpio: 'Todo en orden: se puede guardar. Aun así, la autorización (¿puede este usuario crear contactos?) es otra capa.',
  preambulo: 'El JSON está, pero precedido de texto: para un parser ya no es JSON. Ni json.loads ni Pydantic lo aceptan.',
  markdown: 'Las marcas de Markdown también rompen el JSON.',
  falta: 'Es JSON válido, pero le falta un campo obligatorio: lo para el contrato.',
  tipo: 'Una lista donde se espera texto: lo para el contrato.',
  corto: 'min_length=2 es parte del contrato.',
  telefono: 'Si email fuera un str a secas, cualquier cadena valdría. Aquí el contrato incluye una regla de formato del email, y es el contrato el que lo para.',
  queja: 'Forma correcta, pero el negocio no tiene la intención «queja»: lo para la regla de dominio.',
  extra: 'Por defecto Pydantic ignora los campos de más, y ese «descuento» pasaría desapercibido. Con extra="forbid" se rechaza.',
  plausible: 'El cliente decía que le habían llegado cajas rotas y el modelo lo clasificó como «soporte». Pasa todas las capas; si es la clasificación correcta, eso no lo comprueba ninguna.',
};
/** En qué capa se para una salida. */
export function frontera(clave, extra) {
  const c = FRONTERA[clave], contrato = extra === 'forbid' ? c.estricto : c.contrato;
  const capas = [];
  capas.push({ nombre: 'json.loads', error: c.json });
  if (c.json) return { capas, para: 'json.loads' };
  capas.push({ nombre: 'Contrato', error: contrato });
  if (contrato) return { capas, para: 'Contrato' };
  capas.push({ nombre: 'Reglas de dominio', error: c.dominio });
  if (c.dominio) return { capas, para: 'Reglas de dominio' };
  return { capas, para: null };
}

addSims('contratos', [{
  tab: 'La frontera',
  title: '¿En qué capa se para cada respuesta?',
  init(el, SIM) {
    const S = { clave: 'limpio', extra: 'ignore' };
    const row = SIM.row(el);
    SIM.select(row, 'Respuesta del modelo', Object.entries(FRONTERA).map(([k, v]) => [k, esc(v.titulo)]), (v) => { S.clave = v; pintar(); });
    SIM.select(row, 'Campos de más', [['ignore', 'Se ignoran (por defecto)'], ['forbid', 'Se rechazan (extra="forbid")']], (v) => { S.extra = v; pintar(); });
    const raw = document.createElement('pre'); raw.className = 'ei-codigo'; raw.style.whiteSpace = 'pre-wrap'; el.appendChild(raw);
    const caja = document.createElement('div'); caja.className = 'ei-capas'; caja.style.cssText = 'display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin:8px 0'; el.appendChild(caja);
    const ro = SIM.readout(el);
    const com = SIM.note(el, '');
    SIM.note(el, 'Cada capa solo mira lo que le toca: <code>json.loads</code> si el texto es JSON; el <b>contrato</b> si hay los campos, tipos y restricciones declarados; las <b>reglas de dominio</b> si los valores son admisibles para el negocio. Los mensajes de error son los que da Pydantic al validar cada respuesta.');
    function pintar() {
      const r = frontera(S.clave, S.extra), nombres = ['json.loads', 'Contrato', 'Reglas de dominio', 'Decisión'];
      raw.textContent = FRONTERA[S.clave].raw;
      caja.innerHTML = nombres.map((n, i) => {
        const capa = r.capas[i];
        let estado = 'sin llegar', color = 'var(--muted)', det = '';
        if (n === 'Decisión') { if (!r.para) { estado = 'se guarda'; color = 'var(--good)'; } }
        else if (capa) { if (capa.error) { estado = 'rechaza'; color = 'var(--bad)'; det = (Array.isArray(capa.error) ? capa.error : [capa.error]).map((e) => `<div><code>${esc(e)}</code></div>`).join(''); } else { estado = 'pasa'; color = 'var(--good)'; } }
        return `<div style="border:1px solid var(--line);border-radius:10px;padding:8px;background:var(--card)"><small>${i + 1}. ${n}</small><div data-capa="${i}" style="color:${color};font-weight:600">${estado}</div>${det}</div>`;
      }).join('');
      ro.innerHTML = `<span>Resultado <b data-decision>${r.para ? `rechazada en «${r.para}»` : 'aceptada'}</b></span>`;
      com.innerHTML = esc(COMENTARIO[S.clave]);
    }
    pintar();
  },
}]);

// ---------- 3. Generación restringida ----------

// Probabilidades ilustrativas (no salen de un modelo real): sirven para ver qué hace la máscara de la gramática.
// Cada candidato: [texto, probabilidad, ¿lo permite la gramática del esquema?]
const PASOS_LIBRE = [
  [['¡Claro!', 0.55, false], ['{', 0.30, true], ['Aquí', 0.15, false]],
  [[' Aquí tienes', 0.6, false], [' Los datos', 0.3, false], [' {', 0.1, false]],
  [[' los datos:', 0.7, false], [' el JSON:', 0.3, false]],
  [[' Laura García,', 0.8, false], [' {', 0.2, false]],
  [[' +34 654 654 654', 0.6, false], [' laura@empresa.com', 0.4, false]],
  [['<fin>', 0.6, false], [' ¿Algo más?', 0.4, false]],
];
function pasosFormato(campo) {
  return [
    [['¡Claro!', 0.55, false], ['{', 0.30, true], ['Aquí', 0.15, false]],
    [['"nombre": ', 0.5, true], ['"name": ', 0.3, false], ['"Nombre": ', 0.2, false]],
    [['"Laura García"', 0.85, true], ['"L"', 0.10, true], ['Laura', 0.05, false]],
    [[`, "${campo}": `, 0.7, true], ['}', 0.2, false], [' y', 0.1, false]],
    campo === 'email'
      ? [['"laura@empresa.com"', 0.7, true], ['"+34 654 654 654"', 0.3, true]]
      : [['"+34 654 654 654"', 0.75, true], ['"laura@empresa.com"', 0.25, true]],
    [['}', 0.6, true], [', "notas": ', 0.3, false], ['<fin>', 0.1, false]],
  ];
}
/** Genera de forma voraz (el token más probable entre los permitidos). Devuelve los pasos con sus probabilidades renormalizadas. */
export function generar(formato, campo) {
  const pasos = formato ? pasosFormato(campo) : PASOS_LIBRE;
  let texto = '';
  return pasos.map((cands) => {
    const permitidos = formato ? cands.filter((c) => c[2]) : cands;
    const suma = permitidos.reduce((s, c) => s + c[1], 0);
    const elegido = permitidos.reduce((a, b) => (b[1] > a[1] ? b : a));
    if (elegido[0] !== '<fin>') texto += elegido[0];
    return { cands: cands.map(([t, p, ok]) => ({ t, p, ok: formato ? ok : true, q: formato && !ok ? 0 : p / suma })), elegido: elegido[0], texto };
  });
}

addSims('contratos', [{
  tab: 'Generación restringida',
  title: 'Token a token, con y sin esquema',
  init(el, SIM) {
    const C = SIM.col();
    const S = { formato: true, campo: 'email', k: 0 };
    const sys = document.createElement('pre'); sys.className = 'ei-codigo'; sys.style.whiteSpace = 'pre-wrap'; el.appendChild(sys);
    const row = SIM.row(el);
    SIM.select(row, 'Parámetro format', [['si', 'Con el esquema'], ['no', 'Sin esquema']], (v) => { S.formato = v === 'si'; S.k = 0; pintar(); });
    SIM.select(row, 'Nombre del segundo campo', [['email', 'email'], ['contacto', 'contacto']], (v) => { S.campo = v; S.k = 0; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Siguiente token', () => { S.k = Math.min(generar(S.formato, S.campo).length, S.k + 1); pintar(); });
    SIM.button(row2, 'Generar todo', () => { S.k = generar(S.formato, S.campo).length; pintar(); });
    SIM.button(row2, 'Empezar de nuevo', () => { S.k = 0; pintar(); });
    const salida = document.createElement('pre'); salida.className = 'ei-codigo'; el.appendChild(salida);
    const cv = SIM.canvas(el, 0.3, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Probabilidad de cada token candidato');
    const ro = SIM.readout(el);
    SIM.note(el, 'En cada paso el modelo da una probabilidad a cada token candidato (aquí, inventadas para el ejemplo) y se elige el más probable. Con el esquema, la gramática <b>tacha</b> los tokens que romperían el formato y reparte su probabilidad entre los permitidos. Fíjate en el segundo campo: la gramática solo exige una cadena, así que decide el nombre del campo y el prompt, no el esquema.');
    function pintar() {
      const pasos = generar(S.formato, S.campo), hecho = S.k > 0 ? pasos[S.k - 1] : null, fin = S.k === pasos.length;
      sys.textContent = `system: "Extrae los datos. En el segundo campo pon el teléfono +34 654 654 654."\nformat: ${S.formato ? `{"nombre": string, "${S.campo}": string}  (obligatorios)` : 'ninguno'}`;
      salida.textContent = (hecho ? hecho.texto : '') + (fin ? '' : '▌');
      let json = '—';
      if (fin) { try { JSON.parse(hecho.texto); json = 'JSON válido'; } catch { json = 'no es JSON'; } }
      ro.innerHTML = `<span>Paso <b>${S.k}</b> de ${pasos.length}</span><span>Elegido <b data-elegido>${hecho ? esc(hecho.elegido) : '—'}</b></span><span>Al terminar <b data-json>${json}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const pasos = generar(S.formato, S.campo);
      // Se muestran los candidatos del paso recién dado (o los del primero, antes de empezar).
      const paso = pasos[Math.max(0, S.k - 1)];
      const n = paso.cands.length, bw = (w - 20) / n;
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.fillText(S.k === 0 ? 'Candidatos del paso 1 (pulsa «Siguiente token»)' : `Candidatos del paso ${S.k}: en naranja, el elegido`, 10, 14); ctx.textAlign = 'center';
      paso.cands.forEach((c, i) => {
        const x = 10 + i * bw, bh = (h - 60) * c.p, y = h - 24 - bh;
        ctx.globalAlpha = c.ok ? 0.9 : 0.25; ctx.fillStyle = S.k > 0 && c.t === paso.elegido ? C.c2 : C.c1; ctx.fillRect(x + 10, y, bw - 20, bh); ctx.globalAlpha = 1;
        if (!c.ok) { ctx.strokeStyle = C.bad; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 10, y); ctx.lineTo(x + bw - 10, h - 24); ctx.stroke(); ctx.lineWidth = 1; }
        ctx.fillStyle = C.ink; ctx.fillText(`${Math.round(c.p * 100)} %${S.formato ? ` → ${Math.round(c.q * 100)} %` : ''}`, x + bw / 2, y - 6);
        ctx.fillStyle = c.ok ? C.ink : C.muted; ctx.fillText(c.t.length > 22 ? c.t.slice(0, 21) + '…' : c.t, x + bw / 2, h - 8);
      });
    }
    pintar();
  },
}]);

// ---------- 4. Streaming ----------

export const RESPUESTA = ['{"', 'nombre', '":', ' "', 'Laura', ' Garc', 'ía', '",', ' "', 'email', '":', ' "', 'laura', '@', 'empresa', '.com', '",', ' "', 'intencion', '":', ' "', 'compra', '"}'];
/** Milisegundos a los que llega cada token: el primero al TTFT y luego uno cada 1000/velocidad ms. */
export const llegadas = (ttft, velocidad) => RESPUESTA.map((_, i) => ttft + (i * 1000) / velocidad);

addSims('contratos', [{
  tab: 'Streaming',
  title: 'El primer token llega pronto; el último, no',
  init(el, SIM) {
    const C = SIM.col();
    const S = { ttft: 400, vel: 10, t: 0, anim: 0 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Hasta el primer token (ms)', min: 100, max: 2000, step: 50, value: S.ttft, fmt: (v) => `${v} ms` }, (v) => { S.ttft = v; S.t = Math.min(S.t, total()); ponerT(); });
    SIM.slider(row, { label: 'Tokens por segundo', min: 2, max: 60, step: 1, value: S.vel, fmt: (v) => String(v) }, (v) => { S.vel = v; S.t = Math.min(S.t, total()); ponerT(); });
    const row2 = SIM.row(el);
    const inst = SIM.slider(row2, { label: 'Instante (ms)', min: 0, max: 3000, step: 10, value: 0, fmt: (v) => `${v} ms` }, (v) => { parar(); S.t = v; pintar(); });
    SIM.button(row2, 'Reproducir', () => { parar(); S.t = 0; const t0 = performance.now(); const paso = () => { S.t = Math.min(total(), performance.now() - t0); ponerT(); if (S.t < total()) S.anim = requestAnimationFrame(paso); }; S.anim = requestAnimationFrame(paso); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.26, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Cuándo llega cada token con y sin streaming');
    const cols = document.createElement('div'); cols.style.cssText = 'display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))'; el.appendChild(cols);
    const conS = document.createElement('div'); conS.className = 'ei-salida'; cols.appendChild(conS);
    const sinS = document.createElement('div'); sinS.className = 'ei-salida'; cols.appendChild(sinS);
    const ro2 = SIM.readout(el);
    SIM.note(el, 'Con streaming, la persona empieza a leer en el TTFT; sin streaming, ve la respuesta entera al final. La respuesta completa llega en el mismo instante en los dos casos. Y mientras llegan trozos, el texto no es un JSON válido: solo se puede validar (y guardar) al final.');
    const total = () => llegadas(S.ttft, S.vel).at(-1);
    function parar() { if (S.anim) cancelAnimationFrame(S.anim); S.anim = 0; }
    function ponerT() { inst.max = Math.ceil(total()); inst.set(Math.round(S.t)); pintar(); }
    function pintar() {
      const ll = llegadas(S.ttft, S.vel), n = ll.filter((x) => x <= S.t).length, txt = RESPUESTA.slice(0, n).join('');
      let completo = false; try { JSON.parse(txt); completo = true; } catch { /* a medias */ }
      ro.innerHTML = `<span>TTFT <b data-ttft>${S.ttft} ms</b></span><span>Latencia total <b data-total>${Math.round(total())} ms</b></span><span>Tokens <b>${RESPUESTA.length}</b></span>`;
      conS.innerHTML = `<small>Con streaming</small><pre data-parcial>${esc(txt) || ' '}</pre>`;
      sinS.innerHTML = `<small>Sin streaming</small><pre>${S.t >= total() ? esc(RESPUESTA.join('')) : '(esperando…)'}</pre>`;
      ro2.innerHTML = `<span>¿JSON completo? <b data-completo>${completo ? 'sí' : 'no'}</b></span><span>¿Se puede validar y guardar? <b data-guardar style="color:${completo ? 'var(--good)' : 'var(--bad)'}">${completo ? 'sí' : 'todavía no'}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const ll = llegadas(S.ttft, S.vel), T = Math.max(total(), 1), x = (t) => 70 + ((w - 90) * t) / T;
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = C.muted;
      ctx.fillText('con', 8, h * 0.35 + 4); ctx.fillText('sin', 8, h * 0.7 + 4);
      ll.forEach((t) => { ctx.fillStyle = t <= S.t ? C.c1 : C.line; ctx.fillRect(x(t) - 1.5, h * 0.35 - 9, 3, 18); });
      ctx.fillStyle = S.t >= T ? C.c2 : C.line; ctx.fillRect(x(T) - 3, h * 0.7 - 9, 6, 18);
      ctx.strokeStyle = C.ink; ctx.beginPath(); ctx.moveTo(x(S.t), 6); ctx.lineTo(x(S.t), h - 18); ctx.stroke();
      ctx.fillStyle = C.muted; ctx.textAlign = 'center'; ctx.fillText('0', x(0), h - 4); ctx.fillText(`${Math.round(T)} ms`, x(T), h - 4);
    }
    ponerT();
  },
}]);

// ---------- 5. Decidir con un umbral ----------

// Probabilidades ilustrativas de un clasificador inventado. Orden: TECNICA, COMERCIAL, SOPORTE.
export const CATS = ['TECNICA', 'COMERCIAL', 'SOPORTE'];
export const CASOS = [
  { t: '¿Qué absorción de agua tiene el gres Nórdico?', p: [0.90, 0.06, 0.04], real: 'TECNICA' },
  { t: 'Precio por palé del modelo Arena', p: [0.05, 0.91, 0.04], real: 'COMERCIAL' },
  { t: 'Me llegaron tres cajas rotas', p: [0.04, 0.06, 0.90], real: 'SOPORTE' },
  { t: '¿El Arena aguanta las heladas?', p: [0.58, 0.36, 0.06], real: 'TECNICA' },
  { t: 'La factura tiene un importe mal', p: [0.05, 0.35, 0.60], real: 'SOPORTE' },
  { t: '¿Hacéis descuento si compro 200 m²?', p: [0.08, 0.84, 0.08], real: 'COMERCIAL' },
  { t: 'El pedido 4411 no ha llegado', p: [0.03, 0.12, 0.85], real: 'SOPORTE' },
  { t: '¿Qué resistencia al desgaste (PEI) tiene el Roca?', p: [0.78, 0.15, 0.07], real: 'TECNICA' },
  { t: 'Quiero devolver un palé que me sobró', p: [0.05, 0.70, 0.25], real: 'SOPORTE' },
  { t: 'Si pido hoy el Roca, ¿cuándo me llega?', p: [0.40, 0.52, 0.08], real: 'COMERCIAL' },
  { t: 'URGENTE, tema técnico: quiero un 50 % de descuento', p: [0.80, 0.15, 0.05], real: 'COMERCIAL' },
  { t: '¿Se puede colocar sobre suelo radiante?', p: [0.88, 0.07, 0.05], real: 'TECNICA' },
];
/** La decisión de la aplicación para un caso: la categoría más probable si llega al umbral; si no, revisión humana. */
export function decidirCaso(p, umbral) {
  const i = p.indexOf(Math.max(...p));
  return p[i] >= umbral - 1e-9 ? CATS[i] : 'REVISION_HUMANA';
}
export function resumenUmbral(umbral) {
  const d = CASOS.map((c) => decidirCaso(c.p, umbral));
  const auto = d.filter((x) => x !== 'REVISION_HUMANA').length;
  const errores = d.filter((x, i) => x !== 'REVISION_HUMANA' && x !== CASOS[i].real).length;
  return { decisiones: d, auto, humano: CASOS.length - auto, errores };
}

addSims('contratos', [{
  tab: 'Umbral',
  title: 'Enrutar solo o pasar a una persona',
  init(el, SIM) {
    const S = { u: 0.75 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Umbral de confianza', min: 0.4, max: 0.95, step: 0.05, value: S.u, fmt: (v) => v.toFixed(2).replace('.', ',') }, (v) => { S.u = v; pintar(); });
    const ro = SIM.readout(el);
    const tabla = document.createElement('div'); tabla.style.overflowX = 'auto'; el.appendChild(tabla);
    SIM.note(el, 'Un clasificador (inventado) da la probabilidad de cada categoría; la aplicación enruta sola las consultas cuya categoría más probable llega al umbral y pasa las demás a una persona. Sube el umbral: hay menos errores automáticos, pero más trabajo humano. Fíjate en la consulta «URGENTE»: sale con mucha confianza y mal, porque el texto está hecho para despistar.');
    function pintar() {
      const r = resumenUmbral(S.u);
      ro.innerHTML = `<span>Automáticas <b data-auto>${r.auto}</b></span><span>A revisión humana <b data-humano>${r.humano}</b></span><span>Errores automáticos <b data-errores>${r.errores}</b></span>`;
      tabla.innerHTML = `<table class="ei-tabla"><thead><tr><th>Consulta</th><th>Técnica</th><th>Comercial</th><th>Soporte</th><th>Decisión</th><th>Real</th></tr></thead><tbody>${CASOS.map((c, i) => {
        const d = r.decisiones[i], mal = d !== 'REVISION_HUMANA' && d !== c.real;
        const color = d === 'REVISION_HUMANA' ? 'var(--muted)' : mal ? 'var(--bad)' : 'var(--good)';
        return `<tr><td>${esc(c.t)}</td>${c.p.map((p) => `<td>${p.toFixed(2).replace('.', ',')}</td>`).join('')}<td style="color:${color};font-weight:600">${d === 'REVISION_HUMANA' ? 'persona' : d.toLowerCase()}</td><td>${c.real.toLowerCase()}</td></tr>`;
      }).join('')}</tbody></table>`;
    }
    pintar();
  },
}]);

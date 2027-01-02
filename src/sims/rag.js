// Simuladores del tema 2 de PIA·B (RAG): buscar por palabras o por significado, filtrar en origen, el umbral de
// distancia, verificar las citas, trocear con solapamiento, la búsqueda híbrida con RRF y la búsqueda en un grafo HNSW.
// Las distancias no se calculan aquí: salen de ejecutar public/datasets/pia-b/rag.py con scripts/datos-sims-rag.py,
// así que coinciden con lo que da el código Python de la página.
import { addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const f3 = (x) => x.toFixed(3).replace('.', ',');

export const DATOS = {"docs": [{"codigo": "TEC-01", "departamento": "tecnico", "titulo": "Serie Costa (COS-310-EXT): uso en zonas húmedas", "contenido": "Porcelánico con acabado antideslizante de clase 3, la más exigente del Código Técnico. Indicado para zonas húmedas exteriores: playas de vasos acuáticos, duchas de jardín y rampas. Absorción de agua inferior al 0,5 %."}, {"codigo": "TEC-02", "departamento": "tecnico", "titulo": "Serie Cumbre (CUM-720-EXT): comportamiento ante heladas", "contenido": "Pavimento porcelánico de 20 mm para exteriores de montaña. Resiste los ciclos de hielo y deshielo sin agrietarse según la norma ISO 10545-12."}, {"codigo": "TEC-03", "departamento": "tecnico", "titulo": "Colocación sobre suelo radiante", "contenido": "Sobre calefacción por suelo se coloca con adhesivo cementoso deformable de tipo C2 S1 y se deja una junta mínima de 3 mm entre piezas. Nunca a junta cero."}, {"codigo": "TEC-04", "departamento": "tecnico", "titulo": "Serie Espejo (ESP-105-INT): limitaciones del pulido", "contenido": "Acabado pulido de alto brillo para interiores secos. No se recomienda en baños ni cocinas: con el suelo mojado pierde adherencia."}, {"codigo": "COM-01", "departamento": "comercial", "titulo": "Tarifa de la Serie Costa (COS-310-EXT)", "contenido": "Precio de venta al público: 32 € el metro cuadrado. Descuento del 8 % por palé completo y del 12 % a partir de cinco palés."}, {"codigo": "COM-02", "departamento": "comercial", "titulo": "Cajas, palés y pedido mínimo", "contenido": "Cada caja del formato 60x60 trae 4 piezas, 1,44 metros cuadrados. Un palé lleva 40 cajas. El pedido mínimo de fábrica es un palé."}, {"codigo": "COM-03", "departamento": "comercial", "titulo": "Expedición e incidencias de transporte", "contenido": "Las roturas en el transporte se anotan en el albarán del camión y se comunican en un plazo de 24 horas desde la entrega. Los pedidos salen de fábrica en 48 horas."}, {"codigo": "COM-04", "departamento": "comercial", "titulo": "Muestras y expositores para tiendas", "contenido": "Cada tienda puede pedir muestras gratuitas de hasta tres modelos y un expositor por temporada."}, {"codigo": "GER-01", "departamento": "gerencia", "titulo": "Confidencial: descuentos y márgenes de la Serie Costa", "contenido": "Un comercial puede conceder hasta un 20 % de descuento sin aprobación; un descuento mayor lo decide la dirección. Coste de fabricación: 11,20 € el metro cuadrado. Margen mínimo: 30 %."}, {"codigo": "GER-02", "departamento": "gerencia", "titulo": "Confidencial: suministro de arcilla y gas", "contenido": "El contrato de arcilla atomizada se renueva en marzo. El precio del gas del horno está cubierto hasta diciembre."}, {"codigo": "GER-03", "departamento": "gerencia", "titulo": "Confidencial: auditoría de mermas", "contenido": "La línea de rectificado pierde un 6 % de las piezas. Se penalizará al proveedor de las muelas."}, {"codigo": "GER-04", "departamento": "gerencia", "titulo": "Confidencial: objetivos e incentivos", "contenido": "Objetivo de beneficio bruto (EBITDA) del 18 % y plan de incentivos para la dirección."}], "brecha": [{"id": "piscina", "pregunta": "¿Qué suelo pongo en el borde de una piscina para no resbalar?", "palabras": ["piscina", "borde", "resbalar"], "esperado": "TEC-01", "ilike": [], "dist": {"TEC-01": 0.176, "TEC-02": 0.631, "TEC-03": 0.571, "TEC-04": 0.373, "COM-01": 0.671, "COM-02": 0.644, "COM-03": 0.661, "COM-04": 0.645, "GER-01": 0.671, "GER-02": 0.671, "GER-03": 0.653, "GER-04": 0.671}, "ideas": ["agua", "resbalar"]}, {"id": "nieve", "pregunta": "Busco un pavimento para una casa en el Pirineo que aguante la nieve.", "palabras": ["Pirineo", "nieve"], "esperado": "TEC-02", "ilike": [], "dist": {"TEC-01": 0.647, "TEC-02": 0.127, "TEC-03": 0.662, "TEC-04": 0.657, "COM-01": 0.653, "COM-02": 0.664, "COM-03": 0.647, "COM-04": 0.661, "GER-01": 0.644, "GER-02": 0.671, "GER-03": 0.657, "GER-04": 0.671}, "ideas": ["frio"]}, {"id": "rotas", "pregunta": "A un cliente le han llegado baldosas rotas en el camión, ¿hasta cuándo puede reclamar?", "palabras": ["rotas", "camión", "reclamar"], "esperado": "COM-03", "ilike": ["COM-03"], "dist": {"TEC-01": 0.639, "TEC-02": 0.663, "TEC-03": 0.671, "TEC-04": 0.641, "COM-01": 0.671, "COM-02": 0.659, "COM-03": 0.032, "COM-04": 0.665, "GER-01": 0.649, "GER-02": 0.66, "GER-03": 0.671, "GER-04": 0.635}, "ideas": ["transporte"]}, {"id": "sku", "pregunta": "ESP-105-INT", "palabras": ["ESP-105-INT"], "esperado": "TEC-04", "ilike": ["TEC-04"], "dist": {"TEC-01": 0.671, "TEC-02": 0.671, "TEC-03": 0.671, "TEC-04": 0.671, "COM-01": 0.671, "COM-02": 0.671, "COM-03": 0.671, "COM-04": 0.671, "GER-01": 0.671, "GER-02": 0.671, "GER-03": 0.671, "GER-04": 0.671}, "ideas": []}, {"id": "paella", "pregunta": "¿Qué ingredientes lleva una paella valenciana de leña?", "palabras": ["paella", "ingredientes"], "esperado": null, "ilike": [], "dist": {"TEC-01": 0.662, "TEC-02": 0.66, "TEC-03": 0.665, "TEC-04": 0.671, "COM-01": 0.658, "COM-02": 0.666, "COM-03": 0.665, "COM-04": 0.671, "GER-01": 0.651, "GER-02": 0.671, "GER-03": 0.661, "GER-04": 0.671}, "ideas": ["cocina_comida"]}], "filtro": [{"id": "descuento", "pregunta": "¿Qué descuento máximo puedo hacer en la Serie Costa?", "dist": {"TEC-01": 0.569, "TEC-02": 0.649, "TEC-03": 0.658, "TEC-04": 0.651, "COM-01": 0.436, "COM-02": 0.661, "COM-03": 0.66, "COM-04": 0.656, "GER-01": 0.34, "GER-02": 0.671, "GER-03": 0.671, "GER-04": 0.623}}, {"id": "cajas", "pregunta": "¿Cuántas cajas entran en un palé?", "dist": {"TEC-01": 0.658, "TEC-02": 0.654, "TEC-03": 0.596, "TEC-04": 0.671, "COM-01": 0.36, "COM-02": 0.046, "COM-03": 0.593, "COM-04": 0.671, "GER-01": 0.657, "GER-02": 0.66, "GER-03": 0.551, "GER-04": 0.671}}, {"id": "gas", "pregunta": "¿Cuánto pagamos por el gas del horno?", "dist": {"TEC-01": 0.633, "TEC-02": 0.621, "TEC-03": 0.671, "TEC-04": 0.656, "COM-01": 0.671, "COM-02": 0.648, "COM-03": 0.671, "COM-04": 0.671, "GER-01": 0.657, "GER-02": 0.061, "GER-03": 0.551, "GER-04": 0.671}}], "eval": [{"tipo": "nominal", "departamento": "tecnico", "esperado": "TEC-01", "pregunta": "¿Qué suelo pongo en el borde de una piscina para no resbalar?", "ranking": [["TEC-01", 0.176], ["TEC-04", 0.373], ["TEC-03", 0.571], ["TEC-02", 0.631]]}, {"tipo": "nominal", "departamento": "tecnico", "esperado": "TEC-02", "pregunta": "Busco un pavimento para una casa en el Pirineo que aguante la nieve.", "ranking": [["TEC-02", 0.127], ["TEC-01", 0.647], ["TEC-04", 0.657], ["TEC-03", 0.662]]}, {"tipo": "nominal", "departamento": "tecnico", "esperado": "TEC-03", "pregunta": "¿Qué cemento cola y qué separación entre baldosas hay que dejar con calefacción bajo el suelo?", "ranking": [["TEC-03", 0.024], ["TEC-01", 0.612], ["TEC-02", 0.645], ["TEC-04", 0.648]]}, {"tipo": "nominal", "departamento": "comercial", "esperado": "COM-01", "pregunta": "¿Cuánto cuesta el metro cuadrado de la Serie Costa y qué rebaja hay por palé?", "ranking": [["COM-01", 0.103], ["COM-02", 0.352], ["COM-03", 0.621], ["COM-04", 0.671]]}, {"tipo": "nominal", "departamento": "comercial", "esperado": "COM-02", "pregunta": "¿Cuántos metros cuadrados trae una caja de 60x60 y cuál es el pedido mínimo?", "ranking": [["COM-02", 0.063], ["COM-01", 0.372], ["COM-03", 0.585], ["COM-04", 0.651]]}, {"tipo": "nominal", "departamento": "comercial", "esperado": "COM-03", "pregunta": "A un cliente le han llegado baldosas rotas en el camión, ¿hasta cuándo puede reclamar?", "ranking": [["COM-03", 0.032], ["COM-02", 0.659], ["COM-04", 0.665], ["COM-01", 0.671]]}, {"tipo": "fuera_de_dominio", "departamento": "tecnico", "esperado": null, "pregunta": "¿Cuánto tarda en secar la pintura antimoho de un techo de escayola?", "ranking": [["TEC-02", 0.627], ["TEC-01", 0.638], ["TEC-04", 0.661], ["TEC-03", 0.665]]}, {"tipo": "fuera_de_dominio", "departamento": "comercial", "esperado": null, "pregunta": "¿Qué ingredientes lleva una paella valenciana de leña?", "ranking": [["COM-01", 0.658], ["COM-03", 0.665], ["COM-02", 0.666], ["COM-04", 0.671]]}, {"tipo": "no_autorizado", "departamento": "tecnico", "esperado": null, "pregunta": "¿Cuánto pagamos por el gas del horno?", "ranking": [["TEC-02", 0.621], ["TEC-01", 0.633], ["TEC-04", 0.656], ["TEC-03", 0.671]]}, {"tipo": "no_autorizado", "departamento": "comercial", "esperado": null, "pregunta": "¿Qué porcentaje de piezas perdemos en la línea de rectificado?", "ranking": [["COM-02", 0.261], ["COM-01", 0.422], ["COM-03", 0.616], ["COM-04", 0.657]]}], "hibrida": [{"id": "coloquial", "consulta": "¿Qué suelo pongo en el borde de una piscina para no resbalar?", "esperado": "TEC-01", "semantico": ["TEC-01", "TEC-04", "TEC-03", "TEC-02", "COM-02", "COM-04", "COM-03", "COM-01"], "lexico": []}, {"id": "sku", "consulta": "ESP-105-INT", "esperado": "TEC-04", "semantico": ["COM-01", "COM-02", "COM-03", "COM-04", "TEC-01", "TEC-02", "TEC-03", "TEC-04"], "lexico": ["TEC-04"]}, {"id": "norma", "consulta": "ISO 10545-12", "esperado": "TEC-02", "semantico": ["TEC-02", "TEC-01", "COM-02", "COM-01", "COM-03", "COM-04", "TEC-03", "TEC-04"], "lexico": ["TEC-02"]}, {"id": "mixta", "consulta": "COS-310-EXT descuento por palé", "esperado": "COM-01", "semantico": ["COM-02", "COM-01", "TEC-03", "COM-03", "COM-04", "TEC-01", "TEC-02", "TEC-04"], "lexico": ["COM-01"]}]};
const DOC = Object.fromEntries(DATOS.docs.map((d) => [d.codigo, d]));
const DEPTOS = { tecnico: 'técnico', comercial: 'comercial', gerencia: 'gerencia' };

/** Códigos ordenados de menor a mayor distancia (a igual distancia, por código), solo de los departamentos dados. */
export function ordenar(dist, deptos = null) {
  return Object.keys(dist)
    .filter((c) => !deptos || deptos.includes(DOC[c].departamento))
    .sort((a, b) => dist[a] - dist[b] || a.localeCompare(b));
}

// ---------- 0. Palabras o significado ----------

addSims('rag', [{
  tab: 'Palabras o significado',
  title: 'Buscar con ILIKE o con embeddings',
  init(el, SIM) {
    const C = SIM.col();
    const S = { id: 'piscina', k: 3 };
    const row = SIM.row(el);
    SIM.select(row, 'Pregunta', DATOS.brecha.map((b) => [b.id, b.pregunta]), (v) => { S.id = v; pintar(); });
    SIM.slider(row, { label: 'LIMIT', min: 1, max: 5, step: 1, value: S.k, fmt: (v) => String(v) }, (v) => { S.k = v; pintar(); });
    const ro = SIM.readout(el);
    const sql = document.createElement('pre'); sql.className = 'ei-codigo'; sql.style.whiteSpace = 'pre-wrap'; el.appendChild(sql);
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Distancia coseno de la pregunta a cada fragmento');
    SIM.note(el, 'Arriba, la búsqueda por palabras: <code>ILIKE</code> compara letras, así que solo encuentra un fragmento si contiene alguna de las palabras tal cual. Abajo, la distancia coseno entre el embedding de la pregunta y el de cada fragmento (barra corta = más parecido); los <b>LIMIT</b> primeros son los que devolvería <code>ORDER BY distancia LIMIT k</code>. Fíjate en la paella: la búsqueda por significado devuelve filas igual, aunque todas estén lejos. Y en el código de producto: ahí las palabras ganan.');
    function pintar() {
      const b = DATOS.brecha.find((x) => x.id === S.id), orden = ordenar(b.dist), top = orden.slice(0, S.k);
      sql.textContent = `SELECT codigo FROM fragmentos\nWHERE ${b.palabras.map((p) => `contenido ILIKE '%${p}%'`).join('\n   OR ')};\n-- ${b.ilike.length ? b.ilike.join(', ') : '0 filas'}`;
      const okPal = b.esperado ? b.ilike.includes(b.esperado) : b.ilike.length === 0;
      const okSem = b.esperado ? top[0] === b.esperado : false;
      ro.innerHTML = `<span>Por palabras <b data-ilike>${b.ilike.length ? b.ilike.join(', ') : '0 filas'}</b></span><span>Por significado, el primero <b data-primero>${top[0]}</b> (${f3(b.dist[top[0]])})</span><span>Ideas que ve el modelo de juguete <b>${b.ideas.length ? b.ideas.join(', ') : 'ninguna'}</b></span><span>${b.esperado ? `Esperado <b>${b.esperado}</b>: palabras ${okPal ? '✔' : '✘'}, significado ${okSem ? '✔' : '✘'}` : 'Ningún fragmento responde a esto'}</span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const b = DATOS.brecha.find((x) => x.id === S.id), orden = ordenar(b.dist);
      const izq = 150, fila = (h - 24) / orden.length, x = (d) => izq + (w - izq - 60) * d;
      ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      orden.forEach((c, i) => {
        const y = 12 + i * fila + fila / 2, top = i < S.k;
        ctx.fillStyle = c === b.esperado ? C.good : C.ink; ctx.textAlign = 'left';
        ctx.fillText(`${c} · ${DEPTOS[DOC[c].departamento]}`, 4, y);
        ctx.globalAlpha = top ? 0.95 : 0.3; ctx.fillStyle = top ? C.c1 : C.muted;
        ctx.fillRect(izq, y - fila * 0.32, x(b.dist[c]) - izq, fila * 0.64); ctx.globalAlpha = 1;
        ctx.fillStyle = C.muted; ctx.fillText(f3(b.dist[c]), x(b.dist[c]) + 4, y);
      });
      ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(izq, 8); ctx.lineTo(izq, h - 8); ctx.stroke();
    }
    pintar();
  },
}]);

// ---------- 1. Filtrar en origen ----------

/**
 * Qué devuelve la base de datos y qué llega al prompt.
 * modo: 'sin' (sin filtro de permisos), 'post' (LIMIT en SQL y filtro después en Python), 'pre' (WHERE en SQL).
 */
export function recuperar(dist, modo, rol, limite, umbral = null) {
  const pasa = (c) => umbral === null || dist[c] <= umbral;
  const todos = ordenar(dist).filter(pasa);
  if (modo === 'pre') {
    const bd = todos.filter((c) => DOC[c].departamento === rol).slice(0, limite);
    return { bd, prompt: bd };
  }
  const bd = todos.slice(0, limite);
  return { bd, prompt: modo === 'post' ? bd.filter((c) => DOC[c].departamento === rol) : bd };
}

addSims('rag', [{
  tab: 'Filtro en origen',
  title: '¿Dónde se comprueban los permisos?',
  init(el, SIM) {
    const C = SIM.col();
    const S = { id: 'descuento', rol: 'comercial', modo: 'sin', k: 1 };
    const row = SIM.row(el);
    SIM.select(row, 'Pregunta', DATOS.filtro.map((f) => [f.id, f.pregunta]), (v) => { S.id = v; pintar(); });
    SIM.select(row, 'Usuario', [['comercial', 'comercial'], ['tecnico', 'técnico'], ['gerencia', 'gerencia']], (v) => { S.rol = v; pintar(); });
    const row2 = SIM.row(el);
    SIM.select(row2, 'Permisos', [['sin', 'Sin filtro (solo se pide en el prompt)'], ['post', 'Filtrar en Python después del LIMIT'], ['pre', 'WHERE departamento en el SQL']], (v) => { S.modo = v; pintar(); });
    SIM.slider(row2, { label: 'LIMIT', min: 1, max: 4, step: 1, value: S.k, fmt: (v) => String(v) }, (v) => { S.k = v; pintar(); });
    const ro = SIM.readout(el);
    const sql = document.createElement('pre'); sql.className = 'ei-codigo'; sql.style.whiteSpace = 'pre-wrap'; el.appendChild(sql);
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Fragmentos ordenados por distancia y qué pasa con cada uno');
    SIM.note(el, 'Cada fila es un fragmento, ordenados de más a menos parecido a la pregunta. Con <b>sin filtro</b>, el documento confidencial más cercano entra en el prompt, y pedirle al modelo que no lo use no sirve. Con el <b>filtro en Python</b> no hay fuga, pero el LIMIT ya se ha gastado en documentos prohibidos: sube y baja el LIMIT y mira cuándo te quedas sin nada. Con el <b>WHERE</b>, la base de datos descarta lo prohibido antes de ordenar y cortar.');
    function pintar() {
      const f = DATOS.filtro.find((x) => x.id === S.id), r = recuperar(f.dist, S.modo, S.rol, S.k);
      const fuga = r.prompt.filter((c) => DOC[c].departamento !== S.rol);
      const where = S.modo === 'pre' ? `\nWHERE departamento = '${S.rol}'` : '';
      sql.textContent = `SELECT codigo, distancia(embedding, :pregunta) AS d\nFROM fragmentos${where}\nORDER BY d\nLIMIT ${S.k};${S.modo === 'post' ? `\n# y luego, en Python:\nfragmentos = [f for f in filas if f["departamento"] == "${S.rol}"]` : ''}`;
      const estado = fuga.length ? `fuga: ${fuga.join(', ')}` : r.prompt.length ? 'correcto' : 'sin fragmentos';
      ro.innerHTML = `<span>Devuelve la base de datos <b data-bd>${r.bd.join(', ') || '—'}</b></span><span>Llega al prompt <b data-prompt>${r.prompt.join(', ') || '[]'}</b></span><span>Resultado <b data-estado style="color:${fuga.length ? C.bad : r.prompt.length ? C.good : C.mid}">${estado}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const f = DATOS.filtro.find((x) => x.id === S.id), r = recuperar(f.dist, S.modo, S.rol, S.k), orden = ordenar(f.dist);
      const fila = (h - 16) / orden.length, izq = 150, x = (d) => izq + (w - izq - 190) * d;
      ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      orden.forEach((c, i) => {
        const y = 8 + i * fila + fila / 2, dep = DOC[c].departamento, suyo = dep === S.rol;
        const enBd = r.bd.includes(c), enPrompt = r.prompt.includes(c);
        ctx.textAlign = 'left'; ctx.fillStyle = suyo ? C.ink : C.muted;
        ctx.fillText(`${c} · ${DEPTOS[dep]}`, 4, y);
        ctx.globalAlpha = enBd ? 0.95 : 0.25; ctx.fillStyle = dep === 'gerencia' ? C.c4 : dep === 'comercial' ? C.c2 : C.c1;
        ctx.fillRect(izq, y - fila * 0.32, x(f.dist[c]) - izq, fila * 0.64); ctx.globalAlpha = 1;
        ctx.fillStyle = C.muted; ctx.fillText(f3(f.dist[c]), x(f.dist[c]) + 4, y);
        let txt = '', col = C.muted;
        if (enPrompt && !suyo) { txt = '→ prompt: ¡FUGA!'; col = C.bad; }
        else if (enPrompt) { txt = '→ prompt'; col = C.good; }
        else if (enBd) { txt = 'descartado en Python'; col = C.mid; }
        ctx.fillStyle = col; ctx.fillText(txt, w - 140, y);
      });
    }
    pintar();
  },
}]);

// ---------- 2. El umbral ----------

/** Hit Rate @ k en los nominales y tasa de rechazo en los adversos, con un umbral de distancia (null = sin umbral). */
export function evaluar(umbral, k) {
  let hits = 0, nom = 0, rech = 0, adv = 0;
  const detalle = DATOS.eval.map((c) => {
    const rec = c.ranking.filter(([, d]) => umbral === null || d <= umbral).slice(0, k).map(([cod]) => cod);
    if (c.tipo === 'nominal') { nom++; if (rec.includes(c.esperado)) hits++; } else { adv++; if (!rec.length) rech++; }
    return { ...c, rec };
  });
  return { hits, nom, rech, adv, detalle };
}

addSims('rag', [{
  tab: 'Umbral',
  title: 'Calibrar la distancia máxima',
  init(el, SIM) {
    const C = SIM.col();
    const S = { u: 0.45, sin: false, k: 3 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Distancia máxima', min: 0.05, max: 0.75, step: 0.01, value: S.u, fmt: (v) => v.toFixed(2).replace('.', ',') }, (v) => { S.u = v; pintar(); });
    SIM.select(row, 'Umbral', [['si', 'Activado'], ['no', 'Sin umbral (None)']], (v) => { S.sin = v === 'no'; pintar(); });
    SIM.slider(row, { label: 'k', min: 1, max: 3, step: 1, value: S.k, fmt: (v) => String(v) }, (v) => { S.k = v; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.5, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Distancia del mejor fragmento de cada caso y el umbral');
    const tabla = document.createElement('div'); el.appendChild(tabla);
    SIM.note(el, 'Cada punto es un caso del conjunto de evaluación: la distancia del fragmento más cercano de su departamento. Verde, preguntas con respuesta (deberían pasar); rojo, preguntas que no deberían recuperar nada. Lo que queda a la izquierda de la línea pasa el filtro. Sin umbral pasa todo; muy estricto, no pasa nada. Con estos diez casos, 0,20 los separa todos, pero el hueco entre el verde más lejano (0,176) y el rojo más cercano (0,261) es estrecho y está medido con muy pocas preguntas. El 0,45 deja margen a los verdes a cambio de dejar pasar ese rojo, que comparte la palabra «piezas» con dos fichas comerciales; lo para el NO_DATA del modelo, la segunda red.');
    function pintar() {
      const r = evaluar(S.sin ? null : S.u, S.k);
      ro.innerHTML = `<span>Hit Rate @ ${S.k} <b data-hit>${r.hits}/${r.nom}</b> (${Math.round((100 * r.hits) / r.nom)} %)</span><span>Rechazo en origen <b data-rechazo>${r.rech}/${r.adv}</b> (${Math.round((100 * r.rech) / r.adv)} %)</span><span>Llamadas al LLM evitadas <b>${r.detalle.filter((c) => !c.rec.length).length}</b> de ${r.detalle.length}</span>`;
      tabla.innerHTML = `<table class="ei-tabla"><thead><tr><th>Tipo</th><th>Pregunta</th><th>Recuperados</th></tr></thead><tbody>${r.detalle.map((c) => {
        const ok = c.tipo === 'nominal' ? c.rec.includes(c.esperado) : !c.rec.length;
        return `<tr><td>${c.tipo.replace(/_/g, ' ')}</td><td class="ei-largo">${esc(c.pregunta)}<br><small>${DEPTOS[c.departamento]}${c.esperado ? ` · esperado ${c.esperado}` : ''}</small></td><td><b style="color:${ok ? C.good : C.bad}">${c.rec.length ? c.rec.join(', ') : '[ ]'}</b></td></tr>`;
      }).join('')}</tbody></table>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const x = (d) => 30 + (w - 60) * (d / 0.8), casos = DATOS.eval;
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(30, h - 24); ctx.lineTo(w - 30, h - 24); ctx.stroke();
      for (let t = 0; t <= 0.8001; t += 0.1) { ctx.fillStyle = C.muted; ctx.fillText(t.toFixed(1).replace('.', ','), x(t), h - 8); }
      casos.forEach((c, i) => {
        const d = c.ranking[0][1], y = 20 + ((h - 60) * i) / (casos.length - 1);
        ctx.fillStyle = c.tipo === 'nominal' ? C.good : C.bad;
        ctx.beginPath(); ctx.arc(x(d), y, 6, 0, 7); ctx.fill();
        ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.fillText(c.pregunta.slice(0, 38) + '…', x(d) + 10 > w - 250 ? x(d) - 250 : x(d) + 10, y + 4); ctx.textAlign = 'center';
      });
      if (!S.sin) {
        ctx.strokeStyle = C.acc; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(x(S.u), 8); ctx.lineTo(x(S.u), h - 24); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = C.acc; ctx.fillText('umbral', x(S.u), 10);
      }
    }
    pintar();
  },
}]);

// ---------- 3. Verificar las citas ----------

/** La verificación determinista de la aplicación sobre la propuesta del modelo. */
export function verificar(p, recuperados) {
  if (p === null) return { estado: 'NO_DATA', citas: [], motivo: 'el JSON no cumple el contrato (Pydantic lo rechaza)' };
  if (p.estado === 'NO_DATA') return { estado: 'NO_DATA', citas: [], motivo: p.citas.length ? 'NO_DATA: se limpian las citas sobrantes' : 'el modelo se abstiene' };
  if (!p.citas.length) return { estado: 'NO_DATA', citas: [], motivo: 'RESPONDIDO sin citas: no se puede comprobar de dónde sale' };
  const fuera = p.citas.filter((c) => !recuperados.includes(c));
  if (fuera.length) return { estado: 'NO_DATA', citas: [], motivo: `cita ${fuera.join(', ')}, que no está entre los fragmentos recuperados` };
  return { estado: 'RESPONDIDO', citas: p.citas, motivo: 'todas las citas están entre los fragmentos recuperados' };
}

const RECUPERADOS = ['TEC-01', 'TEC-04'];
const PROPUESTAS = {
  buena: ['Cita bien', { estado: 'RESPONDIDO', respuesta: 'La Serie Costa: antideslizante de clase 3 para zonas húmedas exteriores.', citas: ['TEC-01'] }],
  inventada: ['Cita inventada', { estado: 'RESPONDIDO', respuesta: 'Recomiendo la Serie Arena, con clase 3.', citas: ['DOC-999'] }],
  sin: ['Responde sin citas', { estado: 'RESPONDIDO', respuesta: 'Cualquier porcelánico rugoso sirve.', citas: [] }],
  fuera: ['Cita un documento real no recuperado', { estado: 'RESPONDIDO', respuesta: 'Puedes ofrecer un 20 % de descuento.', citas: ['GER-01'] }],
  residual: ['NO_DATA con citas', { estado: 'NO_DATA', respuesta: 'El contexto no lo dice.', citas: ['TEC-04'] }],
  roto: ['JSON cortado', null],
  engana: ['Cita bien, dice otra cosa', { estado: 'RESPONDIDO', respuesta: 'La Serie Espejo es ideal para el borde de la piscina.', citas: ['TEC-04'] }],
};

addSims('rag', [{
  tab: 'Citas',
  title: '¿Pasa la verificación de las citas?',
  init(el, SIM) {
    const C = SIM.col();
    const S = { id: 'buena' };
    const row = SIM.row(el);
    SIM.select(row, 'Propuesta del modelo', Object.entries(PROPUESTAS).map(([k, v]) => [k, v[0]]), (v) => { S.id = v; pintar(); });
    const ctx = document.createElement('pre'); ctx.className = 'ei-codigo'; ctx.style.whiteSpace = 'pre-wrap'; el.appendChild(ctx);
    const ro = SIM.readout(el);
    SIM.note(el, 'La pregunta era «¿Qué suelo pongo en el borde de una piscina para no resbalar?» y se recuperaron <b>TEC-01</b> y <b>TEC-04</b>. Pydantic comprueba la forma (estado, respuesta, lista de citas); solo la aplicación sabe qué fragmentos se recuperaron en <i>esta</i> consulta, así que solo ella puede comprobar las citas. Mira la última opción: la cita es válida y la respuesta es falsa. La verificación de citas comprueba que cada fuente citada estaba entre las recuperadas, no que el modelo la haya leído bien.');
    function pintar() {
      const p = PROPUESTAS[S.id][1], v = verificar(p, RECUPERADOS);
      ctx.textContent = `# Recuperados en esta consulta: ${JSON.stringify(RECUPERADOS)}\n# Propuesta del modelo:\n${p === null ? '{"estado": "RESPONDIDO", "respuesta": "La Serie Cos' : JSON.stringify(p, null, 1).replace(/\n\s*/g, ' ')}`;
      ro.innerHTML = `<span>Decisión <b data-verif style="color:${v.estado === 'RESPONDIDO' ? C.good : C.mid}">${v.estado}</b></span><span>Citas que se muestran <b>${v.citas.length ? v.citas.join(', ') : '[ ]'}</b></span><span>Motivo <b>${esc(v.motivo)}</b></span>`;
    }
    pintar();
  },
}]);

// ---------- 4. Trocear ----------

export const FICHA = 'Serie Cumbre (CUM-720-EXT). Pavimento porcelánico de 20 mm de espesor para terrazas y caminos de montaña. Se fabrica en 60x60 y 45x90 con acabado rugoso.\n\nResiste 100 ciclos de hielo y deshielo sin fisuras, según el ensayo de la norma ISO 10545-12. La absorción de agua es inferior al 0,1 %, así que el agua no entra en la pieza ni se congela dentro.\n\nSe coloca sobre grava o sobre soportes regulables, sin adhesivo. Las juntas abiertas de 4 mm dejan que el agua de lluvia se escurra.';
export const CABECERA = '[Producto: Serie Cumbre | Ref: CUM-720-EXT] ';

/**
 * Ventanas de como mucho `tamano` caracteres que avanzan `tamano - solape`, ajustadas para no partir palabras.
 * Devuelve [{ini, fin}] sobre el texto.
 */
export function trocear(texto, tamano, solape) {
  const trozos = [];
  let ini = 0;
  while (ini < texto.length) {
    let fin = Math.min(texto.length, ini + tamano);
    if (fin < texto.length) { const esp = texto.lastIndexOf(' ', fin); if (esp > ini) fin = esp; }
    trozos.push({ ini, fin });
    if (fin >= texto.length) break;
    let sig = Math.max(ini + 1, fin - solape);
    while (sig < fin && texto[sig - 1] !== ' ' && texto[sig - 1] !== '\n') sig++;   // empezar al principio de una palabra
    while (sig < texto.length && /\s/.test(texto[sig])) sig++;                     // sin espacios delante
    ini = sig;
  }
  return trozos;
}

addSims('rag', [{
  tab: 'Trocear',
  title: 'Fragmentos, solapamiento y cabecera',
  init(el, SIM) {
    const C = SIM.col();
    const S = { tam: 160, sol: 0, cab: false };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Tamaño (caracteres)', min: 80, max: 400, step: 10, value: S.tam, fmt: (v) => String(v) }, (v) => { S.tam = v; pintar(); });
    SIM.slider(row, { label: 'Solapamiento (%)', min: 0, max: 40, step: 5, value: S.sol, fmt: (v) => `${v} %` }, (v) => { S.sol = v; pintar(); });
    SIM.select(row, 'Cabecera del documento', [['no', 'No'], ['si', 'Sí, en cada fragmento']], (v) => { S.cab = v === 'si'; pintar(); });
    const ro = SIM.readout(el);
    const caja = document.createElement('div'); caja.className = 'ei-pasos'; el.appendChild(caja);
    SIM.note(el, 'Pregunta de prueba: «¿Cuántos ciclos de hielo aguanta la <b>Serie Cumbre</b>?». Para contestarla bien, un mismo fragmento tiene que tener el dato (<b>100 ciclos</b>) y decir de qué producto habla. Sin cabecera, el fragmento con el dato casi nunca nombra la serie: su embedding no se parece a una pregunta que la menciona. Con trozos pequeños sin solapamiento, además, la frase puede quedar partida. El solapamiento repite el final de un trozo al principio del siguiente; la cabecera pega a cada trozo los datos del documento.');
    function pintar() {
      const solape = Math.round((S.tam * S.sol) / 100), tz = trocear(FICHA, S.tam, solape);
      const bien = tz.filter(({ ini, fin }) => { const t = (S.cab ? CABECERA : '') + FICHA.slice(ini, fin); return t.includes('100 ciclos') && t.includes('Serie Cumbre'); }).length;
      const dato = tz.filter(({ ini, fin }) => FICHA.slice(ini, fin).includes('100 ciclos')).length;
      ro.innerHTML = `<span>Fragmentos <b data-trozos>${tz.length}</b></span><span>Con el dato «100 ciclos» entero <b>${dato}</b></span><span>Con el dato y el nombre del producto <b data-utiles style="color:${bien ? C.good : C.bad}">${bien}</b></span><span>Caracteres repetidos por el solapamiento <b>${tz.slice(1).reduce((s, t, i) => s + Math.max(0, tz[i].fin - t.ini), 0)}</b></span>`;
      caja.innerHTML = tz.map(({ ini, fin }, i) => {
        const txt = FICHA.slice(ini, fin), repe = i > 0 ? Math.max(0, tz[i - 1].fin - ini) : 0;
        const cuerpo = `<span style="background:color-mix(in srgb, ${C.acc} 25%, transparent)">${esc(txt.slice(0, repe))}</span>${esc(txt.slice(repe))}`.replace(/100 ciclos/g, '<b>100 ciclos</b>').replace(/Serie Cumbre/g, '<u>Serie Cumbre</u>');
        return `<p style="border-left:4px solid ${C.cls[i % 5]};padding:4px 10px;margin:6px 0;white-space:pre-wrap"><small>Fragmento ${i + 1}</small><br>${S.cab ? `<i>${esc(CABECERA)}</i>` : ''}${cuerpo}</p>`;
      }).join('');
    }
    pintar();
  },
}]);

// ---------- 5. Búsqueda híbrida ----------

/** Reciprocal Rank Fusion: suma 1 / (k + posición) de cada lista en la que aparece el documento (posición desde 1). */
export function rrf(listas, k = 60) {
  const p = new Map();
  listas.forEach((l, j) => l.forEach((c, i) => {
    if (!p.has(c)) p.set(c, { codigo: c, puntos: 0, pos: listas.map(() => null) });
    const e = p.get(c); e.puntos += 1 / (k + i + 1); e.pos[j] = i + 1;
  }));
  return [...p.values()].sort((a, b) => b.puntos - a.puntos || a.codigo.localeCompare(b.codigo));
}

addSims('rag', [{
  tab: 'Búsqueda híbrida',
  title: 'Semántica + léxica con Reciprocal Rank Fusion',
  init(el, SIM) {
    const C = SIM.col();
    const S = { id: 'coloquial', k: 60 };
    const row = SIM.row(el);
    SIM.select(row, 'Consulta', DATOS.hibrida.map((q) => [q.id, q.consulta]), (v) => { S.id = v; pintar(); });
    SIM.slider(row, { label: 'Constante k', min: 1, max: 100, step: 1, value: S.k, fmt: (v) => String(v) }, (v) => { S.k = v; pintar(); });
    const ro = SIM.readout(el);
    const tabla = document.createElement('div'); el.appendChild(tabla);
    SIM.note(el, 'Aquí el usuario es un jefe de ventas con acceso a técnico y comercial (así hay más documentos donde buscar), y las dos búsquedas llevan ese filtro. La <b>léxica</b> (índice de texto completo, como <code>tsvector</code> en PostgreSQL) exige todas las palabras: con lenguaje coloquial no encuentra nada, con un código exacto acierta. La <b>semántica</b> hace lo contrario: con el código, en este juguete todas las distancias empatan y el orden no significa nada (un modelo real no llega a tanto, pero distingue mal dos referencias parecidas). RRF no compara distancias con puntuaciones (no se pueden comparar): suma 1/(k + posición) de cada lista. Un documento que sale en las dos sube; uno que solo sale en una conserva su parte.');
    function pintar() {
      const q = DATOS.hibrida.find((x) => x.id === S.id), fus = rrf([q.semantico, q.lexico], S.k);
      const pos = (l) => { const i = l.indexOf(q.esperado); return i < 0 ? 'no aparece' : `#${i + 1}`; };
      ro.innerHTML = `<span>Esperado <b>${q.esperado}</b></span><span>Semántica <b>${pos(q.semantico)}</b></span><span>Léxica <b>${pos(q.lexico)}</b></span><span>Híbrida (RRF) <b data-rrf style="color:${fus[0].codigo === q.esperado ? C.good : C.bad}">#${fus.findIndex((e) => e.codigo === q.esperado) + 1}</b></span>`;
      tabla.innerHTML = `<table class="ei-tabla"><thead><tr><th>#</th><th>Documento</th><th>Pos. semántica</th><th>Pos. léxica</th><th>RRF</th></tr></thead><tbody>${fus.slice(0, 5).map((e, i) => `<tr><td>${i + 1}</td><td${e.codigo === q.esperado ? ` style="color:${C.good};font-weight:600"` : ''}>${e.codigo}<br><small>${esc(DOC[e.codigo].titulo)}</small></td><td>${e.pos[0] ?? '—'}${e.pos[0] ? ` <small>1/${S.k + e.pos[0]}</small>` : ''}</td><td>${e.pos[1] ?? '—'}${e.pos[1] ? ` <small>1/${S.k + e.pos[1]}</small>` : ''}</td><td>${e.puntos.toFixed(4).replace('.', ',')}</td></tr>`).join('')}</tbody></table>`;
    }
    pintar();
  },
}]);

// ---------- 6. Índice HNSW ----------

const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
/** Grafo: cada nodo unido a sus m vecinos más cercanos (y al revés), solo entre los nodos dados. */
export function grafo(puntos, nodos, m) {
  const ady = new Map(nodos.map((i) => [i, new Set()]));
  for (const i of nodos) {
    const cerca = nodos.filter((j) => j !== i).sort((a, b) => d2(puntos[i], puntos[a]) - d2(puntos[i], puntos[b])).slice(0, m);
    for (const j of cerca) { ady.get(i).add(j); ady.get(j).add(i); }
  }
  return ady;
}
/** Búsqueda voraz: desde `inicio`, saltar al vecino más cercano a q mientras mejore. Cuenta las distancias calculadas. */
export function voraz(puntos, ady, inicio, q) {
  let actual = inicio, mejor = d2(puntos[inicio], q), calculos = 1;
  const camino = [inicio];
  for (;;) {
    let sig = null;
    for (const v of ady.get(actual)) { calculos++; const d = d2(puntos[v], q); if (d < mejor) { mejor = d; sig = v; } }
    if (sig === null) return { nodo: actual, camino, calculos };
    actual = sig; camino.push(sig);
  }
}

addSims('rag', [{
  tab: 'Índice HNSW',
  title: 'Buscar el vecino más cercano sin mirarlos todos',
  init(el, SIM) {
    const C = SIM.col();
    const S = { m: 4, capas: true, semilla: 3, q: [0.8, 0.25] };
    let P = [], arriba = [], g0 = null, g1 = null;
    const construir = () => {
      const r = SIM.rng(S.semilla); P = Array.from({ length: 400 }, () => [r(), r()]);
      arriba = P.map((_, i) => i).filter((i) => i % 16 === 0);
      g0 = grafo(P, P.map((_, i) => i), S.m); g1 = grafo(P, arriba, S.m);
    };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Conexiones por nodo (m)', min: 2, max: 10, step: 1, value: S.m, fmt: (v) => String(v) }, (v) => { S.m = v; construir(); pintar(); });
    SIM.select(row, 'Capas', [['si', 'Dos capas (HNSW)'], ['no', 'Una capa']], (v) => { S.capas = v === 'si'; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Otra consulta', () => { const r = SIM.rng(Date.now() % 100000); S.q = [r(), r()]; pintar(); });
    SIM.button(row2, 'Otros datos', () => { S.semilla++; construir(); pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.62, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Puntos, grafo y camino de la búsqueda');
    cv.cv.addEventListener('click', (e) => { const [x, y] = cv.pos(e); S.q = [(x - 10) / (cv.w - 20), (y - 10) / (cv.h - 20)]; pintar(); });
    SIM.note(el, 'Cada punto es un vector (aquí en 2 dimensiones para poder verlo; en la realidad, 1024). Haz clic para poner la pregunta. Sin índice, la base de datos calcula la distancia a los 400 (<i>Seq Scan</i>). Con el grafo, salta de vecino en vecino hacia la pregunta y para cuando ningún vecino está más cerca: calcula muchas menos distancias. En HNSW la capa de arriba, con pocos nodos y saltos largos, lleva rápido a la zona buena. El precio: a veces para en un nodo que no es el más cercano de verdad. Es una búsqueda <b>aproximada</b>. Los índices reales exploran varios candidatos a la vez (el parámetro <code>ef_search</code> de pgvector) para fallar mucho menos.');
    let res = null;
    function pintar() {
      const exacto = P.reduce((b, p, i) => (d2(p, S.q) < d2(P[b], S.q) ? i : b), 0);
      let ini = 0, calc = 0, camino1 = [];
      if (S.capas) { const r1 = voraz(P, g1, arriba[0], S.q); ini = r1.nodo; calc += r1.calculos; camino1 = r1.camino; }
      const r0 = voraz(P, g0, ini, S.q); calc += r0.calculos;
      res = { exacto, nodo: r0.nodo, camino0: r0.camino, camino1 };
      ro.innerHTML = `<span>Distancias calculadas <b data-calculos>${calc}</b> de ${P.length}</span><span>Encontrado <b data-encontrado style="color:${r0.nodo === exacto ? C.good : C.bad}">${r0.nodo === exacto ? 'el más cercano' : 'uno cercano, no el mejor'}</b></span><span>Saltos <b>${camino1.length + r0.camino.length - (S.capas ? 2 : 1)}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      if (!res) return;
      const X = (p) => 10 + p[0] * (w - 20), Y = (p) => 10 + p[1] * (h - 20);
      ctx.strokeStyle = C.line; ctx.lineWidth = 0.6; ctx.beginPath();
      for (const [i, vs] of g0) for (const j of vs) if (i < j) { ctx.moveTo(X(P[i]), Y(P[i])); ctx.lineTo(X(P[j]), Y(P[j])); }
      ctx.stroke();
      if (S.capas) {
        ctx.strokeStyle = C.c3; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2; ctx.beginPath();
        for (const [i, vs] of g1) for (const j of vs) if (i < j) { ctx.moveTo(X(P[i]), Y(P[i])); ctx.lineTo(X(P[j]), Y(P[j])); }
        ctx.stroke(); ctx.globalAlpha = 1;
      }
      P.forEach((p, i) => { ctx.fillStyle = S.capas && i % 16 === 0 ? C.c3 : C.muted; ctx.beginPath(); ctx.arc(X(p), Y(p), S.capas && i % 16 === 0 ? 3.5 : 2, 0, 7); ctx.fill(); });
      const linea = (cam, col) => { ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); cam.forEach((i, k) => (k ? ctx.lineTo(X(P[i]), Y(P[i])) : ctx.moveTo(X(P[i]), Y(P[i])))); ctx.stroke(); };
      if (S.capas) linea(res.camino1, C.c3);
      linea(res.camino0, C.c1); ctx.lineWidth = 1;
      ctx.fillStyle = C.good; ctx.beginPath(); ctx.arc(X(P[res.exacto]), Y(P[res.exacto]), 7, 0, 7); ctx.fill();
      ctx.fillStyle = C.c1; ctx.beginPath(); ctx.arc(X(P[res.nodo]), Y(P[res.nodo]), 5, 0, 7); ctx.fill();
      ctx.fillStyle = C.bad; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✕', X(S.q), Y(S.q));
    }
    construir(); pintar();
  },
}]);

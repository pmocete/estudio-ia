// Simuladores del tema 7 de PIA·A: cómo encuentra un diccionario una clave, contar palabras, JSON y estructuras anidadas.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Ejemplos de JSON y accesos anidados generados ejecutando Python (json.dumps / json.loads / eval)
export const DATOS = {"ejemplos": [{"nombre": "Diccionario sencillo", "py": "{\"modelo\": \"knn\", \"k\": 5, \"activo\": True}", "json": "{\n  \"modelo\": \"knn\",\n  \"k\": 5,\n  \"activo\": true\n}", "json_utf": "{\n  \"modelo\": \"knn\",\n  \"k\": 5,\n  \"activo\": true\n}", "vuelta": "{'modelo': 'knn', 'k': 5, 'activo': True}", "igual": true}, {"nombre": "None, True y False", "py": "{\"pesos\": None, \"normalizar\": False, \"umbral\": 0.5}", "json": "{\n  \"pesos\": null,\n  \"normalizar\": false,\n  \"umbral\": 0.5\n}", "json_utf": "{\n  \"pesos\": null,\n  \"normalizar\": false,\n  \"umbral\": 0.5\n}", "vuelta": "{'pesos': None, 'normalizar': False, 'umbral': 0.5}", "igual": true}, {"nombre": "Tupla", "py": "{\"forma\": (150, 4)}", "json": "{\n  \"forma\": [\n    150,\n    4\n  ]\n}", "json_utf": "{\n  \"forma\": [\n    150,\n    4\n  ]\n}", "vuelta": "{'forma': [150, 4]}", "igual": false}, {"nombre": "Claves numéricas", "py": "{0: \"setosa\", 1: \"versicolor\", 2: \"virginica\"}", "json": "{\n  \"0\": \"setosa\",\n  \"1\": \"versicolor\",\n  \"2\": \"virginica\"\n}", "json_utf": "{\n  \"0\": \"setosa\",\n  \"1\": \"versicolor\",\n  \"2\": \"virginica\"\n}", "vuelta": "{'0': 'setosa', '1': 'versicolor', '2': 'virginica'}", "igual": false}, {"nombre": "Acentos", "py": "{\"clase\": \"pájaro\", \"año\": 2026}", "json": "{\n  \"clase\": \"p\\u00e1jaro\",\n  \"a\\u00f1o\": 2026\n}", "json_utf": "{\n  \"clase\": \"pájaro\",\n  \"año\": 2026\n}", "vuelta": "{'clase': 'pájaro', 'año': 2026}", "igual": true}, {"nombre": "Lista de diccionarios", "py": "[{\"id\": 1, \"ok\": True}, {\"id\": 2, \"ok\": False}]", "json": "[\n  {\n    \"id\": 1,\n    \"ok\": true\n  },\n  {\n    \"id\": 2,\n    \"ok\": false\n  }\n]", "json_utf": "[\n  {\n    \"id\": 1,\n    \"ok\": true\n  },\n  {\n    \"id\": 2,\n    \"ok\": false\n  }\n]", "vuelta": "[{'id': 1, 'ok': True}, {'id': 2, 'ok': False}]", "igual": true}, {"nombre": "Conjunto", "py": "{\"clases\": {\"gato\", \"perro\"}}", "error": "TypeError: Object of type set is not JSON serializable"}, {"nombre": "NaN", "py": "{\"error\": float(\"nan\")}", "json": "{\n  \"error\": NaN\n}", "json_utf": "{\n  \"error\": NaN\n}", "vuelta": "{'error': nan}", "igual": false}], "datos": "{\n  \"proyecto\": \"flores\",\n  \"clases\": [\n    \"setosa\",\n    \"versicolor\",\n    \"virginica\"\n  ],\n  \"experimentos\": [\n    {\n      \"modelo\": \"knn\",\n      \"params\": {\n        \"k\": 5\n      },\n      \"exactitudes\": [\n        0.93,\n        0.95\n      ]\n    },\n    {\n      \"modelo\": \"arbol\",\n      \"params\": {\n        \"profundidad\": 3\n      },\n      \"exactitudes\": [\n        0.9,\n        0.88\n      ]\n    }\n  ]\n}", "datos_py": "{'proyecto': 'flores', 'clases': ['setosa', 'versicolor', 'virginica'], 'experimentos': [{'modelo': 'knn', 'params': {'k': 5}, 'exactitudes': [0.93, 0.95]}, {'modelo': 'arbol', 'params': {'profundidad': 3}, 'exactitudes': [0.9, 0.88]}]}", "accesos": [{"expr": "datos[\"clases\"][-1]", "pasos": [{"expr": "datos", "tipo": "dict", "valor": "{'proyecto': 'flores', 'clases': ['setosa', 'versicolor', 'virginic…"}, {"expr": "datos[\"clases\"]", "tipo": "list", "valor": "['setosa', 'versicolor', 'virginica']"}, {"expr": "datos[\"clases\"][-1]", "tipo": "str", "valor": "'virginica'"}]}, {"expr": "datos[\"experimentos\"][1][\"modelo\"]", "pasos": [{"expr": "datos", "tipo": "dict", "valor": "{'proyecto': 'flores', 'clases': ['setosa', 'versicolor', 'virginic…"}, {"expr": "datos[\"experimentos\"]", "tipo": "list", "valor": "[{'modelo': 'knn', 'params': {'k': 5}, 'exactitudes': [0.93, 0.95]}…"}, {"expr": "datos[\"experimentos\"][1]", "tipo": "dict", "valor": "{'modelo': 'arbol', 'params': {'profundidad': 3}, 'exactitudes': [0…"}, {"expr": "datos[\"experimentos\"][1][\"modelo\"]", "tipo": "str", "valor": "'arbol'"}]}, {"expr": "datos[\"experimentos\"][0][\"params\"][\"k\"]", "pasos": [{"expr": "datos", "tipo": "dict", "valor": "{'proyecto': 'flores', 'clases': ['setosa', 'versicolor', 'virginic…"}, {"expr": "datos[\"experimentos\"]", "tipo": "list", "valor": "[{'modelo': 'knn', 'params': {'k': 5}, 'exactitudes': [0.93, 0.95]}…"}, {"expr": "datos[\"experimentos\"][0]", "tipo": "dict", "valor": "{'modelo': 'knn', 'params': {'k': 5}, 'exactitudes': [0.93, 0.95]}"}, {"expr": "datos[\"experimentos\"][0][\"params\"]", "tipo": "dict", "valor": "{'k': 5}"}, {"expr": "datos[\"experimentos\"][0][\"params\"][\"k\"]", "tipo": "int", "valor": "5"}]}, {"expr": "datos[\"experimentos\"][1][\"exactitudes\"][0]", "pasos": [{"expr": "datos", "tipo": "dict", "valor": "{'proyecto': 'flores', 'clases': ['setosa', 'versicolor', 'virginic…"}, {"expr": "datos[\"experimentos\"]", "tipo": "list", "valor": "[{'modelo': 'knn', 'params': {'k': 5}, 'exactitudes': [0.93, 0.95]}…"}, {"expr": "datos[\"experimentos\"][1]", "tipo": "dict", "valor": "{'modelo': 'arbol', 'params': {'profundidad': 3}, 'exactitudes': [0…"}, {"expr": "datos[\"experimentos\"][1][\"exactitudes\"]", "tipo": "list", "valor": "[0.9, 0.88]"}, {"expr": "datos[\"experimentos\"][1][\"exactitudes\"][0]", "tipo": "float", "valor": "0.9"}]}, {"expr": "datos[\"experimentos\"][0][\"params\"][\"profundidad\"]", "pasos": [{"expr": "datos", "tipo": "dict", "valor": "{'proyecto': 'flores', 'clases': ['setosa', 'versicolor', 'virginic…"}, {"expr": "datos[\"experimentos\"]", "tipo": "list", "valor": "[{'modelo': 'knn', 'params': {'k': 5}, 'exactitudes': [0.93, 0.95]}…"}, {"expr": "datos[\"experimentos\"][0]", "tipo": "dict", "valor": "{'modelo': 'knn', 'params': {'k': 5}, 'exactitudes': [0.93, 0.95]}"}, {"expr": "datos[\"experimentos\"][0][\"params\"]", "tipo": "dict", "valor": "{'k': 5}"}, {"expr": "datos[\"experimentos\"][0][\"params\"][\"profundidad\"]", "error": "KeyError: 'profundidad'"}]}, {"expr": "datos[\"experimentos\"][2]", "pasos": [{"expr": "datos", "tipo": "dict", "valor": "{'proyecto': 'flores', 'clases': ['setosa', 'versicolor', 'virginic…"}, {"expr": "datos[\"experimentos\"]", "tipo": "list", "valor": "[{'modelo': 'knn', 'params': {'k': 5}, 'exactitudes': [0.93, 0.95]}…"}, {"expr": "datos[\"experimentos\"][2]", "error": "IndexError: list index out of range"}]}, {"expr": "datos[\"clases\"][\"setosa\"]", "pasos": [{"expr": "datos", "tipo": "dict", "valor": "{'proyecto': 'flores', 'clases': ['setosa', 'versicolor', 'virginic…"}, {"expr": "datos[\"clases\"]", "tipo": "list", "valor": "['setosa', 'versicolor', 'virginica']"}, {"expr": "datos[\"clases\"][\"setosa\"]", "error": "TypeError: list indices must be integers or slices, not str"}]}, {"expr": "datos.get(\"autor\", \"sin autor\")", "pasos": [{"expr": "datos", "tipo": "dict", "valor": "{'proyecto': 'flores', 'clases': ['setosa', 'versicolor', 'virginic…"}, {"expr": "datos.get(\"autor\", \"sin autor\")", "tipo": "str", "valor": "'sin autor'"}]}]};

// ---------- 1. Lista frente a diccionario: cómo se busca ----------

/** Hash de juguete (el de Python es otro, y cambia en cada ejecución para los textos). */
export const hashJuguete = (s) => [...s].reduce((h, ch) => (h * 53 + ch.codePointAt(0)) % 1000003, 11);
export const PALABRAS = ['gato', 'perro', 'pájaro', 'zorro', 'lince', 'oso', 'lobo', 'búho', 'tejón', 'nutria', 'erizo', 'corzo'];
/** Tamaño de la tabla: como en CPython, nunca se llena más de 2/3 (si no, crece a la siguiente potencia de 2). */
export const tamano = (n) => { let t = 8; while (n > (2 * t) / 3) t *= 2; return t; };
/** Tabla con direccionamiento abierto: si la casilla está ocupada, prueba la siguiente (como idea; Python usa otra secuencia de prueba). */
export function construir(claves, n = tamano(claves.length)) {
  const tabla = Array(n).fill(null);
  for (const k of claves) { let i = hashJuguete(k) % n; while (tabla[i] !== null) i = (i + 1) % n; tabla[i] = k; }
  return tabla;
}
export function buscarEnTabla(tabla, k) {
  const n = tabla.length; let i = hashJuguete(k) % n; const visitadas = [];
  while (true) { visitadas.push(i); if (tabla[i] === null) return { encontrada: false, visitadas }; if (tabla[i] === k) return { encontrada: true, visitadas }; i = (i + 1) % n; }
}

registerTopic({
  id: 'diccionarios',
  simTab: 'Buscar una clave',
  simTitle: 'Lista contra diccionario: cuántas comparaciones',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { n: 8, k: 'lince' };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Elementos guardados', min: 2, max: PALABRAS.length, step: 1, value: S.n }, (v) => { S.n = v; pintar(); });
    const sel = SIM.select(row, 'Buscar', [...PALABRAS, 'ciervo'].map((p) => [p, p]), (v) => { S.k = v; pintar(); });
    sel.value = S.k;
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.62, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'A la izquierda una lista recorrida elemento a elemento; a la derecha una tabla hash que salta a la casilla calculada');
    SIM.note(el, 'Para saber si algo está en una <b>lista</b>, Python la recorre comparando uno a uno: con un millón de elementos, hasta un millón de comparaciones. Un <b>diccionario</b> (o un conjunto) calcula un número a partir de la clave, su <i>hash</i>, y salta directamente a esa casilla. Si está ocupada por otra clave (un <i>choque</i>), prueba otra. Como la tabla nunca se llena más de dos tercios (cuando se llena, crece), en promedio bastan una o dos comparaciones, tenga los elementos que tenga. Por eso las claves tienen que ser inmutables: si cambiaran, su hash cambiaría y no se encontrarían. (Esquema simplificado: el hash y la forma de resolver choques de Python son otros.)');
    function pintar() {
      const claves = PALABRAS.slice(0, S.n), tabla = construir(claves);
      const iL = claves.indexOf(S.k), compLista = iL >= 0 ? iL + 1 : claves.length;
      const r = buscarEnTabla(tabla, S.k);
      ro.innerHTML = `<span>Lista: <b data-lista>${compLista}</b> comparaciones (${iL >= 0 ? 'encontrada' : 'no está'})</span><span>Diccionario: hash → casilla ${hashJuguete(S.k) % tabla.length}, <b data-dict>${r.visitadas.length}</b> casilla${r.visitadas.length > 1 ? 's' : ''} mirada${r.visitadas.length > 1 ? 's' : ''} (${r.encontrada ? 'encontrada' : 'no está'})</span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const claves = PALABRAS.slice(0, S.n), tabla = construir(claves), r = buscarEnTabla(tabla, S.k);
      const iL = claves.indexOf(S.k), hasta = iL >= 0 ? iL : claves.length - 1;
      ctx.textBaseline = 'middle';
      // lista
      const fl = Math.min(22, (h - 30) / PALABRAS.length), xl = 8, wl = w * 0.32;
      const n0 = tabla.length, ft0 = Math.min(22, (h - 30) / n0);
      ctx.font = `${Math.max(8, Math.min(12, Math.min(fl, ft0) * 0.75))}px system-ui, sans-serif`;
      ctx.fillStyle = C.muted; ctx.textAlign = 'left'; ctx.fillText('lista', xl, 10);
      claves.forEach((k, i) => {
        const y = 22 + i * fl; const mirada = i <= hasta;
        ctx.fillStyle = k === S.k ? C.good : mirada ? C.c2 : C.mist; ctx.globalAlpha = mirada ? 0.8 : 1; ctx.fillRect(xl, y, wl, fl - 3); ctx.globalAlpha = 1;
        ctx.fillStyle = mirada ? '#fff' : C.ink; ctx.fillText(`${i}  ${k}`, xl + 6, y + (fl - 3) / 2);
      });
      // tabla hash
      const n = tabla.length, ft = ft0, xt = w * 0.56, wt = w * 0.42;
      ctx.fillStyle = C.muted; ctx.fillText('diccionario', xt, 10);
      tabla.forEach((k, i) => {
        const y = 22 + i * ft, vis = r.visitadas.includes(i);
        ctx.fillStyle = k === S.k && vis ? C.good : vis ? C.c2 : k ? C.c1 : C.mist; ctx.globalAlpha = k || vis ? 0.75 : 1; ctx.fillRect(xt, y, wt, ft - 3); ctx.globalAlpha = 1;
        ctx.fillStyle = k || vis ? '#fff' : C.muted; ctx.fillText(`${String(i).padStart(2)}  ${k ?? '(vacía)'}`, xt + 6, y + (ft - 3) / 2);
      });
      // flecha desde el nombre buscado hasta la casilla
      const yc = 22 + (hashJuguete(S.k) % n) * ft + (ft - 3) / 2;
      ctx.strokeStyle = C.c2; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xt - 30, yc); ctx.lineTo(xt - 4, yc); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xt - 4, yc); ctx.lineTo(xt - 10, yc - 4); ctx.lineTo(xt - 10, yc + 4); ctx.fillStyle = C.c2; ctx.fill();
      ctx.textAlign = 'right'; ctx.fillStyle = C.ink; ctx.fillText('hash', xt - 33, yc);
    }
    pintar();
  },
});

// ---------- 2. Contar palabras y vocabulario ----------

/** Pasos al contar: [{palabra, cuentas (copia), nueva}] y el vocabulario. Map, como un dict de Python: conserva el orden de inserción con cualquier clave. */
export function contar(texto) {
  const palabras = texto.trim().split(/\s+/).filter(Boolean), cuentas = new Map(), vocab = new Map(), pasos = [];
  for (const p of palabras) {
    const nueva = !cuentas.has(p);
    cuentas.set(p, (cuentas.get(p) ?? 0) + 1);
    if (!vocab.has(p)) vocab.set(p, vocab.size);
    pasos.push({ palabra: p, nueva, cuentas: new Map(cuentas) });
  }
  return { palabras, pasos, cuentas, vocab };
}
const reprStr = (k) => (k.includes("'") && !k.includes('"') ? `"${k}"` : `'${k.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);
const reprDict = (m) => `{${[...m].map(([k, v]) => `${reprStr(k)}: ${v}`).join(', ')}}`;

addSims('diccionarios', [{
  tab: 'Contar',
  title: 'cuentas[p] = cuentas.get(p, 0) + 1',
  init(el, SIM) {
    const C = SIM.col();
    const S = { texto: 'el robot mira la mesa y el robot coge la taza de la mesa', i: -1 };
    const row = SIM.row(el);
    const w = document.createElement('div'); w.className = 'ctrl';
    w.innerHTML = '<label for="ei-texto"><span>Texto</span></label><input id="ei-texto" type="text" spellcheck="false" autocomplete="off">';
    row.appendChild(w); const inp = w.querySelector('input'); inp.value = S.texto;
    inp.addEventListener('input', () => { S.texto = inp.value; S.i = -1; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Siguiente palabra', () => { const n = contar(S.texto).pasos.length; S.i = Math.min(n - 1, S.i + 1); pintar(); });
    SIM.button(row2, 'Contar todo', () => { S.i = contar(S.texto).pasos.length - 1; pintar(); });
    SIM.button(row2, 'Empezar de nuevo', () => { S.i = -1; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.32, (ctx, w2, h) => dibujar(ctx, w2, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Barras con cuántas veces aparece cada palabra');
    const voc = document.createElement('p'); voc.className = 'note'; el.appendChild(voc);
    SIM.note(el, 'Para cada palabra, <code>cuentas.get(p, 0)</code> da lo que llevábamos (o 0 si es la primera vez) y se le suma 1. El diccionario guarda las claves en el orden en que aparecieron por primera vez. Asignar a cada palabra nueva el siguiente número da un <b>vocabulario</b>: el texto se convierte en una lista de números. Es la idea del primer paso de un modelo de lenguaje (los actuales numeran trozos de palabra, <i>tokens</i>, en vez de palabras enteras).');
    function pintar() {
      const r = contar(S.texto), paso = S.i >= 0 ? r.pasos[S.i] : null, cuentas = paso ? paso.cuentas : new Map();
      ro.innerHTML = paso
        ? `<span>Palabra ${S.i + 1} de ${r.palabras.length}: <b>${esc(paso.palabra)}</b> ${paso.nueva ? '(clave nueva: get da 0)' : `(ya estaba: get da ${cuentas.get(paso.palabra) - 1})`}</span><span>cuentas = <b data-cuentas>${esc(reprDict(cuentas))}</b></span>`
        : `<span>${r.palabras.length} palabras. Pulsa «Siguiente palabra».</span><span>cuentas = <b data-cuentas>{}</b></span>`;
      const vocab = new Map(); r.palabras.slice(0, S.i + 1).forEach((p) => { if (!vocab.has(p)) vocab.set(p, vocab.size); });
      voc.innerHTML = `vocabulario = <code>${esc(reprDict(vocab))}</code><br>texto como números = <code>[${r.palabras.slice(0, S.i + 1).map((p) => vocab.get(p)).join(', ')}]</code>`;
      cv.redraw();
    }
    function dibujar(ctx, w2, h) {
      const r = contar(S.texto), paso = S.i >= 0 ? r.pasos[S.i] : null, cuentas = paso ? paso.cuentas : new Map();
      const ks = [...r.cuentas.keys()].slice(0, 40), max = Math.max(1, ...r.cuentas.values()), bw = (w2 - 20) / Math.max(ks.length, 1);
      const cabe = Math.max(1, Math.floor(bw / 7));
      ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ks.forEach((k, i) => {
        const v = cuentas.get(k) ?? 0, bh = (v / max) * (h - 40), x = 10 + i * bw;
        ctx.fillStyle = paso && k === paso.palabra ? C.c2 : C.c1; ctx.globalAlpha = 0.8; ctx.fillRect(x + Math.min(3, bw * 0.1), h - 22 - bh, Math.max(1, bw - 2 * Math.min(3, bw * 0.1)), bh); ctx.globalAlpha = 1;
        ctx.fillStyle = C.ink; if (v) ctx.fillText(String(v), x + bw / 2, h - 36 - bh);
        ctx.fillStyle = C.muted; ctx.fillText(k.length > cabe ? k.slice(0, Math.max(1, cabe - 1)) + '…' : k, x + bw / 2, h - 16);
      });
    }
    pintar();
  },
}]);

// ---------- 3. JSON ----------

addSims('diccionarios', [{
  tab: 'JSON',
  title: 'De Python a JSON y vuelta',
  init(el, SIM) {
    const S = { i: 0, utf: false };
    const row = SIM.row(el);
    SIM.select(row, 'Valor de Python', DATOS.ejemplos.map((e, i) => [i, esc(e.nombre)]), (v) => { S.i = +v; pintar(); });
    SIM.select(row, 'ensure_ascii', [['true', 'True (por defecto)'], ['false', 'False']], (v) => { S.utf = v === 'false'; pintar(); });
    const caja = document.createElement('div'); caja.className = 'ei-json'; el.appendChild(caja);
    const ro = SIM.readout(el);
    SIM.note(el, 'JSON es <b>texto</b>, con reglas más estrictas que Python: comillas dobles siempre, <code>true</code>/<code>false</code>/<code>null</code> en minúscula, las claves solo pueden ser textos y no hay tuplas ni conjuntos. Por eso un viaje de ida y vuelta (<code>json.loads(json.dumps(x))</code>) no siempre devuelve lo mismo. Todo lo que muestra el simulador se ha obtenido ejecutando el módulo <code>json</code> de Python.');
    function pintar() {
      const e = DATOS.ejemplos[S.i];
      caja.innerHTML = `<div><small>Python</small><pre class="ei-codigo">${esc(e.py)}</pre></div>
        <div><small>json.dumps(x, indent=2${S.utf ? ', ensure_ascii=False' : ''})</small><pre class="ei-codigo" data-json>${esc(e.error ?? (S.utf ? e.json_utf : e.json))}</pre></div>
        <div><small>json.loads(texto)</small><pre class="ei-codigo">${esc(e.error ? '—' : e.vuelta)}</pre></div>`;
      const msg = e.error ? `<b style="color:var(--bad)" data-ida>${esc(e.error)}</b>`
        : e.igual ? '<b data-ida style="color:var(--good)">vuelve igual</b>'
        : `<b data-ida style="color:var(--bad)">no vuelve igual</b>${e.nombre === 'NaN' ? ' (NaN no es JSON estándar, y además nan != nan)' : ''}`;
      ro.innerHTML = `<span>Ida y vuelta: ${msg}</span>`;
    }
    pintar();
  },
}]);

// ---------- 4. Estructuras anidadas ----------

addSims('diccionarios', [{
  tab: 'Anidados',
  title: 'Un acceso cada vez',
  init(el, SIM) {
    const S = { i: 0 };
    const caja = document.createElement('div'); caja.className = 'ei-anidado'; el.appendChild(caja);
    const izq = document.createElement('div'); caja.appendChild(izq);
    izq.innerHTML = `<small>datos</small><pre class="ei-codigo">${esc(DATOS.datos)}</pre>`;
    const der = document.createElement('div'); caja.appendChild(der);
    const row = SIM.row(der);
    SIM.select(row, 'Acceso', DATOS.accesos.map((a, i) => [i, esc(a.expr)]), (v) => { S.i = +v; pintar(); });
    const tabla = document.createElement('div'); der.appendChild(tabla);
    SIM.note(el, 'Cada corchete se aplica al resultado del anterior: primero hay que saber <b>qué tipo</b> tienes en la mano. A un diccionario se le pide una clave; a una lista, una posición. Pedir una clave que no existe da <code>KeyError</code>; una posición que no existe, <code>IndexError</code>; y una clave de texto a una lista, <code>TypeError</code>. (Mostrado en formato JSON; los resultados vienen de ejecutar cada acceso en Python.)');
    function pintar() {
      const a = DATOS.accesos[S.i];
      tabla.innerHTML = `<table class="ei-tabla"><thead><tr><th>Expresión</th><th>Tipo</th><th>Valor</th></tr></thead><tbody>${a.pasos.map((p, k) => p.error
        ? `<tr><td><code>${esc(p.expr)}</code></td><td colspan="2" class="ei-mal" data-final><code>${esc(p.error)}</code></td></tr>`
        : `<tr><td><code>${esc(p.expr)}</code></td><td><code>${p.tipo}</code></td><td ${k === a.pasos.length - 1 ? 'data-final' : ''}><code>${esc(p.valor)}</code></td></tr>`).join('')}</tbody></table>`;
    }
    pintar();
  },
}]);

// Simuladores del tema 8 de SBD: un patio de consultas de MongoDB, el ObjectId por dentro y el orden con tipos mezclados.
import { registerTopic, addSims } from './registro.js';

// ---------- Datos: los mismos 12 pedidos que public/datasets/sbd/minimongo.py ----------

const t = (a, m, d) => new Date(Date.UTC(a, m - 1, d));
export const PEDIDOS = [
  { _id: 1001, cliente: 'Lucía Ferrer', ciudad: 'Valencia', estado: 'entregado', total: 184.5, lineas: [{ producto: 'Portátil', uds: 1 }, { producto: 'Ratón', uds: 2 }], etiquetas: ['urgente'], entrega: { fecha: t(2026, 10, 2), intentos: 1 }, creado: t(2026, 9, 30) },
  { _id: 1002, cliente: 'Joan Ribes', ciudad: 'Alicante', estado: 'en ruta', total: 62.0, lineas: [{ producto: 'Vacunas', uds: 40 }], etiquetas: ['frio', 'urgente'], temperatura_max_c: 8, creado: t(2026, 10, 1) },
  { _id: 1003, cliente: 'Marta Gil', ciudad: 'Valencia', estado: 'entregado', total: 35.9, lineas: [{ producto: 'Lámpara', uds: 1 }], etiquetas: [], entrega: { fecha: t(2026, 10, 3), intentos: 2 }, creado: t(2026, 10, 1) },
  { _id: 1004, cliente: 'Iván Soler', ciudad: 'Murcia', estado: 'pendiente', total: 410.0, lineas: [{ producto: 'Monitor', uds: 2 }, { producto: 'Cable HDMI', uds: 2 }], etiquetas: ['fragil'], creado: t(2026, 10, 2) },
  { _id: 1005, cliente: 'Nuria Vidal', ciudad: 'Madrid', estado: 'entregado', total: '54.90', lineas: [{ producto: 'Libro', uds: 3 }], etiquetas: [], entrega: { fecha: t(2026, 10, 5), intentos: 1 }, creado: t(2026, 10, 2) },
  { _id: 1006, cliente: 'Pau Climent', ciudad: 'Castellón', estado: 'cancelado', total: 0.0, lineas: [], etiquetas: [], creado: t(2026, 10, 3) },
  { _id: 1007, cliente: 'Elena Ruiz', ciudad: 'Sevilla', estado: 'entregado', total: 129.0, lineas: [{ producto: 'Silla', uds: 2 }], etiquetas: ['fragil', 'urgente'], entrega: { fecha: t(2026, 10, 7), intentos: 3 }, creado: t(2026, 10, 3) },
  { _id: 1008, cliente: 'Joan Ribes', ciudad: 'Alicante', estado: 'entregado', total: 88.4, lineas: [{ producto: 'Insulina', uds: 12 }], etiquetas: ['frio'], temperatura_max_c: 6, entrega: { fecha: t(2026, 10, 6), intentos: 1 }, creado: t(2026, 10, 4) },
  { _id: 1009, cliente: 'Andrea Mas', ciudad: 'Valencia', estado: 'en ruta', total: 23.5, lineas: [{ producto: 'Ratón', uds: 1 }], etiquetas: [], creado: t(2026, 10, 5) },
  { _id: 1010, cliente: 'Sergio Polo', ciudad: 'Madrid', estado: 'Entregado', total: 310.0, lineas: [{ producto: 'Impresora', uds: 1 }, { producto: 'Tóner', uds: 4 }], etiquetas: ['urgente'], entrega: { fecha: t(2026, 10, 8), intentos: 1 }, creado: t(2026, 10, 5) },
  { _id: 1011, cliente: 'Lucía Ferrer', ciudad: 'Valencia', estado: 'pendiente', total: '17', lineas: [{ producto: 'Cable HDMI', uds: 1 }], etiquetas: [], creado: t(2026, 10, 6) },
  { _id: 1012, cliente: 'Carmen Ortiz', ciudad: 'Murcia', estado: 'entregado', total: 76.0, lineas: [{ producto: 'Vacunas', uds: 10 }, { producto: 'Nevera portátil', uds: 1 }], etiquetas: ['frio'], temperatura_max_c: 8, entrega: { fecha: t(2026, 10, 9), intentos: 2 }, creado: t(2026, 10, 7) },
];

// ---------- Un MongoDB de juguete: tipos, filtros, proyección y orden ----------

export const tipo = (v) => v === null || v === undefined ? 'null' : typeof v === 'boolean' ? 'bool' : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'double') : typeof v === 'string' ? 'string' : v instanceof Date ? 'date' : Array.isArray(v) ? 'array' : 'object';
const FAM = { null: 1, int: 2, double: 2, string: 3, object: 4, array: 5, bool: 8, date: 9 };
const fam = (v) => FAM[tipo(v)];
/** Compara dos valores con el orden de BSON: primero por tipo (null < números < texto < objeto < array < bool < fecha), luego por valor. */
export function comparar(a, b) {
  const fa = fam(a), fb = fam(b);
  if (fa !== fb) return fa - fb;
  if (fa === 1) return 0;
  if (fa === 5) { for (let i = 0; i < Math.min(a.length, b.length); i++) { const c = comparar(a[i], b[i]); if (c) return c; } return a.length - b.length; }
  if (fa === 4) return comparar(JSON.stringify(a), JSON.stringify(b));
  const x = a instanceof Date ? +a : a, y = b instanceof Date ? +b : b;
  return x < y ? -1 : x > y ? 1 : 0;
}
const igualQue = (a, b) => a !== null && a !== undefined && fam(a) === fam(b) && comparar(a, b) === 0;

function valores(doc, ruta) {
  let act = [doc];
  for (const p of ruta.split('.')) {
    const sig = [];
    for (const x of act) {
      if (Array.isArray(x)) { if (/^\d+$/.test(p) && +p < x.length) sig.push(x[+p]); for (const e of x) if (e && typeof e === 'object' && !Array.isArray(e) && !(e instanceof Date) && p in e) sig.push(e[p]); }
      else if (x && typeof x === 'object' && !(x instanceof Date) && p in x) sig.push(x[p]);
    }
    act = sig;
  }
  return act;
}
const candidatos = (vs) => vs.flatMap((v) => (Array.isArray(v) ? [v, ...v] : [v]));
const esExpr = (c) => c && typeof c === 'object' && !Array.isArray(c) && !(c instanceof Date) && Object.keys(c).length > 0 && Object.keys(c).every((k) => k.startsWith('$'));
const igual = (cands, v) => (v === null ? cands.length === 0 || cands.some((c) => c === null) : cands.some((c) => igualQue(c, v)));

function cumpleCampo(doc, ruta, cond) {
  const vs = valores(doc, ruta), cs = candidatos(vs);
  if (!esExpr(cond)) {
    if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof Date) && Object.keys(cond).some((k) => k.startsWith('$'))) throw new Error(`No se pueden mezclar operadores y campos en la condición de «${ruta}»`);
    return igual(cs, cond);
  }
  for (const [op, arg] of Object.entries(cond)) {
    let ok;
    if (op === '$eq') ok = igual(cs, arg);
    else if (op === '$ne') ok = !igual(cs, arg);
    else if (['$gt', '$gte', '$lt', '$lte'].includes(op)) {
      ok = cs.some((c) => {
        if (c === null || arg === null || fam(c) !== fam(arg) || [4, 5].includes(fam(c))) return false;
        const r = comparar(c, arg);
        return op === '$gt' ? r > 0 : op === '$gte' ? r >= 0 : op === '$lt' ? r < 0 : r <= 0;
      });
    } else if (op === '$in' || op === '$nin') {
      if (!Array.isArray(arg)) throw new Error(`${op} necesita una lista: [ … ]`);
      ok = arg.some((a) => igual(cs, a));
      if (op === '$nin') ok = !ok;
    } else if (op === '$exists') ok = (vs.length > 0) === Boolean(arg);
    else if (op === '$type') {
      const ts = new Set(cs.map(tipo)), pedidos = Array.isArray(arg) ? arg : [arg];
      ok = pedidos.some((x) => ts.has(x) || (x === 'number' && (ts.has('int') || ts.has('double'))));
    } else if (op === '$not') {
      if (!esExpr(arg)) throw new Error('$not necesita un operador dentro, por ejemplo { $not: { $gt: 100 } }');
      ok = !cumpleCampo(doc, ruta, arg);
    } else if (op === '$all') ok = Array.isArray(arg) && arg.length > 0 && arg.every((a) => igual(cs, a));
    else if (op === '$size') ok = vs.some((v) => Array.isArray(v) && v.length === arg);
    else if (op === '$elemMatch') ok = vs.some((v) => Array.isArray(v) && v.some((e) => (esExpr(arg) ? cumpleCampo({ v: e }, 'v', arg) : e && typeof e === 'object' && !Array.isArray(e) && cumple(e, arg))));
    else throw new Error(`Operador desconocido: ${op}. ¿Has escrito bien el nombre, con su $?`);
    if (!ok) return false;
  }
  return true;
}
export function cumple(doc, filtro) {
  for (const [k, c] of Object.entries(filtro)) {
    let ok;
    if (k === '$and' || k === '$or' || k === '$nor') {
      if (!Array.isArray(c) || !c.length) throw new Error(`${k} necesita una lista de condiciones: [ {…}, {…} ]`);
      const ps = c.map((x) => cumple(doc, x));
      ok = k === '$and' ? ps.every(Boolean) : k === '$or' ? ps.some(Boolean) : !ps.some(Boolean);
    } else if (k.startsWith('$')) throw new Error(`Operador desconocido en el nivel superior: ${k}`);
    else ok = cumpleCampo(doc, k, c);
    if (!ok) return false;
  }
  return true;
}
function copiarRuta(o, d, ps) {
  if (!o || typeof o !== 'object' || !(ps[0] in o)) return;
  const v = o[ps[0]];
  if (ps.length === 1) d[ps[0]] = v;
  else if (Array.isArray(v)) { d[ps[0]] = d[ps[0]] || v.map(() => ({})); v.forEach((e, i) => copiarRuta(e, d[ps[0]][i], ps.slice(1))); }
  else if (v && typeof v === 'object' && !(v instanceof Date)) { d[ps[0]] = d[ps[0]] || {}; copiarRuta(v, d[ps[0]], ps.slice(1)); }
}
function quitarRuta(o, ps) {
  if (Array.isArray(o)) o.forEach((e) => quitarRuta(e, ps));
  else if (o && typeof o === 'object' && ps[0] in o) { if (ps.length === 1) delete o[ps[0]]; else quitarRuta(o[ps[0]], ps.slice(1)); }
}
const clonar = (v) => (v instanceof Date ? new Date(+v) : Array.isArray(v) ? v.map(clonar) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clonar(x)])) : v);
export function proyectar(doc, proy) {
  if (!proy || !Object.keys(proy).length) return clonar(doc);
  const vals = Object.entries(proy).filter(([k]) => k !== '_id').map(([k, v]) => [k, Boolean(v)]);
  if (new Set(vals.map(([, v]) => v)).size > 1) throw new Error('Una proyección no puede mezclar 1 y 0, salvo _id: 0');
  const conId = proy._id === undefined ? true : Boolean(proy._id);
  if (vals.length ? vals[0][1] : '_id' in proy && conId) {
    const s = {};
    if (conId) s._id = doc._id;
    for (const [k] of vals) copiarRuta(doc, s, k.split('.'));
    return clonar(s);
  }
  const s = clonar(doc);
  for (const [k] of vals) quitarRuta(s, k.split('.'));
  if (!conId) delete s._id;
  return s;
}
/** Como find(filtro, proyeccion).sort(orden).skip(skip).limit(limit). */
export function buscar(docs, filtro = {}, { proyeccion, orden, skip = 0, limit = 0 } = {}) {
  let r = docs.filter((d) => cumple(d, filtro));
  if (orden && Object.keys(orden).length) {
    const claves = Object.entries(orden);
    const clave = (d, campo, dir) => {
      const vs = valores(d, campo);
      if (!vs.length) return null;
      const cs = vs.flatMap((v) => (Array.isArray(v) && v.length ? v : [v])).sort(comparar);
      return dir === 1 ? cs[0] : cs[cs.length - 1];
    };
    r = r.map((d, i) => [d, i]).sort(([a, i], [b, j]) => {
      for (const [campo, dir] of claves) { const c = comparar(clave(a, campo, dir), clave(b, campo, dir)) * dir; if (c) return c; }
      return i - j;
    }).map(([d]) => d);
  }
  r = r.slice(skip);
  if (limit) r = r.slice(0, limit);
  return r.map((d) => proyectar(d, proyeccion));
}

/** Lee un documento escrito como en mongosh: claves sin comillas, comillas simples, ISODate("…"). */
export function parsear(texto) {
  const t0 = texto.trim();
  if (!t0) return {};
  let s = t0.replace(/'([^']*)'/g, (_, x) => JSON.stringify(x));
  const conPunto = /[{,]\s*([$A-Za-z_][\w$]*\.[\w.$]*)\s*:/.exec(s.replace(/"(?:[^"\\]|\\.)*"/g, '""'));
  if (conPunto) throw new Error(`En mongosh, un campo con punto va entre comillas: "${conPunto[1]}"`);
  s = s.replace(/(?:ISODate|new Date)\(\s*"([^"]*)"\s*\)/g, (_, x) => JSON.stringify({ $__fecha: x }));
  s = s.replace(/("(?:[^"\\]|\\.)*")|([{,]\s*)([$A-Za-z_][\w.$]*)\s*:/g, (m, str, pre, k) => (str ? str : `${pre}"${k}":`));
  let v;
  try { v = JSON.parse(s); } catch { throw new Error('No se entiende el documento: revisa llaves, comas y comillas'); }
  const fechas = (x) => (Array.isArray(x) ? x.map(fechas) : x && typeof x === 'object' ? ('$__fecha' in x ? new Date(x.$__fecha) : Object.fromEntries(Object.entries(x).map(([k, y]) => [k, fechas(y)]))) : x);
  v = fechas(v);
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Tiene que ser un documento entre llaves: { … }');
  return v;
}

// ---------- ObjectId ----------

/** Un ObjectId a partir de sus tres partes: segundos (4 bytes), aleatorio del proceso (5) y contador (3). */
export function objectId(segundos, aleatorio, contador) {
  const h = (n, l) => n.toString(16).padStart(l, '0').slice(-l);
  return h(segundos >>> 0, 8) + aleatorio + h(contador % 0x1000000, 6);
}
export const fechaDe = (hex) => new Date(parseInt(hex.slice(0, 8), 16) * 1000);

// ---------- Presentación ----------

const fmt = (v, ind = '') => {
  if (v instanceof Date) return `<span class="m-d">ISODate("${v.toISOString().replace('.000', '')}")</span>`;
  if (typeof v === 'string') return `<span class="m-s">"${v}"</span>`;
  if (typeof v === 'number') return `<span class="m-n">${v}</span>`;
  if (v === null) return 'null';
  if (Array.isArray(v)) return v.length && v.some((x) => x && typeof x === 'object') ? `[\n${v.map((x) => `${ind}    ${fmt(x, `${ind}    `)}`).join(',\n')}\n${ind}  ]` : `[${v.map((x) => fmt(x)).join(', ')}]`;
  if (typeof v === 'object') return `{ ${Object.entries(v).map(([k, x]) => `${k}: ${fmt(x, ind)}`).join(', ')} }`;
  return String(v);
};
const docHtml = (d) => `{\n${Object.entries(d).map(([k, v]) => `  ${k}: ${fmt(v, '')}`).join(',\n')}\n}`;

const PRESETS = [
  ['Todos', '{}', '', '', 0],
  ['Pedidos de Valencia', '{ ciudad: "Valencia" }', '{ cliente: 1, estado: 1, _id: 0 }', '', 0],
  ['Total mayor que 100', '{ total: { $gt: 100 } }', '{ cliente: 1, total: 1 }', '{ total: -1 }', 0],
  ['Valencia y entregados (Y)', '{ ciudad: "Valencia", estado: "entregado" }', '{ cliente: 1 }', '', 0],
  ['Madrid o en ruta (O)', '{ $or: [ { ciudad: "Madrid" }, { estado: "en ruta" } ] }', '{ ciudad: 1, estado: 1 }', '', 0],
  ['Con la etiqueta «frio» (array)', '{ etiquetas: "frio" }', '{ cliente: 1, etiquetas: 1, temperatura_max_c: 1 }', '', 0],
  ['Alguna línea de vacunas (anidado en array)', '{ "lineas.producto": "Vacunas" }', '{ cliente: 1, lineas: 1 }', '', 0],
  ['Más de un intento de entrega (punto)', '{ "entrega.intentos": { $gt: 1 } }', '{ cliente: 1, "entrega.intentos": 1, _id: 0 }', '', 0],
  ['Sin entrega todavía ($exists)', '{ entrega: { $exists: false } }', '{ estado: 1 }', '', 0],
  ['Totales guardados como texto ($type)', '{ total: { $type: "string" } }', '{ total: 1 }', '', 0],
  ['Creados desde el 5 de octubre (fecha)', '{ creado: { $gte: ISODate("2026-10-05") } }', '{ creado: 1, _id: 0 }', '{ creado: 1 }', 0],
  ['Los 3 más caros', '{}', '{ cliente: 1, total: 1, _id: 0 }', '{ total: -1 }', 3],
  ['Error: proyección que mezcla 1 y 0', '{}', '{ cliente: 1, total: 0 }', '', 0],
  ['Sin el $ del operador: no da error, pero no encuentra nada', '{ total: { gt: 100 } }', '', '', 0],
];

registerTopic({
  id: 'mongo',
  simTab: 'Consultas',
  simTitle: 'Escribe un find() sobre los pedidos de FL',
  initSim(el, SIM) {
    const C = SIM.col();
    const sel = SIM.select(SIM.row(el), 'Ejemplo', PRESETS.map((p, i) => [String(i), p[0]]), (v) => { cargar(+v); });
    const campo = (etq, ph) => {
      const w = document.createElement('label'); w.className = 'ctrl ei-mongo__campo';
      w.innerHTML = `<span>${etq}</span><input type="text" spellcheck="false" placeholder="${ph}">`;
      el.appendChild(w);
      const i = w.querySelector('input'); i.addEventListener('input', pintar); return i;
    };
    const fFiltro = campo('Filtro', '{ campo: valor }');
    const fProy = campo('Proyección', '{ campo: 1 }  (vacía: todos los campos)');
    const fila = SIM.row(el);
    const fOrden = (() => { const w = document.createElement('label'); w.className = 'ctrl ei-mongo__campo'; w.innerHTML = '<span>.sort(…)</span><input type="text" spellcheck="false" placeholder="{ campo: 1 }">'; fila.appendChild(w); const i = w.querySelector('input'); i.addEventListener('input', pintar); return i; })();
    const S = { limit: 0 };
    const sl = SIM.slider(fila, { label: '.limit(…)', min: 0, max: 12, step: 1, value: 0, fmt: (v) => (v ? String(v) : 'sin límite') }, (v) => { S.limit = v; pintar(); });
    const consulta = document.createElement('pre'); consulta.className = 'ei-mongo__consulta'; el.appendChild(consulta);
    const ro = SIM.readout(el);
    const res = document.createElement('div'); res.className = 'ei-scroll ei-mongo__res'; el.appendChild(res);
    SIM.note(el, 'Se escribe como en mongosh: claves sin comillas (salvo las que llevan punto), operadores con $ e ISODate("…") para las fechas. Algunos pedidos tienen el total guardado como texto: fíjate en qué pasa con ellos al filtrar y al ordenar.');
    function cargar(i) {
      const [, f, p, o, l] = PRESETS[i];
      fFiltro.value = f; fProy.value = p; fOrden.value = o; S.limit = l;
      const inp = sl.querySelector ? sl.querySelector('input') : null;
      if (inp) { inp.value = l; inp.dispatchEvent(new Event('input')); } else pintar();
    }
    function pintar() {
      const partes = [`db.pedidos.find(${fFiltro.value.trim() || '{}'}${fProy.value.trim() ? `, ${fProy.value.trim()}` : ''})`];
      if (fOrden.value.trim()) partes.push(`.sort(${fOrden.value.trim()})`);
      if (S.limit) partes.push(`.limit(${S.limit})`);
      consulta.textContent = partes.join('');
      try {
        const filtro = parsear(fFiltro.value), proyeccion = parsear(fProy.value), orden = parsear(fOrden.value);
        for (const v of Object.values(orden)) if (v !== 1 && v !== -1) throw new Error('En .sort(), cada campo va con 1 (de menor a mayor) o -1 (de mayor a menor)');
        const r = buscar(PEDIDOS, filtro, { proyeccion, orden, limit: S.limit });
        const n = PEDIDOS.filter((d) => cumple(d, filtro)).length;
        ro.innerHTML = `<span>Cumplen el filtro <b data-n>${n}</b> de ${PEDIDOS.length}</span><span>Se muestran <b>${r.length}</b></span>`;
        res.innerHTML = r.length ? r.map((d) => `<pre class="ei-mongo__doc">${docHtml(d)}</pre>`).join('') : '<p class="note">Ningún documento cumple el filtro.</p>';
      } catch (e) {
        ro.innerHTML = `<span style="color:${C.bad}"><b>Error</b>: <span data-error></span></span>`;
        ro.querySelector('[data-error]').textContent = e.message;
        res.innerHTML = '';
      }
    }
    sel.value = '1'; cargar(1);
  },
});

addSims('mongo', [{
  tab: 'ObjectId',
  title: 'Un ObjectId por dentro: 12 bytes, tres partes',
  init(el, SIM) {
    const C = SIM.col();
    const azar = () => Array.from({ length: 5 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join('');
    const S = { proceso: azar(), contador: Math.floor(Math.random() * 0xfffff), ids: [], desfase: 0 };
    const row = SIM.row(el);
    SIM.button(row, 'Insertar un documento', () => nuevo(), 'sig');
    SIM.button(row, 'Insertar cinco seguidos', () => { for (let i = 0; i < 5; i++) nuevo(); });
    SIM.button(row, 'Otro cliente (otro proceso)', () => { S.proceso = azar(); S.contador = Math.floor(Math.random() * 0xfffff); S.desfase = S.desfase ? 0 : -90; pintar(); });
    const lista = document.createElement('div'); lista.className = 'ei-scroll'; el.appendChild(lista);
    const ro = SIM.readout(el);
    const nota = SIM.note(el, '');
    function nuevo() {
      const seg = Math.floor(Date.now() / 1000) + S.desfase;
      S.ids.unshift({ hex: objectId(seg, S.proceso, S.contador++), otro: S.desfase !== 0 });
      S.ids = S.ids.slice(0, 8); pintar();
    }
    function pintar() {
      lista.innerHTML = S.ids.length ? `<table class="ei-oid"><thead><tr><th>_id</th><th>Fecha que lleva dentro</th></tr></thead><tbody>${S.ids.map(({ hex }) => `<tr><td><code><span style="color:${C.cls[0]}">${hex.slice(0, 8)}</span><span style="color:${C.cls[2]}">${hex.slice(8, 18)}</span><span style="color:${C.cls[3]}">${hex.slice(18)}</span></code></td><td>${fechaDe(hex).toISOString().replace('.000Z', ' UTC').replace('T', ' ')}</td></tr>`).join('')}</tbody></table>` : '<p class="note">Pulsa «Insertar un documento»: el driver le pone un _id nuevo.</p>';
      ro.innerHTML = `<span><b style="color:${C.cls[0]}">8 cifras</b> · 4 bytes: segundos desde 1970</span><span><b style="color:${C.cls[2]}">10 cifras</b> · 5 bytes: aleatorio de este proceso</span><span><b style="color:${C.cls[3]}">6 cifras</b> · 3 bytes: contador</span>`;
      nota.innerHTML = 'Cada byte son dos cifras hexadecimales: 12 bytes, 24 cifras. Si insertas varios seguidos, cambia solo el contador; la parte aleatoria es la misma mientras sea el mismo proceso. '
        + (S.desfase ? '<b>Este cliente tiene el reloj 90 segundos atrasado</b>: sus _id llevan una fecha anterior aunque se hayan creado después. Por eso no conviene suponer que los ObjectId van en orden.' : 'Prueba «Otro cliente»: es un proceso distinto, con el reloj desajustado.');
    }
    for (let i = 0; i < 3; i++) nuevo();
  },
}]);

addSims('mongo', [{
  tab: 'Tipos mezclados',
  title: 'Un mismo campo, dos tipos: qué pasa al filtrar y al ordenar',
  init(el, SIM) {
    const C = SIM.col();
    const S = { limpio: false, dir: 1, umbral: 50 };
    const row = SIM.row(el);
    SIM.select(row, 'Orden', [['1', '.sort({ total: 1 })'], ['-1', '.sort({ total: -1 })']], (v) => { S.dir = +v; pintar(); });
    SIM.slider(row, { label: 'Filtro { total: { $gt: … } }', min: 0, max: 200, step: 10, value: S.umbral }, (v) => { S.umbral = v; pintar(); });
    const l = document.createElement('label'); l.className = 'ctrl ei-sim__check';
    l.innerHTML = '<input type="checkbox"><span>Convertir a número los totales guardados como texto</span>';
    l.querySelector('input').addEventListener('change', (e) => { S.limpio = e.target.checked; pintar(); });
    SIM.row(el).appendChild(l);
    const cv = SIM.canvas(el, 0.36, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Los totales de los pedidos ordenados, con su tipo, y cuáles cumplen el filtro');
    const ro = SIM.readout(el);
    const nota = SIM.note(el, '');
    const datos = () => PEDIDOS.map((d) => ({ _id: d._id, total: S.limpio && typeof d.total === 'string' ? Number(d.total) : d.total, eraTexto: typeof d.total === 'string' }));
    function estado() {
      const ds = datos();
      const orden = buscar(ds, {}, { orden: { total: S.dir } });
      const pasan = new Set(buscar(ds, { total: { $gt: S.umbral } }).map((d) => d._id));
      const deberian = new Set(ds.filter((d) => Number(d.total) > S.umbral).map((d) => d._id));
      return { orden, pasan, perdidos: [...deberian].filter((i) => !pasan.has(i)) };
    }
    function pintar() {
      const e = estado();
      ro.innerHTML = `<span>Cumplen el $gt <b data-pasan>${e.pasan.size}</b></span><span>Superan ${S.umbral} pero el filtro no los ve <b data-perdidos style="color:${e.perdidos.length ? C.bad : C.good}">${e.perdidos.length}</b></span>`;
      nota.innerHTML = S.limpio
        ? 'Con todos los totales como número, el filtro y el orden hacen lo que se espera. Es lo que se consigue limpiando los datos al cargarlos (tema 6), o con una regla de validación ($jsonSchema) que rechace un total que no sea número.'
        : `Los pedidos 1005 y 1011 tienen el total como <b>texto</b> ("54.90" y "17"). Un <code>$gt</code> con un número solo compara con números, así que esos dos <b>no entran nunca</b>, valga lo que valga el umbral. Y al ordenar, MongoDB ordena primero por tipo: los números van <b>antes</b> que los textos de menor a mayor, y <b>después</b> de mayor a menor.`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const e = estado(), n = e.orden.length, bw = (w - 20) / n, max = 410;
      ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center';
      e.orden.forEach((d, i) => {
        const x = 10 + i * bw, texto = typeof d.total === 'string', v = Number(d.total);
        const bh = Math.max(3, ((h - 66) * v) / max), y = h - 28 - bh;
        ctx.globalAlpha = e.pasan.has(d._id) ? 1 : 0.35;
        ctx.fillStyle = texto ? C.cls[3] : C.cls[0];
        if (texto) { ctx.setLineDash([4, 3]); ctx.strokeStyle = C.cls[3]; ctx.lineWidth = 2; ctx.strokeRect(x + 4, y, bw - 8, bh); ctx.setLineDash([]); }
        else ctx.fillRect(x + 4, y, bw - 8, bh);
        ctx.globalAlpha = 1;
        ctx.fillStyle = C.ink; ctx.textBaseline = 'bottom'; ctx.fillText(texto ? `"${d.total}"` : String(d.total), x + bw / 2, y - 2);
        ctx.fillStyle = C.muted; ctx.textBaseline = 'top'; ctx.fillText(String(d._id), x + bw / 2, h - 24);
        if (d.eraTexto && !texto) { ctx.fillStyle = C.good; ctx.fillText('convertido', x + bw / 2, h - 12); }
      });
      const yU = h - 28 - ((h - 66) * S.umbral) / max;
      ctx.strokeStyle = C.bad; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(8, yU); ctx.lineTo(w - 8, yU); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.bad; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(`$gt: ${S.umbral}`, 10, yU - 2);
      ctx.textAlign = 'right'; ctx.fillStyle = C.muted; ctx.fillText('barra llena: número · barra a trazos: texto · apagada: no cumple el filtro', w - 10, 14);
    }
    pintar();
  },
}]);

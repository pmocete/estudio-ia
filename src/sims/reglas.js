// Simuladores del tema 6 de MIA: herencia en una red semántica, encadenamiento y un controlador difuso.
import { registerTopic, addSims } from './registro.js';

const fmt = (x, d = 2) => x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- Red semántica con herencia ----------

const RED = {
  animal: { padre: null, attr: { 'está vivo': 'sí' } },
  vertebrado: { padre: 'animal', attr: { 'columna vertebral': 'sí' } },
  invertebrado: { padre: 'animal', attr: { 'columna vertebral': 'no' } },
  mamífero: { padre: 'vertebrado', attr: { pelo: 'sí', patas: '4', 'da leche': 'sí' } },
  ave: { padre: 'vertebrado', attr: { plumas: 'sí', patas: '2', vuela: 'sí' } },
  insecto: { padre: 'invertebrado', attr: { patas: '6' } },
  perro: { padre: 'mamífero', attr: { ladra: 'sí' } },
  murciélago: { padre: 'mamífero', attr: { vuela: 'sí', patas: '2' } },
  paloma: { padre: 'ave', attr: {} },
  pingüino: { padre: 'ave', attr: { vuela: 'no', nada: 'sí' } },
  hormiga: { padre: 'insecto', attr: {} },
  caniche: { padre: 'perro', attr: { 'tipo de pelo': 'rizado' } },
};

registerTopic({
  id: 'reglas',
  simTab: 'Herencia',
  simTitle: 'Una red semántica: qué hereda cada concepto',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { sel: 'caniche' };
    const row = SIM.row(el);
    const selC = SIM.select(row, 'Concepto', Object.keys(RED).map((n) => [n, n]), (v) => { S.sel = v; pintar(); });
    selC.value = S.sel;
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.5, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.style.cursor = 'pointer';
    cv.cv.setAttribute('role', 'img');
    cv.cv.setAttribute('aria-label', 'Jerarquía de conceptos unida por relaciones es_un; haz clic en un concepto');
    const tw = document.createElement('div');
    tw.className = 'tblw';
    el.appendChild(tw);
    SIM.note(el, 'Elige un concepto (o haz clic en él). La tabla muestra todo lo que sabe de él: lo suyo (en negrita) y lo que <b>hereda</b> subiendo por las flechas <code>es_un</code>. En cuanto encuentra un atributo, deja de buscarlo más arriba, así que lo más concreto gana: el pingüino no vuela aunque las aves sí, y el murciélago tiene 2 patas aunque los mamíferos tengan 4. Las filas tachadas son valores que existen más arriba pero quedan <b>tapados</b>.');

    // posiciones: por niveles
    const niveles = {};
    const prof = (n) => (RED[n].padre ? 1 + prof(RED[n].padre) : 0);
    for (const n of Object.keys(RED)) (niveles[prof(n)] ??= []).push(n);
    const hojasOrden = [];
    (function orden(n) { const hijos = Object.keys(RED).filter((k) => RED[k].padre === n); if (!hijos.length) hojasOrden.push(n); hijos.forEach(orden); })('animal');
    const xs = {};
    (function colocar(n) {
      const hijos = Object.keys(RED).filter((k) => RED[k].padre === n);
      if (!hijos.length) { xs[n] = (hojasOrden.indexOf(n) + 0.5) / hojasOrden.length; return xs[n]; }
      const v = hijos.map(colocar);
      xs[n] = (Math.min(...v) + Math.max(...v)) / 2;
      return xs[n];
    })('animal');
    const maxProf = Math.max(...Object.keys(niveles).map(Number));
    const pos = (n, w, h) => [xs[n] * w, 24 + (prof(n) / maxProf) * (h - 48)];

    cv.cv.addEventListener('click', (e) => {
      const [x, y] = cv.pos(e);
      let mejor = null, d = 40;
      for (const n of Object.keys(RED)) { const [px, py] = pos(n, cv.w, cv.h); const dd = Math.hypot(px - x, py - y); if (dd < d) { d = dd; mejor = n; } }
      if (mejor) { S.sel = mejor; selC.value = mejor; pintar(); }
    });

    function cadena(n) { const c = []; while (n) { c.push(n); n = RED[n].padre; } return c; }
    function pintar() {
      const cad = cadena(S.sel);
      const visto = new Set();
      const filas = [];
      for (const n of cad) for (const [a, v] of Object.entries(RED[n].attr)) {
        const tapado = visto.has(a);
        visto.add(a);
        filas.push(`<tr${tapado ? ' style="opacity:.55;text-decoration:line-through"' : ''}><td>${a}</td><td>${n === S.sel ? `<b>${v}</b>` : v}</td><td>${n === S.sel ? 'propio' : `heredado de ${n}`}</td></tr>`);
      }
      tw.innerHTML = `<table data-atributos><thead><tr><th>Atributo</th><th>Valor</th><th>De dónde sale</th></tr></thead><tbody>${filas.join('')}</tbody></table>`;
      ro.innerHTML = `<span>Concepto <b data-concepto>${S.sel}</b></span><span>Cadena <b>${cad.join(' → ')}</b></span><span>Atributos válidos <b data-validos>${visto.size}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const cad = new Set(cadena(S.sel));
      ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const n of Object.keys(RED)) if (RED[n].padre) {
        const [x1, y1] = pos(n, w, h), [x2, y2] = pos(RED[n].padre, w, h);
        const en = cad.has(n);
        ctx.strokeStyle = en ? C.c2 : C.line; ctx.lineWidth = en ? 3 : 1.5;
        ctx.beginPath(); ctx.moveTo(x1, y1 - 12); ctx.lineTo(x2, y2 + 12); ctx.stroke();
      }
      for (const n of Object.keys(RED)) {
        const [x, y] = pos(n, w, h);
        const tw2 = ctx.measureText(n).width + 16;
        ctx.fillStyle = n === S.sel ? C.c2 : cad.has(n) ? C.mist : C.bg;
        ctx.strokeStyle = cad.has(n) ? C.c2 : C.c1; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(x - tw2 / 2, y - 12, tw2, 24, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = n === S.sel ? '#fff' : C.ink;
        ctx.fillText(n, x, y + 1);
      }
    }
    pintar();
  },
});

// ---------- Encadenamiento hacia delante y hacia atrás ----------

const REGLAS = [
  ['R1', ['tiene pelo'], 'mamífero'],
  ['R2', ['da leche'], 'mamífero'],
  ['R3', ['tiene plumas'], 'ave'],
  ['R4', ['vuela', 'pone huevos'], 'ave'],
  ['R5', ['come carne'], 'carnívoro'],
  ['R6', ['dientes afilados', 'garras', 'ojos al frente'], 'carnívoro'],
  ['R7', ['mamífero', 'tiene pezuñas'], 'ungulado'],
  ['R8', ['mamífero', 'carnívoro', 'color leonado', 'manchas oscuras'], 'guepardo'],
  ['R9', ['mamífero', 'carnívoro', 'color leonado', 'rayas negras'], 'tigre'],
  ['R10', ['ungulado', 'cuello largo', 'manchas oscuras'], 'jirafa'],
  ['R11', ['ungulado', 'rayas negras'], 'cebra'],
  ['R12', ['ave', 'no vuela', 'nada'], 'pingüino'],
  ['R13', ['ave', 'vuela bien'], 'albatros'],
];
const BASICOS = ['tiene pelo', 'da leche', 'tiene plumas', 'vuela', 'pone huevos', 'come carne', 'dientes afilados', 'garras', 'ojos al frente', 'tiene pezuñas', 'color leonado', 'manchas oscuras', 'rayas negras', 'cuello largo', 'no vuela', 'nada', 'vuela bien'];
const ANIMALES = ['guepardo', 'tigre', 'jirafa', 'cebra', 'pingüino', 'albatros'];
const EJEMPLOS = {
  tigre: ['tiene pelo', 'da leche', 'dientes afilados', 'garras', 'ojos al frente', 'color leonado', 'rayas negras'],
  cebra: ['tiene pelo', 'tiene pezuñas', 'rayas negras'],
  jirafa: ['da leche', 'tiene pezuñas', 'cuello largo', 'manchas oscuras'],
  pingüino: ['tiene plumas', 'pone huevos', 'no vuela', 'nada'],
};

/** Encadenamiento hacia delante: lista de ciclos {conflicto, disparada}. */
export function trazaDelante(hechosIni, estrategia) {
  const hechos = new Set(hechosIni), disparadas = new Set(), pasos = [];
  for (;;) {
    const conflicto = REGLAS.filter(([n, c]) => !disparadas.has(n) && c.every((x) => hechos.has(x)));
    if (!conflicto.length) break;
    let r = conflicto[0];
    if (estrategia === 'especificidad') r = conflicto.reduce((m, x) => (x[1].length > m[1].length ? x : m), conflicto[0]);
    if (estrategia === 'saltar') r = conflicto.find(([, , cc]) => !hechos.has(cc)) ?? null;
    if (!r) break;
    disparadas.add(r[0]);
    const nuevo = !hechos.has(r[2]);
    hechos.add(r[2]);
    pasos.push({ conflicto: conflicto.map((x) => x[0]), regla: r[0], concl: r[2], nuevo, hechos: new Set(hechos) });
  }
  return pasos;
}

/** Encadenamiento hacia atrás: prueba las hipótesis en orden. Devuelve la traza de líneas. */
export function trazaAtras(hechosIni, hipotesis) {
  const hechos = new Set(hechosIni), lineas = [];
  let consultadas = 0;
  const usadas = new Set();
  function demostrar(obj, nivel) {
    if (hechos.has(obj)) { lineas.push({ nivel, txt: `${obj}: es un hecho`, ok: true }); return true; }
    const cand = REGLAS.filter((r) => r[2] === obj);
    if (!cand.length) { lineas.push({ nivel, txt: `${obj}: no es un hecho ni lo concluye ninguna regla`, ok: false }); return false; }
    for (const [n, c] of cand) {
      consultadas++; usadas.add(n);
      lineas.push({ nivel, txt: `${obj}: pruebo ${n} (necesita ${c.join(', ')})`, regla: n });
      if (c.every((x) => demostrar(x, nivel + 1))) { hechos.add(obj); lineas.push({ nivel, txt: `${obj}: demostrado por ${n}`, ok: true }); return true; }
    }
    lineas.push({ nivel, txt: `${obj}: ninguna regla lo demuestra`, ok: false });
    return false;
  }
  let conclusion = null;
  for (const a of hipotesis) {
    lineas.push({ nivel: 0, txt: `¿Es un ${a}?`, hip: true });
    if (demostrar(a, 1)) { conclusion = a; break; }
  }
  return { lineas, consultadas, usadas, conclusion };
}

addSims('reglas', [
  {
    tab: 'Encadenamiento',
    title: 'El motor de inferencia, hacia delante y hacia atrás',
    init(el, SIM) {
      const S = { hechos: new Set(EJEMPLOS.tigre), modo: 'delante', estrategia: 'orden', k: 0, traza: null };
      const row = SIM.row(el);
      SIM.select(row, 'Sentido', [['delante', 'Hacia delante (desde los hechos)'], ['atras', 'Hacia atrás (desde las hipótesis)']], (v) => { S.modo = v; selE.parentElement.style.display = v === 'delante' ? '' : 'none'; reiniciar(); });
      const selE = SIM.select(row, 'Resolución de conflictos', [['orden', 'Orden: la primera regla'], ['especificidad', 'Especificidad: la de más condiciones'], ['saltar', 'Orden, saltando las que no aportan nada']], (v) => { S.estrategia = v; reiniciar(); });
      SIM.select(row, 'Hechos de ejemplo', Object.keys(EJEMPLOS).map((k) => [k, `un ${k}`]), (v) => { S.hechos = new Set(EJEMPLOS[v]); marcar(); reiniciar(); });
      const caja = document.createElement('div');
      caja.className = 'ei-checks';
      el.appendChild(caja);
      const checks = BASICOS.map((h) => {
        const l = document.createElement('label');
        l.className = 'ctrl ei-sim__check';
        l.innerHTML = `<input type="checkbox"><span>${h}</span>`;
        caja.appendChild(l);
        const inp = l.querySelector('input');
        inp.addEventListener('change', () => { inp.checked ? S.hechos.add(h) : S.hechos.delete(h); reiniciar(); });
        return [h, inp];
      });
      const marcar = () => checks.forEach(([h, inp]) => { inp.checked = S.hechos.has(h); });
      const row2 = SIM.row(el);
      SIM.button(row2, 'Un paso', () => { S.k = Math.min(S.k + 1, total()); pintar(); }, 'pri');
      SIM.button(row2, 'Hasta el final', () => { S.k = total(); pintar(); });
      SIM.button(row2, 'Reiniciar', () => reiniciar());
      const ro = SIM.readout(el);
      ro.setAttribute('aria-live', 'polite');
      const dos = document.createElement('div');
      dos.className = 'ei-sim__dos';
      el.appendChild(dos);
      const reglasEl = document.createElement('ol');
      reglasEl.className = 'ei-reglas';
      const logEl = document.createElement('div');
      logEl.className = 'ei-traza';
      dos.append(reglasEl, logEl);
      SIM.note(el, '<b>Hacia delante</b>: en cada ciclo, las reglas que se pueden disparar forman el <b>conjunto conflicto</b> (en naranja); la estrategia elige una y su conclusión se añade a los hechos. Fíjate en cuántos ciclos gasta en cosas que ya sabía, y prueba la estrategia que se las salta (esa se para en cuanto ninguna regla del conjunto conflicto aporta nada nuevo). La refracción, no disparar dos veces la misma regla, se aplica siempre. <b>Hacia atrás</b>: prueba las hipótesis (los seis animales) una a una y baja por las reglas que las concluyen; las reglas que nunca mira quedan apagadas. Compara cuántas reglas dispara hacia delante con cuántas prueba hacia atrás, con los mismos hechos.');

      const total = () => (S.modo === 'delante' ? S.traza.length : S.traza.lineas.length);
      function reiniciar() {
        S.traza = S.modo === 'delante' ? trazaDelante(S.hechos, S.estrategia) : trazaAtras(S.hechos, ANIMALES);
        S.k = 0; pintar();
      }
      function pintar() {
        let estado = {}, log = '', hechos = new Set(S.hechos), resumen = '';
        if (S.modo === 'delante') {
          const hechas = S.traza.slice(0, S.k);
          hechas.forEach((p) => { estado[p.regla] = 'disparada'; p.hechos.forEach((x) => hechos.add(x)); });
          const sig = S.traza[S.k];
          if (sig) sig.conflicto.forEach((r) => { if (!estado[r]) estado[r] = 'lista'; });
          log = hechas.map((p, i) => `<div>Ciclo ${i + 1}: conflicto {${p.conflicto.join(', ')}} → <b>${p.regla}</b>: ${p.concl}${p.nuevo ? '' : ' <span style="color:var(--bad)">(ya lo sabía)</span>'}</div>`).join('') || '<div>Pulsa «Un paso».</div>';
          const animal = ANIMALES.find((a) => hechos.has(a));
          const fin = S.k >= S.traza.length;
          resumen = `<span>Ciclos <b data-ciclos>${S.k}</b> de ${S.traza.length}</span><span>Inútiles <b data-inutiles>${hechas.filter((p) => !p.nuevo).length}</b></span><span>Conclusión <b data-conclusion>${animal ?? (fin ? 'ningún animal' : '…')}</b></span>`;
        } else {
          const ls = S.traza.lineas.slice(0, S.k);
          ls.forEach((l) => { if (l.regla) estado[l.regla] = 'lista'; if (l.ok && /demostrado por (R\d+)/.test(l.txt)) estado[l.txt.match(/R\d+/)[0]] = 'disparada'; });
          log = ls.map((l) => `<div style="padding-left:${l.nivel * 1.2}em${l.hip ? ';font-weight:700;margin-top:.4em' : ''}${l.ok === false ? ';color:var(--bad)' : l.ok ? ';color:var(--good)' : ''}">${l.txt}</div>`).join('') || '<div>Pulsa «Un paso».</div>';
          const fin = S.k >= S.traza.lineas.length;
          const tocadas = new Set(ls.filter((l) => l.regla).map((l) => l.regla));
          resumen = `<span>Reglas probadas <b data-consultadas>${ls.filter((l) => l.regla).length}</b></span><span>Distintas <b>${tocadas.size}</b> de ${REGLAS.length}</span><span>Conclusión <b data-conclusion>${fin ? S.traza.conclusion ?? 'ningún animal' : '…'}</b></span>`;
          REGLAS.forEach(([n]) => { if (!estado[n] && fin) estado[n] = 'no'; });
        }
        reglasEl.innerHTML = REGLAS.map(([n, c, r]) => `<li data-estado="${estado[n] ?? ''}"><b>${n}</b>: SI ${c.join(' Y ')} ENTONCES <b>${r}</b></li>`).join('');
        logEl.innerHTML = `<b>Traza</b>${log}`;
        ro.innerHTML = resumen;
      }
      marcar(); reiniciar();
    },
  },
  {
    tab: 'Controlador difuso',
    title: 'La propina con lógica difusa, paso a paso',
    init(el, SIM) {
      const C = SIM.col();
      const S = { comida: 6.5, servicio: 9.8, paso: 1, metodo: 'centroide' };
      const tri = (x, a, b, c) => {
        const sube = b > a ? (x - a) / (b - a) : x >= b ? 1 : 0;
        const baja = c > b ? (c - x) / (c - b) : x <= b ? 1 : 0;
        return Math.max(0, Math.min(1, sube, baja));
      };
      const ENT = [[0, 0, 5], [0, 5, 10], [5, 10, 10]];
      const SAL = [[0, 0, 13], [0, 13, 25], [13, 25, 25]];
      const NOM = ['baja', 'media', 'alta'];
      const row = SIM.row(el);
      SIM.slider(row, { label: 'Calidad de la comida', min: 0, max: 10, step: 0.1, value: S.comida, fmt: (v) => fmt(v, 1) }, (v) => { S.comida = v; pintar(); });
      SIM.slider(row, { label: 'Calidad del servicio', min: 0, max: 10, step: 0.1, value: S.servicio, fmt: (v) => fmt(v, 1) }, (v) => { S.servicio = v; pintar(); });
      const row2 = SIM.row(el);
      SIM.select(row2, 'Desfuzzificación', [['centroide', 'Centroide'], ['mom', 'Media del máximo']], (v) => { S.metodo = v; pintar(); });
      SIM.select(row2, 'Discretización de la propina', [['1', 'cada 1 %'], ['0.1', 'cada 0,1 %'], ['0.01', 'cada 0,01 %']], (v) => { S.paso = +v; pintar(); });
      const ro = SIM.readout(el);
      const ent = SIM.canvas(el, 0.24, (ctx, w, h) => dibujarEntradas(ctx, w, h));
      ent.cv.setAttribute('role', 'img');
      ent.cv.setAttribute('aria-label', 'Funciones de pertenencia de comida y servicio con los valores actuales');
      const sal = SIM.canvas(el, 0.36, (ctx, w, h) => dibujarSalida(ctx, w, h));
      sal.cv.setAttribute('role', 'img');
      sal.cv.setAttribute('aria-label', 'Conjuntos de salida recortados, su agregación y la propina resultante');
      SIM.note(el, 'Arriba, la <b>fuzzificación</b>: dónde cae cada entrada en sus tres triángulos. Las reglas se activan con el máximo de sus grados (todas usan O). Abajo, cada regla <b>recorta</b> su triángulo de propina a la altura de su activación; la zona rellena es la <b>agregación</b> (el máximo de los tres recortes), y la línea vertical, la propina tras <b>desfuzzificar</b>. Con 6,5 y 9,8, centroide y paso de 1 % (los valores iniciales) sale el 20,24 % del tema. Cambia la discretización o el método y verás que la respuesta también cambia.');

      function calcular() {
        const c = ENT.map((t) => tri(S.comida, ...t)), s = ENT.map((t) => tri(S.servicio, ...t));
        const act = [Math.max(c[0], s[0]), s[1], Math.max(c[2], s[2])];
        const ps = [], ag = [];
        const n = Math.round(25 / S.paso);
        for (let i = 0; i <= n; i++) { const p = i * S.paso; ps.push(p); ag.push(Math.max(...SAL.map((t, k) => Math.min(act[k], tri(p, ...t))))); }
        const tot = ag.reduce((a, b) => a + b, 0);
        let res = null;
        if (tot > 0) {
          if (S.metodo === 'centroide') res = ps.reduce((a, p, i) => a + p * ag[i], 0) / tot;
          else { const m = Math.max(...ag); const pm = ps.filter((_, i) => Math.abs(ag[i] - m) < 1e-12); res = pm.reduce((a, b) => a + b, 0) / pm.length; }
        }
        return { c, s, act, ps, ag, res };
      }
      let R;
      function pintar() {
        R = calcular();
        ro.innerHTML = R.act.map((a, k) => `<span>Regla «propina ${NOM[k]}» <b data-act="${k}">${fmt(a)}</b></span>`).join('') +
          `<span>Propina <b data-propina>${R.res === null ? '—' : `${fmt(R.res)} %`}</b></span>`;
        ent.redraw(); sal.redraw();
      }
      function dibujarEntradas(ctx, w, h) {
        const mitad = w / 2, pad = 14;
        [['Comida', S.comida, R.c], ['Servicio', S.servicio, R.s]].forEach(([nm, v, grados], j) => {
          const x0 = j * mitad + pad, pw = mitad - 2 * pad, T = 20, ph = h - T - 18;
          const X = (x) => x0 + (x / 10) * pw, Y = (m) => T + ph - m * ph;
          ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'left';
          ctx.fillText(`${nm}: ${fmt(v, 1)}`, x0, 12);
          ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, T + ph); ctx.lineTo(x0 + pw, T + ph); ctx.stroke();
          ENT.forEach((t, k) => {
            ctx.strokeStyle = C.cls[k]; ctx.lineWidth = 2; ctx.beginPath();
            ctx.moveTo(X(t[0]), Y(t[0] === t[1] ? 1 : 0)); ctx.lineTo(X(t[1]), Y(1)); ctx.lineTo(X(t[2]), Y(t[1] === t[2] ? 1 : 0)); ctx.stroke();
            if (grados[k] > 0) { ctx.fillStyle = C.cls[k]; ctx.beginPath(); ctx.arc(X(v), Y(grados[k]), 4.5, 0, 7); ctx.fill(); }
          });
          ctx.strokeStyle = C.ink; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(v), T); ctx.lineTo(X(v), T + ph); ctx.stroke(); ctx.setLineDash([]);
        });
      }
      function dibujarSalida(ctx, w, h) {
        const L = 30, Rr = 10, T = 12, B = 24, pw = w - L - Rr, ph = h - T - B;
        const X = (p) => L + (p / 25) * pw, Y = (m) => T + ph - m * ph;
        ctx.strokeStyle = C.line; ctx.strokeRect(L, T, pw, ph);
        ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
        for (const p of [0, 5, 10, 13, 15, 20, 25]) ctx.fillText(`${p}`, X(p), h - 8);
        ctx.textAlign = 'right'; ctx.fillText('1', L - 4, Y(1) + 4); ctx.fillText('0', L - 4, Y(0));
        // agregado, relleno (con la discretización elegida)
        ctx.fillStyle = C.c2; ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.moveTo(X(0), Y(0));
        R.ps.forEach((p, i) => ctx.lineTo(X(p), Y(R.ag[i])));
        ctx.lineTo(X(25), Y(0)); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        // triángulos de salida y su recorte
        SAL.forEach((t, k) => {
          ctx.strokeStyle = C.cls[k]; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath();
          ctx.moveTo(X(t[0]), Y(t[0] === t[1] ? 1 : 0)); ctx.lineTo(X(t[1]), Y(1)); ctx.lineTo(X(t[2]), Y(t[1] === t[2] ? 1 : 0)); ctx.stroke(); ctx.setLineDash([]);
          if (R.act[k] > 0) { ctx.strokeStyle = C.cls[k]; ctx.lineWidth = 2.5; ctx.beginPath(); for (let p = 0; p <= 25; p += 0.05) { const m = Math.min(R.act[k], tri(p, ...t)); p ? ctx.lineTo(X(p), Y(m)) : ctx.moveTo(X(p), Y(m)); } ctx.stroke(); }
        });
        if (R.res !== null) {
          ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(R.res), T); ctx.lineTo(X(R.res), T + ph); ctx.stroke();
          ctx.fillStyle = C.ink; ctx.textAlign = R.res > 20 ? 'right' : 'left'; ctx.font = '600 13px system-ui, sans-serif';
          ctx.fillText(`${fmt(R.res)} %`, X(R.res) + (R.res > 20 ? -6 : 6), T + 14);
        }
      }
      pintar();
    },
  },
]);

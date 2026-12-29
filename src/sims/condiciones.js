// Simuladores del tema 4 de PIA·A: el orden de las ramas elif, match-case y validar lo que escribe el usuario.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- 1. El orden de las ramas ----------

const CAL = ['Insuficiente', 'Suficiente', 'Bien', 'Notable', 'Sobresaliente'];
/** Cada versión: líneas {cond: texto, f: n => bool | null (else), res} y si son if sueltos (gana la última que se cumple). */
export const VERSIONES = {
  correcta: {
    nombre: 'Correcta: de menor a mayor con <', sueltos: false,
    ramas: [['if nota < 5:', (n) => n < 5, 0], ['elif nota < 6:', (n) => n < 6, 1], ['elif nota < 7:', (n) => n < 7, 2], ['elif nota < 9:', (n) => n < 9, 3], ['else:', null, 4]],
  },
  mayores: {
    nombre: 'Error: con >= pero empezando por abajo', sueltos: false,
    ramas: [['if nota >= 5:', (n) => n >= 5, 1], ['elif nota >= 6:', (n) => n >= 6, 2], ['elif nota >= 7:', (n) => n >= 7, 3], ['elif nota >= 9:', (n) => n >= 9, 4], ['else:', null, 0]],
  },
  mayoresBien: {
    nombre: 'Correcta: con >= empezando por arriba', sueltos: false,
    ramas: [['if nota >= 9:', (n) => n >= 9, 4], ['elif nota >= 7:', (n) => n >= 7, 3], ['elif nota >= 6:', (n) => n >= 6, 2], ['elif nota >= 5:', (n) => n >= 5, 1], ['else:', null, 0]],
  },
  sueltos: {
    nombre: 'Error: if sueltos en lugar de elif', sueltos: true,
    ramas: [['if nota < 5:', (n) => n < 5, 0], ['if nota < 6:', (n) => n < 6, 1], ['if nota < 7:', (n) => n < 7, 2], ['if nota < 9:', (n) => n < 9, 3], ['if nota >= 9:', (n) => n >= 9, 4]],
  },
};
/** Evalúa una versión: qué condiciones se miran, cuáles se cumplen y el resultado final. */
export function evaluarRamas(version, n) {
  const v = VERSIONES[version]; const marcas = []; let res = null;
  for (const [, f, r] of v.ramas) {
    if (!v.sueltos && res !== null) { marcas.push('—'); continue; }
    if (f === null) { marcas.push('entra'); res = r; continue; }
    const ok = f(n); marcas.push(ok ? 'True' : 'False');
    if (ok) res = r; // con if sueltos, cada if que se cumple sobrescribe
  }
  return { marcas, res: res === null ? null : CAL[res] };
}

registerTopic({
  id: 'condiciones',
  simTab: 'Orden de las ramas',
  simTitle: 'El primer elif que se cumple gana',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { v: 'correcta', n: 6.5 };
    const row = SIM.row(el);
    SIM.select(row, 'Versión del programa', Object.entries(VERSIONES).map(([k, v]) => [k, v.nombre]), (v) => { S.v = v; pintar(); });
    SIM.slider(row, { label: 'nota', min: 0, max: 10, step: 0.25, value: S.n, fmt: (v) => v.toLocaleString('es-ES') }, (v) => { S.n = v; pintar(); });
    const codigo = document.createElement('pre'); codigo.className = 'ei-codigo'; el.appendChild(codigo);
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.2, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Calificación que da el programa para cada nota de 0 a 10, comparada con la correcta');
    SIM.note(el, 'Python mira las condiciones de arriba abajo y entra en la <b>primera</b> que se cumple; las demás ni se evalúan (—). Las franjas muestran la calificación que da esta versión para cada nota de 0 a 10, y debajo la correcta. Con <code>if</code> sueltos, se evalúan todas y la última que se cumple sobrescribe a las anteriores.');
    function pintar() {
      const v = VERSIONES[S.v]; const { marcas, res } = evaluarRamas(S.v, S.n);
      const bien = evaluarRamas('correcta', S.n).res;
      codigo.innerHTML = v.ramas.map(([c, , r], i) => {
        const m = marcas[i];
        const cls = m === 'True' || m === 'entra' ? 'ei-codigo__act' : m === '—' ? '' : 'ei-codigo__hecha';
        const pinta = m === 'True' || m === 'entra' ? `<b>${m}</b>` : m;
        return `<span class="${cls}">${esc(c).padEnd(16)}  ${pinta}\n    calificacion = "${CAL[r]}"</span>`;
      }).join('\n');
      ro.innerHTML = `<span>nota = <b>${S.n.toLocaleString('es-ES')}</b></span><span>Resultado <b data-resultado style="color:${res === bien ? '' : 'var(--bad)'}">${res}</b></span><span>Debería ser <b>${bien}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const x = (n) => 10 + (n / 10) * (w - 20);
      const filas = S.v === 'correcta' ? ['correcta'] : [S.v, 'correcta'];
      const alto = (h - 24) / filas.length;
      ctx.font = '11px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      filas.forEach((ver, k) => {
        // tramos consecutivos con la misma calificación
        const tramos = []; let ini = 0, actual = evaluarRamas(ver, 0).res;
        for (let n = 0.05; n <= 10.001; n += 0.05) {
          const r = n > 10 ? null : evaluarRamas(ver, Math.min(n, 10)).res;
          if (r !== actual || n >= 10) { tramos.push([ini, n >= 10 ? 10 : n, actual]); ini = n; actual = r; }
        }
        const y = k * alto;
        for (const [i0, i1, cal] of tramos) {
          ctx.fillStyle = C.cls[CAL.indexOf(cal)]; ctx.globalAlpha = 0.75; ctx.fillRect(x(i0), y, x(i1) - x(i0) + 0.6, alto - 4);
          ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
          const t = cal.length * 6 < x(i1) - x(i0) - 4 ? cal : cal.slice(0, 3) + '.';
          if (x(i1) - x(i0) > 22) ctx.fillText(t, (x(i0) + x(i1)) / 2, y + (alto - 4) / 2);
        }
        if (filas.length > 1) { ctx.textAlign = 'left'; ctx.fillStyle = C.ink; ctx.font = '600 11px system-ui, sans-serif'; ctx.fillText(k === 0 ? 'esta versión' : 'correcta', 12, y + alto - 12); ctx.font = '11px system-ui, sans-serif'; }
      });
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x(S.n), 0); ctx.lineTo(x(S.n), h - 22); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = C.muted;
      for (let n = 0; n <= 10; n++) ctx.fillText(String(n), x(n), h - 18);
    }
    pintar();
  },
});

// ---------- 2. match-case ----------

// como el repr de Python: textos con comillas simples
const lit = (v) => (typeof v === 'string' ? `'${v}'` : Array.isArray(v) ? `[${v.map(lit).join(', ')}]` : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `'${k}': ${lit(x)}`).join(', ')}}` : String(v));

/** Cada programa: casos [patrón escrito, función que devuelve las capturas (objeto) o null, salida(capturas)] y sujetos de prueba. */
export const MATCHES = {
  comandos: {
    nombre: 'Comandos de un robot (secuencias)', sujeto: 'comando.split()',
    casos: [
      ['case ["salir"] | ["q"]:', (s) => (s.length === 1 && (s[0] === 'salir' || s[0] === 'q') ? {} : null), () => 'Hasta luego'],
      ['case ["mover", x, y]:', (s) => (s.length === 3 && s[0] === 'mover' ? { x: s[1], y: s[2] } : null), (c) => `Me muevo a (${c.x}, ${c.y})`],
      ['case ["girar", angulo] if angulo.isdigit():', (s) => (s.length === 2 && s[0] === 'girar' && /^\d+$/.test(s[1]) ? { angulo: s[1] } : null), (c) => `Giro ${c.angulo} grados`],
      ['case ["girar", _]:', (s) => (s.length === 2 && s[0] === 'girar' ? {} : null), () => 'El ángulo tiene que escribirse solo con cifras'],
      ['case []:', (s) => (s.length === 0 ? {} : null), () => 'No has escrito nada'],
      ['case _:', () => ({}), (c, s) => `Comando no reconocido: ${s.join(' ')}`],
    ],
    sujetos: ['mover 3 4', 'q', 'girar 90', 'girar mucho', 'mover 3', '', 'saltar'].map((t) => [t, t.split(' ').filter(Boolean)]),
  },
  lecturas: {
    nombre: 'Lecturas de sensores (diccionarios)', sujeto: 'lectura',
    casos: [
      ['case {"tipo": "temp", "valor": v} if v > 40:', (u) => (u.tipo === 'temp' && 'valor' in u && u.valor > 40 ? { v: u.valor } : null), (c) => `Alerta: ${c.v} grados`],
      ['case {"tipo": "temp", "valor": v}:', (u) => (u.tipo === 'temp' && 'valor' in u ? { v: u.valor } : null), (c) => `Temperatura normal: ${c.v}`],
      ['case {"tipo": tipo}:', (u) => ('tipo' in u ? { tipo: u.tipo } : null), (c) => `Sensor de ${c.tipo} sin tratar`],
      ['case _:', () => ({}), () => 'Lectura no reconocida'],
    ],
    sujetos: [{ tipo: 'temp', valor: 45 }, { tipo: 'temp', valor: 21, id: 7 }, { tipo: 'humedad', valor: 60 }, { valor: 3 }].map((u) => [lit(u), u]),
  },
  bateria: {
    nombre: 'Batería de un robot (guardas con if)', sujeto: 'bateria',
    casos: [
      ['case b if b < 10:', (b) => (b < 10 ? { b } : null), () => 'Crítica: vuelvo a la base'],
      ['case b if b < 30:', (b) => (b < 30 ? { b } : null), () => 'Baja: modo ahorro'],
      ['case b if b < 80:', (b) => (b < 80 ? { b } : null), () => 'Normal'],
      ['case _:', () => ({}), () => 'Casi llena'],
    ],
    sujetos: [25, 5, 30, 79.5, 100].map((t) => [String(t), t]),
  },
};
export function hacerMatch(prog, sujeto) {
  const p = MATCHES[prog];
  for (let i = 0; i < p.casos.length; i++) {
    const c = p.casos[i][1](sujeto);
    if (c) return { i, capturas: c, salida: p.casos[i][2](c, sujeto) };
  }
  return { i: -1, capturas: {}, salida: '' };
}

addSims('condiciones', [{
  tab: 'match-case',
  title: 'Qué caso encaja y qué captura',
  init(el, SIM) {
    const S = { prog: 'comandos', i: 0 };
    const row = SIM.row(el);
    SIM.select(row, 'Programa', Object.entries(MATCHES).map(([k, p]) => [k, p.nombre]), (v) => { S.prog = v; S.i = 0; opciones(); pintar(); });
    const selSuj = SIM.select(row, 'Valor que se compara', [], (v) => { S.i = +v; pintar(); });
    const codigo = document.createElement('pre'); codigo.className = 'ei-codigo'; el.appendChild(codigo);
    const ro = SIM.readout(el);
    SIM.note(el, 'Python prueba los <code>case</code> de arriba abajo y ejecuta solo el primero que encaja. Un nombre suelto (<code>x</code>, <code>nombre</code>) <b>captura</b> el valor que haya en esa posición; <code>_</code> encaja con todo sin capturar nada; <code>|</code> separa alternativas; y el <code>if</code> de después del patrón (guarda) es una condición extra.');
    function opciones() { selSuj.innerHTML = MATCHES[S.prog].sujetos.map(([t], i) => `<option value="${i}">${esc(S.prog === 'comandos' ? `"${t}"` : t)}</option>`).join(''); }
    function pintar() {
      const p = MATCHES[S.prog], [txt, suj] = p.sujetos[S.i];
      const r = hacerMatch(S.prog, suj);
      const sujetoTxt = S.prog === 'comandos' ? `comando = "${txt}" → ${lit(suj)}` : `${p.sujeto} = ${txt}`;
      codigo.innerHTML = `<span class="ei-codigo__hecha">match ${esc(p.sujeto)}:   # ${esc(sujetoTxt)}</span>\n` + p.casos.map(([c], i) =>
        `<span class="${i === r.i ? 'ei-codigo__act' : i < r.i ? 'ei-codigo__hecha' : ''}">    ${esc(c)}${i < r.i ? '   ✗ no encaja' : i === r.i ? '   ✓ encaja' : ''}</span>`).join('\n');
      const caps = Object.entries(r.capturas);
      ro.innerHTML = `<span>Caso <b data-caso>${r.i + 1}</b></span><span>Capturas <b data-capturas>${caps.length ? caps.map(([k, v]) => `${k} = ${esc(lit(v))}`).join(', ') : 'ninguna'}</b></span><span>Salida <b data-salida-match>${esc(r.salida)}</b></span>`;
    }
    opciones(); pintar();
  },
}]);

// ---------- 3. Validar la entrada ----------

// Cifras decimales de algunos alfabetos (Python acepta todas las de Unicode): 0-9, árabe, persa, devanagari y de ancho completo
const CEROS = [0x30, 0x660, 0x6f0, 0x966, 0xff10];
const valorCifra = (ch) => { const c = ch.codePointAt(0); for (const z of CEROS) if (c >= z && c <= z + 9) return c - z; return -1; };
// isdigit() también es True con superíndices, subíndices y números en círculo, que int() no acepta
const SOLO_ISDIGIT = /[²³¹⁰⁴-⁹₀-₉①-⑨]/u;
/** str.isdigit() de Python (para los alfabetos de arriba y los superíndices). */
export const isdigit = (t) => t.length > 0 && [...t].every((ch) => valorCifra(ch) >= 0 || SOLO_ISDIGIT.test(ch));
/** repr() de un str, como en los mensajes de error de Python. */
export function reprStr(t) {
  const q = t.includes("'") && !t.includes('"') ? '"' : "'";
  return q + t.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(new RegExp(q, 'g'), '\\' + q) + q;
}
/** repr() de un float de Python. */
export function reprFloat(v) {
  if (Number.isNaN(v)) return 'nan';
  if (!Number.isFinite(v)) return v > 0 ? 'inf' : '-inf';
  if (Object.is(v, -0)) return '-0.0';
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e16 || a < 1e-4)) return v.toExponential().replace(/e([+-])(\d)$/, 'e$10$2');
  const s = String(v); return /^-?\d+$/.test(s) ? s + '.0' : s;
}
// Pasa las cifras de otros alfabetos a 0-9 (devuelve null si hay alguna que el simulador no conoce)
const aAscii = (t) => [...t].map((ch) => { const d = valorCifra(ch); return d >= 0 ? String(d) : ch; }).join('');
/** int(texto) como Python: espacios a los lados, signo opcional, cifras con un _ entre ellas. */
export function intPy(t) {
  const s = aAscii(t.trim());
  if (/^[+-]?\d(_?\d)*$/.test(s)) return { ok: true, v: BigInt(s.replace(/_/g, '')).toString() };
  return { ok: false, v: `ValueError: invalid literal for int() with base 10: ${reprStr(t)}` };
}
/** float(texto) como Python. */
export function floatPy(t) {
  const s = aAscii(t.trim());
  if (/^[+-]?((\d(_?\d)*)(\.(\d(_?\d)*)?)?|\.\d(_?\d)*)([eE][+-]?\d(_?\d)*)?$/.test(s)) return { ok: true, v: reprFloat(Number(s.replace(/_/g, ''))) };
  if (/^[+-]?(inf|infinity|nan)$/i.test(s)) return { ok: true, v: /nan/i.test(s) ? 'nan' : s.startsWith('-') ? '-inf' : 'inf' };
  return { ok: false, v: `ValueError: could not convert string to float: ${reprStr(t)}` };
}

addSims('condiciones', [{
  tab: 'Validar',
  title: 'Antes de fiarte de lo que escribe el usuario',
  init(el, SIM) {
    const row = SIM.row(el);
    const w = document.createElement('div'); w.className = 'ctrl';
    w.innerHTML = '<label for="ei-entrada"><span>Lo que devolvería input("Edad: ")</span></label><input id="ei-entrada" type="text" autocomplete="off" spellcheck="false" value=" 25 ">';
    row.appendChild(w);
    const inp = w.querySelector('input');
    const row2 = SIM.row(el);
    ['25', ' 25 ', '-3', '150', 'veinte', '25.5', '1_000', '²', '٢٥', ''].forEach((t) => SIM.button(row2, t === '' ? '(vacío)' : JSON.stringify(t), () => { inp.value = t; pintar(); }));
    const tabla = document.createElement('div'); el.appendChild(tabla);
    const ro = SIM.readout(el);
    SIM.note(el, '<code>isdigit()</code> solo dice si todos los caracteres son cifras: rechaza negativos, espacios y decimales, aunque <code>int()</code> sí acepte algunos. Intentar la conversión con <code>try</code> y capturar el <code>ValueError</code> es más fiable. Y que sea un número no basta: después hay que comprobar el <b>rango</b>. Ojo con <code>isdigit()</code>: da True con caracteres como <code>²</code>, que <code>int()</code> no acepta, y <code>int()</code> sí acepta cifras de otros alfabetos, como <code>٢٥</code> (25 en cifras árabes).');
    inp.addEventListener('input', pintar);
    function pintar() {
      const t = inp.value, d = isdigit(t), i = intPy(t), f = floatPy(t);
      let veredicto;
      if (!i.ok) veredicto = 'except ValueError: «no es un número entero»';
      else if (+i.v < 0 || +i.v > 120) veredicto = `fuera de rango (${i.v})`;
      else veredicto = `edad válida: ${i.v}`;
      tabla.innerHTML = `<table class="ei-tabla"><thead><tr><th>Expresión</th><th>Resultado</th></tr></thead><tbody>
        <tr><td><code>texto</code></td><td><code>${esc(reprStr(t))}</code></td></tr>
        <tr><td><code>texto.isdigit()</code></td><td data-isdigit><code>${d ? 'True' : 'False'}</code></td></tr>
        <tr><td><code>int(texto)</code></td><td data-int class="${i.ok ? '' : 'ei-mal'}"><code>${esc(i.v)}</code></td></tr>
        <tr><td><code>float(texto)</code></td><td class="${f.ok ? '' : 'ei-mal'}"><code>${esc(f.v)}</code></td></tr></tbody></table>`;
      ro.innerHTML = `<span>Con try y rango 0-120 <b data-veredicto style="color:${veredicto.startsWith('edad') ? 'var(--good)' : 'var(--bad)'}">${esc(veredicto)}</b></span>`;
    }
    pintar();
  },
}]);

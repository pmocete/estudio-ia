// Simuladores del tema 3 de PIA·A: evaluación de expresiones paso a paso, división entera y resto, y fechas.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ================= Mini evaluador de expresiones con las reglas de Python =================
// Valores: {k:'int', v:BigInt} | {k:'float', v:number} | {k:'bool', v:boolean} | {k:'str', v:string} | {k:'none'}

class ErrorPy extends Error {}

const TOKEN = /\s*(?:(\d+\.\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|\d+[eE][+-]?\d+)|(\d+)|("[^"]*"|'[^']*')|(\*\*|\/\/|==|!=|<=|>=|[-+*/%<>()])|([A-Za-z_]\w*))/y;

export function tokenizar(src) {
  const out = []; TOKEN.lastIndex = 0; let i = 0;
  while (i < src.length) {
    if (/^\s*$/.test(src.slice(i))) break;
    TOKEN.lastIndex = i;
    const m = TOKEN.exec(src);
    if (!m) throw new ErrorPy(`SyntaxError: no entiendo «${src.slice(i).trim().slice(0, 12)}»`);
    i = TOKEN.lastIndex;
    if (m[1]) out.push({ t: 'num', val: { k: 'float', v: parseFloat(m[1]) } });
    else if (m[2]) {
      if (/^0+[1-9]/.test(m[2])) throw new ErrorPy('SyntaxError: leading zeros in decimal integer literals are not permitted');
      out.push({ t: 'num', val: { k: 'int', v: BigInt(m[2]) } });
    }
    else if (m[3]) out.push({ t: 'num', val: { k: 'str', v: m[3].slice(1, -1) } });
    else if (m[4]) out.push({ t: 'op', v: m[4] });
    else {
      const n = m[5];
      if (n === 'True' || n === 'False') out.push({ t: 'num', val: { k: 'bool', v: n === 'True' } });
      else if (n === 'None') out.push({ t: 'num', val: { k: 'none' } });
      else if (['and', 'or', 'not', 'in', 'is'].includes(n)) out.push({ t: 'op', v: n });
      else throw new ErrorPy(`NameError: name '${n}' is not defined`);
    }
  }
  return out;
}

/** Analizador por precedencias, de menor a mayor: or, and, not, comparaciones, + -, * / // %, signo, **. */
export function analizar(src) {
  const tk = tokenizar(src); let p = 0;
  const ver = (v) => tk[p] && tk[p].t === 'op' && tk[p].v === v;
  const tomar = (v) => { if (!ver(v)) throw new ErrorPy(`SyntaxError: se esperaba «${v}»`); p++; };
  function or() { let l = and(); while (ver('or')) { p++; l = { t: 'or', l, r: and() }; } return l; }
  function and() { let l = not(); while (ver('and')) { p++; l = { t: 'and', l, r: not() }; } return l; }
  function not() { if (ver('not')) { p++; return { t: 'not', e: not() }; } return cmp(); }
  function opCmp() {
    const t = tk[p]; if (!t || t.t !== 'op') return null;
    if (['==', '!=', '<', '<=', '>', '>='].includes(t.v)) { p++; return t.v; }
    if (t.v === 'in') { p++; return 'in'; }
    if (t.v === 'not' && tk[p + 1] && tk[p + 1].v === 'in') { p += 2; return 'not in'; }
    if (t.v === 'is') { p++; if (ver('not')) { p++; return 'is not'; } return 'is'; }
    return null;
  }
  function cmp() {
    const xs = [suma()], ops = [];
    for (let o = opCmp(); o; o = opCmp()) { ops.push(o); xs.push(suma()); }
    return ops.length ? { t: 'cmp', xs, ops } : xs[0];
  }
  function suma() { let l = prod(); while (ver('+') || ver('-')) { const op = tk[p++].v; l = { t: 'bin', op, l, r: prod() }; } return l; }
  function prod() { let l = unario(); while (ver('*') || ver('/') || ver('//') || ver('%')) { const op = tk[p++].v; l = { t: 'bin', op, l, r: unario() }; } return l; }
  function unario() { if (ver('-') || ver('+')) { const op = tk[p++].v; return { t: 'un', op, e: unario() }; } return pot(); }
  function pot() { const b = atomo(); if (ver('**')) { p++; return { t: 'bin', op: '**', l: b, r: unario() }; } return b; }
  function atomo() {
    const t = tk[p];
    if (!t) throw new ErrorPy('SyntaxError: la expresión está incompleta');
    if (t.t === 'num') { p++; return { t: 'val', val: t.val }; }
    if (ver('(')) { p++; const e = or(); tomar(')'); e.paren = true; return e; }
    throw new ErrorPy(`SyntaxError: no esperaba «${t.v}»`);
  }
  const e = or();
  if (p < tk.length) throw new ErrorPy(`SyntaxError: sobra «${tk[p].v ?? ''}»`);
  return e;
}

export function reprPy(x) {
  switch (x.k) {
    case 'int': return x.v.toString();
    case 'bool': return x.v ? 'True' : 'False';
    case 'none': return 'None';
    case 'str': return x.v.includes("'") && !x.v.includes('"') ? '"' + x.v + '"' : "'" + x.v.replace(/'/g, "\\'") + "'";
    default: {
      const v = x.v;
      if (!Number.isFinite(v)) return Number.isNaN(v) ? 'nan' : v > 0 ? 'inf' : '-inf';
      if (Object.is(v, -0)) return '-0.0';
      const a = Math.abs(v);
      // Python pasa a notación exponencial a partir de 1e16 y por debajo de 1e-4
      if (a !== 0 && (a >= 1e16 || a < 1e-4)) return v.toExponential().replace(/e([+-])(\d)$/, 'e$10$2');
      let s = String(v);
      if (/^-?\d+$/.test(s)) s += '.0';
      return s;
    }
  }
}
const nombreTipo = (x) => ({ int: 'int', float: 'float', bool: 'bool', str: 'str', none: 'NoneType' })[x.k];
const verdad = (x) => (x.k === 'none' ? false : x.k === 'str' ? x.v.length > 0 : x.k === 'int' ? x.v !== 0n : x.k === 'float' ? x.v !== 0 : x.v);
const numerico = (x) => x.k === 'int' || x.k === 'float' || x.k === 'bool';
const comoInt = (x) => (x.k === 'bool' ? (x.v ? 1n : 0n) : x.v);
const comoFloat = (x) => (x.k === 'float' ? x.v : Number(comoInt(x)));
const floorDiv = (a, b) => { const q = a / b; return (a % b !== 0n && (a < 0n) !== (b < 0n)) ? q - 1n : q; };

/** divmod de floats tal como lo hace CPython (no es Math.floor(x / y): 1 // 0.1 da 9.0). */
function divmodFloat(x, y) {
  let mod = x % y, div = (x - mod) / y;
  if (mod) { if ((y < 0) !== (mod < 0)) { mod += y; div -= 1; } } else mod = y < 0 ? -0 : 0;
  let fl;
  if (div) { fl = Math.floor(div); if (div - fl > 0.5) fl += 1; } else fl = (x / y < 0 || Object.is(x / y, -0)) ? -0 : 0;
  return [fl, mod];
}
function potenciaFloat(x, y) {
  if (x === 0 && y < 0) throw new ErrorPy('ZeroDivisionError: zero to a negative power');
  if (x < 0 && !Number.isInteger(y)) throw new ErrorPy('El resultado es un número complejo: el simulador no los maneja');
  const r = x ** y;
  if (!Number.isFinite(r) && Number.isFinite(x) && Number.isFinite(y)) throw new ErrorPy("OverflowError: (34, 'Numerical result out of range')");
  return { k: 'float', v: r };
}

function aritmetica(op, a, b) {
  if (op === '+' && a.k === 'str' && b.k === 'str') return { k: 'str', v: a.v + b.v };
  if (op === '*' && ((a.k === 'str' && (b.k === 'int' || b.k === 'bool')) || (b.k === 'str' && (a.k === 'int' || a.k === 'bool')))) {
    const [s, n] = a.k === 'str' ? [a, b] : [b, a]; const veces = Math.max(0, Number(comoInt(n)));
    if (s.v.length * veces > 10000) throw new ErrorPy('El simulador no crea textos tan largos');
    return { k: 'str', v: s.v.repeat(veces) };
  }
  if (op === '*' && (a.k === 'str' || b.k === 'str') && (a.k === 'float' || b.k === 'float')) throw new ErrorPy("TypeError: can't multiply sequence by non-int of type 'float'");
  if (!numerico(a) || !numerico(b)) {
    if (op === '+' && a.k === 'str') throw new ErrorPy(`TypeError: can only concatenate str (not "${nombreTipo(a.k === 'str' ? b : a)}") to str`);
    throw new ErrorPy(`TypeError: unsupported operand type(s) for ${op}: '${nombreTipo(a)}' and '${nombreTipo(b)}'`);
  }
  const enteros = a.k !== 'float' && b.k !== 'float';
  if (op === '/') { const d = comoFloat(b); if (d === 0) throw new ErrorPy('ZeroDivisionError: division by zero'); return { k: 'float', v: comoFloat(a) / d }; }
  if (enteros) {
    const x = comoInt(a), y = comoInt(b);
    switch (op) {
      case '+': return { k: 'int', v: x + y };
      case '-': return { k: 'int', v: x - y };
      case '*': return { k: 'int', v: x * y };
      case '//': if (y === 0n) throw new ErrorPy('ZeroDivisionError: division by zero'); return { k: 'int', v: floorDiv(x, y) };
      case '%': if (y === 0n) throw new ErrorPy('ZeroDivisionError: division by zero'); return { k: 'int', v: x - y * floorDiv(x, y) };
      case '**':
        if (y < 0n) { if (x === 0n) throw new ErrorPy('ZeroDivisionError: zero to a negative power'); return potenciaFloat(Number(x), Number(y)); }
        if (x !== 0n && x !== 1n && x !== -1n && (x < 0n ? -x : x).toString(2).length * Number(y) > 100000) throw new ErrorPy('El simulador no calcula potencias tan grandes (Python sí)');
        return { k: 'int', v: x ** y };
    }
  }
  const x = comoFloat(a), y = comoFloat(b);
  switch (op) {
    case '+': return { k: 'float', v: x + y };
    case '-': return { k: 'float', v: x - y };
    case '*': return { k: 'float', v: x * y };
    case '//': if (y === 0) throw new ErrorPy('ZeroDivisionError: division by zero'); return { k: 'float', v: divmodFloat(x, y)[0] };
    case '%': if (y === 0) throw new ErrorPy('ZeroDivisionError: division by zero'); return { k: 'float', v: divmodFloat(x, y)[1] };
    case '**': return potenciaFloat(x, y);
  }
  throw new ErrorPy('operación no soportada');
}

function comparar(op, a, b) {
  if (op === 'in' || op === 'not in') {
    if (b.k !== 'str') throw new ErrorPy(`TypeError: argument of type '${nombreTipo(b)}' is not a container or iterable`);
    if (a.k !== 'str') throw new ErrorPy(`TypeError: 'in <string>' requires string as left operand, not ${nombreTipo(a)}`);
    const r = b.v.includes(a.v); return op === 'in' ? r : !r;
  }
  if (op === 'is' || op === 'is not') {
    const fijos = (x) => x.k === 'none' || x.k === 'bool';
    if (!fijos(a) && !fijos(b)) throw new ErrorPy('El simulador solo usa «is» con None, True o False (con números o textos el resultado depende de detalles internos)');
    const r = a.k === b.k && (a.k === 'none' || a.v === b.v); return op === 'is' ? r : !r;
  }
  if (op === '==' || op === '!=') {
    let r;
    if (numerico(a) && numerico(b)) r = a.k === 'float' || b.k === 'float' ? comoFloat(a) === comoFloat(b) : comoInt(a) === comoInt(b);
    else r = a.k === b.k && (a.k === 'none' || a.v === b.v);
    return op === '==' ? r : !r;
  }
  let x, y;
  if (numerico(a) && numerico(b)) { if (a.k === 'float' || b.k === 'float') { x = comoFloat(a); y = comoFloat(b); } else { x = comoInt(a); y = comoInt(b); } }
  else if (a.k === 'str' && b.k === 'str') { x = a.v; y = b.v; }
  else throw new ErrorPy(`TypeError: '${op}' not supported between instances of '${nombreTipo(a)}' and '${nombreTipo(b)}'`);
  return { '<': x < y, '<=': x <= y, '>': x > y, '>=': x >= y }[op];
}

const esVal = (n) => n.t === 'val';
const conParen = (nuevo, viejo) => (viejo.paren && !esVal(nuevo) ? { ...nuevo, paren: true } : nuevo);

/** Un paso de reducción en el orden de Python. Devuelve {nodo, regla, foco} o null si ya es un valor. foco = el subárbol que se reduce. */
export function paso(n) {
  if (esVal(n)) return null;
  const sub = (k) => { const r = paso(n[k]); if (!r) return null; return { ...r, nodo: { ...n, [k]: r.nodo } }; };
  if (n.t === 'and' || n.t === 'or') {
    if (!esVal(n.l)) return sub('l');
    const v = verdad(n.l.val);
    if (n.t === 'and') return v ? { nodo: conParen(n.r, n), foco: n, regla: `${reprPy(n.l.val)} es verdadero: «and» devuelve lo de la derecha` }
      : { nodo: n.l, foco: n, regla: `cortocircuito: ${reprPy(n.l.val)} es falso, «and» lo devuelve sin evaluar la derecha` };
    return v ? { nodo: n.l, foco: n, regla: `cortocircuito: ${reprPy(n.l.val)} es verdadero, «or» lo devuelve sin evaluar la derecha` }
      : { nodo: conParen(n.r, n), foco: n, regla: `${reprPy(n.l.val)} es falso: «or» devuelve lo de la derecha` };
  }
  if (n.t === 'not') { if (!esVal(n.e)) return sub('e'); return { nodo: { t: 'val', val: { k: 'bool', v: !verdad(n.e.val) } }, foco: n, regla: '«not» invierte el valor de verdad' }; }
  if (n.t === 'un') {
    if (!esVal(n.e)) return sub('e');
    const x = n.e.val;
    if (!numerico(x)) throw new ErrorPy(`TypeError: bad operand type for unary ${n.op}: '${nombreTipo(x)}'`);
    const v = n.op === '-' ? (x.k === 'float' ? { k: 'float', v: -x.v } : { k: 'int', v: -comoInt(x) }) : (x.k === 'float' ? x : { k: 'int', v: comoInt(x) });
    return { nodo: { t: 'val', val: v }, foco: n, regla: `signo ${n.op}` };
  }
  if (n.t === 'bin') {
    if (!esVal(n.l)) return sub('l');
    if (!esVal(n.r)) return sub('r');
    return { nodo: { t: 'val', val: aritmetica(n.op, n.l.val, n.r.val) }, foco: n, regla: REGLA[n.op] };
  }
  if (n.t === 'cmp') {
    for (const i of [0, 1]) if (!esVal(n.xs[i])) {
      const r = paso(n.xs[i]); const xs = [...n.xs]; xs[i] = r.nodo; return { ...r, nodo: { ...n, xs } };
    }
    const ok = comparar(n.ops[0], n.xs[0].val, n.xs[1].val);
    const res = { t: 'val', val: { k: 'bool', v: ok } };
    if (n.ops.length === 1) return { nodo: res, foco: n, regla: `comparación «${n.ops[0]}»` };
    if (!ok) return { nodo: res, foco: n, regla: 'comparación encadenada: el primer tramo es False, el resultado es False sin mirar el resto' };
    return { nodo: { ...n, xs: n.xs.slice(1), ops: n.ops.slice(1) }, foco: { t: 'cmp', xs: n.xs.slice(0, 2), ops: n.ops.slice(0, 1) }, regla: 'comparación encadenada: el primer tramo es True, se sigue con el siguiente', tramo: true };
  }
  throw new ErrorPy('nodo desconocido');
}

// Un valor negativo como base de ** se escribe entre paréntesis: -3 ** 2 sería otra expresión
const negativo = (n) => n.t === 'val' && (n.val.k === 'int' ? n.val.v < 0n : n.val.k === 'float' && (n.val.v < 0 || Object.is(n.val.v, -0)));
/** Escribe el árbol; marca con <mark> el subárbol foco. */
export function escribir(n, foco, html = true) {
  const w = (x) => escribir(x, foco, html);
  let s;
  if (n.t === 'val') s = esc(reprPy(n.val));
  else if (n.t === 'and' || n.t === 'or') s = `${w(n.l)} ${n.t} ${w(n.r)}`;
  else if (n.t === 'not') s = `not ${w(n.e)}`;
  else if (n.t === 'un') s = `${n.op}${negativo(n.e) ? `(${w(n.e)})` : w(n.e)}`;
  else if (n.t === 'bin') s = `${n.op === '**' && negativo(n.l) ? `(${w(n.l)})` : w(n.l)} ${n.op} ${w(n.r)}`;
  else if (n.t === 'cmp') {
    const parts = n.xs.map(w);
    if (foco && foco.t === 'cmp' && foco !== n && n.xs[0] === foco.xs[0] && n.xs[1] === foco.xs[1] && html) {
      s = `<mark>${parts[0]} ${esc(n.ops[0])} ${parts[1]}</mark>` + n.ops.slice(1).map((o, i) => ` ${esc(o)} ${parts[i + 2]}`).join('');
    } else s = parts[0] + n.ops.map((o, i) => ` ${esc(o)} ${parts[i + 1]}`).join('');
  }
  if (n.paren && n.t !== 'val') s = `(${s})`;
  return html && n === foco ? `<mark>${s}</mark>` : s;
}

/** Todos los pasos desde la expresión hasta su valor. */
export function evaluarPasos(src, max = 300) {
  let n = analizar(src);
  const pasos = [];
  for (let i = 0; i < max; i++) {
    let r;
    try { r = paso(n); } catch (e) { pasos.push({ html: escribir(n), regla: 'error', error: e.message }); return { pasos, error: e.message }; }
    if (!r) break;
    pasos.push({ html: escribir(n, r.foco), regla: r.regla });
    n = r.nodo;
  }
  pasos.push({ html: `<b>${escribir(n)}</b>`, regla: 'resultado' });
  if (n.t !== 'val') return { pasos, error: 'Demasiados pasos para mostrarlos: prueba una expresión más corta' };
  return { pasos, valor: reprPy(n.val) };
}

const REGLA = {
  '**': 'potencia: lo primero (y de derecha a izquierda)', '*': 'multiplicación: antes que + y -', '/': 'división: siempre da float',
  '//': 'división entera: redondea hacia abajo', '%': 'resto de la división entera', '+': 'suma (de izquierda a derecha)', '-': 'resta (de izquierda a derecha)',
};

export const PRESETS = [
  '4 + 3 * 5', '(4 + 3) * 5', '2 ** 3 ** 2', '-2 ** 2', '10 - 4 - 3', '17 // 5 * 5 + 17 % 5', '-7 // 2', '7 / 2 * 2',
  'not True or True', 'True or True and False', '0 and 1 / 0', '16 <= 17 < 18', '3 < 5 < 4', '"" or "invitado"',
  '"IA" in "Programación de IA" and 2 > 1', '0.1 + 0.2 == 0.3', '"5" + 3',
];

registerTopic({
  id: 'operadores',
  simTab: 'Paso a paso',
  simTitle: 'Cómo resuelve Python una expresión',
  initSim(el, SIM) {
    const S = { src: PRESETS[0] };
    const row = SIM.row(el);
    const sel = SIM.select(row, 'Ejemplo', PRESETS.map((p, i) => [i, esc(p)]), (v) => { S.src = PRESETS[+v]; inp.value = S.src; pintar(); });
    const w = document.createElement('div'); w.className = 'ctrl';
    w.innerHTML = '<label for="ei-expr"><span>Expresión (puedes escribir la tuya)</span></label><input id="ei-expr" type="text" spellcheck="false" autocomplete="off">';
    row.appendChild(w);
    const inp = w.querySelector('input'); inp.value = S.src;
    inp.addEventListener('input', () => { S.src = inp.value; sel.value = PRESETS.includes(inp.value) ? String(PRESETS.indexOf(inp.value)) : ''; pintar(); });
    const lista = document.createElement('ol'); lista.className = 'ei-pasos'; el.appendChild(lista);
    const ro = SIM.readout(el);
    SIM.note(el, 'Cada línea marca la parte que Python resuelve a continuación y la regla que lo decide. Admite números, textos entre comillas (sin secuencias de escape), True, False, None, los operadores aritméticos, las comparaciones, in, is, not, and, or y paréntesis.');
    function pintar() {
      let r;
      try { r = evaluarPasos(S.src); } catch (e) { lista.innerHTML = ''; ro.innerHTML = `<span>Resultado <b data-valor style="color:var(--bad)">${esc(e.message)}</b></span>`; return; }
      lista.innerHTML = r.pasos.map((p) => `<li><code>${p.html}</code><small>${p.error ? `<span style="color:var(--bad)">${esc(p.error)}</span>` : esc(p.regla)}</small></li>`).join('');
      ro.innerHTML = `<span>Pasos <b>${r.pasos.length - 1}</b></span><span>Resultado <b data-valor style="color:${r.error ? 'var(--bad)' : ''}">${esc(r.error ?? r.valor)}</b></span>`;
    }
    pintar();
  },
});

// ================= División entera y resto =================

export function divmodPy(a, b) { if (b === 0) return null; const q = Math.floor(a / b); return [q, a - b * q]; }

addSims('operadores', [{
  tab: '// y %',
  title: 'Repartir en grupos: cociente y resto',
  init(el, SIM) {
    const C = SIM.col();
    const S = { a: 17, b: 5 };
    const row = SIM.row(el);
    SIM.slider(row, { label: 'Dividendo a', min: -20, max: 30, step: 1, value: S.a }, (v) => { S.a = v; pintar(); });
    SIM.slider(row, { label: 'Divisor b', min: -9, max: 9, step: 1, value: S.b }, (v) => { S.b = v; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.3, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Recta numérica partida en grupos del tamaño del divisor');
    SIM.note(el, '<code>a // b</code> cuenta cuántos grupos completos de tamaño b caben <b>por debajo</b> de a, y <code>a % b</code> es lo que sobra desde el último corte hasta a. Siempre se cumple <code>a == b * (a // b) + a % b</code>. Con a negativo, el corte queda por debajo (más a la izquierda) de a: por eso <code>-7 // 2</code> da −4 y el resto es positivo. Con b negativo pasa al revés: el corte queda por encima y el resto es negativo (<code>7 % -2</code> da −1); el resto siempre lleva el signo del divisor.');
    function pintar() {
      if (S.b === 0) { ro.innerHTML = `<span><code>${S.a} // 0</code> → <b data-cociente style="color:var(--bad)">ZeroDivisionError</b></span><span><b data-resto>no se puede dividir entre 0</b></span>`; cv.redraw(); return; }
      const [q, r] = divmodPy(S.a, S.b);
      ro.innerHTML = `<span><code>${S.a} // ${S.b}</code> = <b data-cociente>${q}</b></span><span><code>${S.a} % ${S.b}</code> = <b data-resto>${r}</b></span><span><code>${S.b} * ${q} + ${r}</code> = <b>${S.b * q + r}</b></span><span><code>int(${S.a} / ${S.b})</code> = <b>${Math.trunc(S.a / S.b)}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const lo = -21, hi = 31, x = (v) => 12 + ((v - lo) / (hi - lo)) * (w - 24), y0 = h * 0.55;
      if (S.b === 0) return;
      const [q] = divmodPy(S.a, S.b), corte = S.b * q, ancho = Math.abs(S.b);
      ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x(lo), y0); ctx.lineTo(x(hi), y0); ctx.stroke();
      ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      // grupos completos desde 0 hasta el corte
      const n = Math.abs(q);
      for (let g = 0; g < n; g++) {
        const ini = corte >= 0 ? g * ancho : -(g + 1) * ancho;
        ctx.fillStyle = g % 2 ? C.c1 : C.c5; ctx.globalAlpha = 0.55;
        ctx.fillRect(x(ini) + 1, y0 - 22, x(ini + ancho) - x(ini) - 2, 18);
      }
      ctx.globalAlpha = 1;
      // resto
      if (S.a !== corte) { ctx.fillStyle = C.c2; ctx.fillRect(Math.min(x(corte), x(S.a)), y0 - 22, Math.abs(x(S.a) - x(corte)), 18); }
      for (let v = -20; v <= 30; v += 5) { ctx.fillStyle = C.muted; ctx.fillRect(x(v), y0 - 3, 1, 6); ctx.fillText(String(v), x(v), y0 + 6); }
      const marca = (v, t, col, arriba) => { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x(v), y0 - 30); ctx.lineTo(x(v), y0 + 4); ctx.stroke(); ctx.fillStyle = col; ctx.textBaseline = 'bottom'; ctx.fillText(t, x(v), arriba ? y0 - 32 : y0 - 32); };
      marca(0, '0', C.muted, true);
      marca(corte, `corte ${corte}`, C.c5, true);
      ctx.fillStyle = C.ink; ctx.textBaseline = 'top'; ctx.font = '13px system-ui, sans-serif';
      ctx.fillText(`a = ${S.a}`, x(S.a), y0 + 22);
      ctx.fillStyle = C.c2; ctx.beginPath(); ctx.arc(x(S.a), y0, 5, 0, 7); ctx.fill();
    }
    pintar();
  },
}]);

// ================= Fechas =================

const DIAS_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DIAS_ES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const MESES_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Días desde 1970-01-01 de una fecha ISO (sin husos horarios). */
export const diaJuliano = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
export const isoDe = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
/** weekday() de Python: lunes = 0. */
export const weekday = (iso) => (((diaJuliano(iso) + 3) % 7) + 7) % 7;
/** strftime con los códigos más usados (locale por defecto, en inglés, como Python). */
export function strftime(iso, fmt) {
  const [y, m, d] = iso.split('-').map(Number), wd = weekday(iso);
  const p2 = (n) => String(n).padStart(2, '0');
  const doy = diaJuliano(iso) - diaJuliano(`${y}-01-01`) + 1;
  return fmt.replace(/%([dmYyAaBbjH%M])/g, (_, c) => ({
    d: p2(d), m: p2(m), Y: String(y), y: p2(y % 100), A: DIAS_EN[wd], a: DIAS_EN[wd].slice(0, 3), B: MESES_EN[m - 1], b: MESES_EN[m - 1].slice(0, 3),
    j: String(doy).padStart(3, '0'), H: '00', M: '00', '%': '%',
  })[c]);
}
/** repr de un timedelta de días enteros, como str(timedelta) en Python. */
export function strTimedelta(dias) {
  if (dias === 0) return '0:00:00';
  return `${dias} day${Math.abs(dias) === 1 ? '' : 's'}, 0:00:00`;
}

addSims('operadores', [{
  tab: 'Fechas',
  title: 'Restar fechas, sumar días y darles formato',
  init(el, SIM) {
    const S = { a: '2026-12-29', b: '2027-01-06', n: 7, fmt: '%d/%m/%Y' };
    const row = SIM.row(el);
    const fecha = (label, k) => {
      const w = document.createElement('div'); w.className = 'ctrl'; const id = 'f' + Math.random().toString(36).slice(2, 7);
      w.innerHTML = `<label for="${id}"><span>${label}</span></label><input type="date" id="${id}" value="${S[k]}" min="1900-01-01" max="2100-12-31">`;
      row.appendChild(w); w.querySelector('input').addEventListener('input', (e) => { if (e.target.value) { S[k] = e.target.value; pintar(); } });
    };
    fecha('hoy', 'a'); fecha('entrega', 'b');
    const row2 = SIM.row(el);
    SIM.slider(row2, { label: 'Días a restar a la entrega (timedelta)', min: 0, max: 60, step: 1, value: S.n }, (v) => { S.n = v; pintar(); });
    SIM.select(row2, 'Formato de strftime', [['%d/%m/%Y', '%d/%m/%Y'], ['%Y-%m-%d', '%Y-%m-%d'], ['%A %d %B %Y', '%A %d %B %Y'], ['%a %d-%b-%y', '%a %d-%b-%y'], ['día %j del año', 'día %j del año']], (v) => { S.fmt = v; pintar(); });
    const tabla = document.createElement('div'); el.appendChild(tabla);
    SIM.note(el, 'Lo que escribiría Python con <code>from datetime import date, timedelta</code>. Fíjate en que <code>%A</code> y <code>%B</code> salen en inglés: es el idioma por defecto de Python. Para el día de la semana en castellano lo más fiable es <code>weekday()</code> (lunes = 0) y una lista propia de nombres.');
    function pintar() {
      const d = diaJuliano(S.b) - diaJuliano(S.a);
      const aviso = isoDe(diaJuliano(S.b) - S.n);
      const [ya, ma, da] = S.a.split('-').map(Number), [yb, mb, db] = S.b.split('-').map(Number);
      const filas = [
        [`entrega - hoy`, strTimedelta(d), 'un timedelta'],
        [`(entrega - hoy).days`, String(d), 'días, como int'],
        [`entrega - timedelta(days=${S.n})`, aviso, `un ${DIAS_ES[weekday(aviso)]}`],
        [`entrega.weekday()`, String(weekday(S.b)), DIAS_ES[weekday(S.b)]],
        [`entrega.strftime("${S.fmt}")`, `'${strftime(S.b, S.fmt)}'`, 'texto'],
        [`entrega > hoy`, d > 0 ? 'True' : 'False', 'las fechas se comparan'],
      ];
      tabla.innerHTML = `<table class="ei-tabla"><thead><tr><th>Expresión</th><th>Resultado</th><th></th></tr></thead><tbody>${filas.map(([a, b, c], i) =>
        `<tr><td><code>${esc(a)}</code></td><td data-fila="${i}"><code>${esc(b)}</code></td><td><small>${esc(c)}</small></td></tr>`).join('')}</tbody></table>
        <p class="note">hoy = <code>date(${ya}, ${ma}, ${da})</code> · entrega = <code>date(${yb}, ${mb}, ${db})</code></p>`;
    }
    pintar();
  },
}]);

// Simuladores del tema 2 de PIA·A: nombres y objetos, conversiones, formatos de f-string y decimales en coma flotante.
// Las tablas de resultados se han generado ejecutando Python de verdad.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- 1. Nombres y objetos ----------

/** Cada programa: líneas y, tras cada línea, el estado {nombres: {n: idObjeto}, objetos: {id: [tipo, valor]}}. */
export const PROGRAMAS = {
  numeros: {
    nombre: 'Números (inmutables)',
    lineas: ['a = 1000', 'b = a', 'a = a + 1', 'print(a, b)'],
    estados: [
      { nombres: { a: 1 }, objetos: { 1: ['int', '1000'] } },
      { nombres: { a: 1, b: 1 }, objetos: { 1: ['int', '1000'] } },
      { nombres: { a: 2, b: 1 }, objetos: { 1: ['int', '1000'], 2: ['int', '1001'] } },
      { nombres: { a: 2, b: 1 }, objetos: { 1: ['int', '1000'], 2: ['int', '1001'] }, salida: '1001 1000' },
    ],
    pregunta: ['a', 'b'],
  },
  listas: {
    nombre: 'Listas (mutables)',
    lineas: ['notas = [7, 8]', 'copia = notas', 'copia.append(10)', 'otra = notas.copy()', 'otra.append(5)', 'print(notas)'],
    estados: [
      { nombres: { notas: 1 }, objetos: { 1: ['list', '[7, 8]'] } },
      { nombres: { notas: 1, copia: 1 }, objetos: { 1: ['list', '[7, 8]'] } },
      { nombres: { notas: 1, copia: 1 }, objetos: { 1: ['list', '[7, 8, 10]'] } },
      { nombres: { notas: 1, copia: 1, otra: 2 }, objetos: { 1: ['list', '[7, 8, 10]'], 2: ['list', '[7, 8, 10]'] } },
      { nombres: { notas: 1, copia: 1, otra: 2 }, objetos: { 1: ['list', '[7, 8, 10]'], 2: ['list', '[7, 8, 10, 5]'] } },
      { nombres: { notas: 1, copia: 1, otra: 2 }, objetos: { 1: ['list', '[7, 8, 10]'], 2: ['list', '[7, 8, 10, 5]'] }, salida: '[7, 8, 10]' },
    ],
    pregunta: ['notas', 'copia'],
  },
  texto: {
    nombre: 'Texto (inmutable)',
    lineas: ['s = "IA"', 't = s', 's = s + "!"', 'del t', 'print(s)'],
    estados: [
      { nombres: { s: 1 }, objetos: { 1: ['str', "'IA'"] } },
      { nombres: { s: 1, t: 1 }, objetos: { 1: ['str', "'IA'"] } },
      { nombres: { s: 2, t: 1 }, objetos: { 1: ['str', "'IA'"], 2: ['str', "'IA!'"] } },
      { nombres: { s: 2 }, objetos: { 1: ['str', "'IA'"], 2: ['str', "'IA!'"] } },
      { nombres: { s: 2 }, objetos: { 1: ['str', "'IA'"], 2: ['str', "'IA!'"] }, salida: 'IA!' },
    ],
    pregunta: ['s', 't'],
  },
};

registerTopic({
  id: 'variables',
  simTab: 'Nombres y objetos',
  simTitle: 'Una variable es una etiqueta pegada a un objeto',
  initSim(el, SIM) {
    const C = SIM.col();
    const S = { prog: 'numeros', paso: 0 };
    const row = SIM.row(el);
    SIM.select(row, 'Programa', Object.entries(PROGRAMAS).map(([k, p]) => [k, p.nombre]), (v) => { S.prog = v; S.paso = 0; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, '← Atrás', () => { S.paso = Math.max(0, S.paso - 1); pintar(); });
    SIM.button(row2, 'Ejecutar la siguiente línea', () => { S.paso = Math.min(PROGRAMAS[S.prog].lineas.length, S.paso + 1); pintar(); }, 'pri');
    const codigo = document.createElement('pre'); codigo.className = 'ei-codigo'; el.appendChild(codigo);
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.42, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Nombres a la izquierda, objetos en memoria a la derecha y flechas de cada nombre a su objeto');
    SIM.note(el, 'A la izquierda, los nombres; a la derecha, los objetos que hay en memoria, con su tipo y su identidad (lo que devolvería <code>id()</code>, aquí simplificado a #1, #2…). Asignar <b>no copia</b>: pega otra etiqueta al mismo objeto. Un objeto sin ninguna etiqueta (en gris) ya no se puede usar y Python liberará su memoria.');

    function estado() { const p = PROGRAMAS[S.prog]; return S.paso ? p.estados[S.paso - 1] : { nombres: {}, objetos: {} }; }
    function pintar() {
      const p = PROGRAMAS[S.prog], e = estado();
      codigo.innerHTML = p.lineas.map((l, i) => `<span class="${i === S.paso - 1 ? 'ei-codigo__act' : i < S.paso ? 'ei-codigo__hecha' : ''}">${String(i + 1).padStart(2)}  ${esc(l)}</span>`).join('\n');
      const [x, y] = p.pregunta;
      const is = x in e.nombres && y in e.nombres ? (e.nombres[x] === e.nombres[y] ? 'True' : 'False') : 'NameError';
      ro.innerHTML = `<span>Línea <b data-linea>${S.paso} de ${p.lineas.length}</b></span>` +
        `<span><code>${x} is ${y}</code> <b data-is>${is}</b></span>` +
        `<span>Salida <b data-salida>${e.salida ? esc(e.salida) : '—'}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const e = estado();
      const nombres = Object.keys(e.nombres), objs = Object.keys(e.objetos);
      ctx.font = '15px ui-monospace, monospace'; ctx.textBaseline = 'middle';
      ctx.fillStyle = C.muted; ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('Nombres', 10, 14); ctx.fillText('Objetos en memoria', w * 0.45, 14);
      if (!nombres.length) { ctx.fillText('(todavía no se ha ejecutado nada)', 10, h / 2); return; }
      const yN = (i) => 44 + i * Math.min(54, (h - 60) / Math.max(1, nombres.length - 1 || 1));
      const yO = (i) => 44 + i * Math.min(80, (h - 70) / Math.max(1, objs.length - 1 || 1));
      const bw = Math.min(260, w * 0.5), bx = w * 0.45;
      objs.forEach((id, i) => {
        const vivo = Object.values(e.nombres).includes(+id);
        const [tipo, valor] = e.objetos[id];
        const y = yO(i);
        ctx.globalAlpha = vivo ? 1 : 0.35;
        ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.fillStyle = C.mist;
        ctx.beginPath(); ctx.roundRect(bx, y - 20, bw, 40, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`#${id} · ${tipo}`, bx + 8, y - 9);
        ctx.fillStyle = C.ink; ctx.font = '15px ui-monospace, monospace';
        ctx.fillText(valor, bx + 8, y + 8);
        if (!vivo) { ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillText('sin nombres', bx + bw - 8, y - 9); }
        ctx.globalAlpha = 1;
      });
      nombres.forEach((n, i) => {
        const y = yN(i), id = e.nombres[n], j = objs.indexOf(String(id));
        const col = C.cls[i % C.cls.length];
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(10, y - 15, 90, 30, 6); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '15px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText(n, 55, y);
        const ty = yO(j);
        ctx.strokeStyle = col; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(102, y); ctx.bezierCurveTo(bx - 60, y, bx - 60, ty, bx - 4, ty); ctx.stroke();
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(bx - 2, ty); ctx.lineTo(bx - 12, ty - 6); ctx.lineTo(bx - 12, ty + 6); ctx.fill();
      });
    }
    pintar();
  },
});

// ---------- 2. Conversiones ----------

export const FUNCIONES = ['int', 'float', 'str', 'bool', 'round'];
/** Resultado de cada función sobre cada valor, generado con Python 3. */
export const CONVERSIONES = {
  '12.8': ['12', '12.8', "'12.8'", 'True', '13'],
  '-12.8': ['-12', '-12.8', "'-12.8'", 'True', '-13'],
  '2.5': ['2', '2.5', "'2.5'", 'True', '2'],
  '"42"': ['42', '42.0', "'42'", 'True', "TypeError: type str doesn't define __round__ method"],
  '" 42 "': ['42', '42.0', "' 42 '", 'True', "TypeError: type str doesn't define __round__ method"],
  '"12.8"': ["ValueError: invalid literal for int() with base 10: '12.8'", '12.8', "'12.8'", 'True', "TypeError: type str doesn't define __round__ method"],
  '"3,5"': ["ValueError: invalid literal for int() with base 10: '3,5'", "ValueError: could not convert string to float: '3,5'", "'3,5'", 'True', "TypeError: type str doesn't define __round__ method"],
  '""': ["ValueError: invalid literal for int() with base 10: ''", "ValueError: could not convert string to float: ''", "''", 'False', "TypeError: type str doesn't define __round__ method"],
  '"False"': ["ValueError: invalid literal for int() with base 10: 'False'", "ValueError: could not convert string to float: 'False'", "'False'", 'True', "TypeError: type str doesn't define __round__ method"],
  '0': ['0', '0.0', "'0'", 'False', '0'],
  'True': ['1', '1.0', "'True'", 'True', '1'],
  'None': ["TypeError: int() argument must be a string, a bytes-like object or a real number, not 'NoneType'", "TypeError: float() argument must be a string or a real number, not 'NoneType'", "'None'", 'False', "TypeError: type NoneType doesn't define __round__ method"],
};
const POR_QUE = {
  int: 'int() quita la parte decimal hacia el cero (no redondea). De un texto, solo acepta un entero escrito con cifras; los espacios de los lados se ignoran.',
  float: 'float() acepta textos con punto decimal; la coma no es un separador decimal en Python.',
  str: 'str() convierte cualquier cosa en su texto. Las comillas del resultado indican que es un str.',
  bool: 'bool() da False solo para los valores «vacíos»: 0, 0.0, "", None y colecciones vacías. Cualquier texto no vacío, incluido "False", es True.',
  round: 'round() redondea números; los .5 exactos van al par más cercano (2.5 → 2, 3.5 → 4). No acepta textos.',
};

addSims('variables', [{
  tab: 'Conversiones',
  title: 'Qué hace cada conversión con cada valor',
  init(el, SIM) {
    const S = { v: '"12.8"', f: 'int' };
    const row = SIM.row(el);
    // los valores llevan comillas: en las opciones se usa su posición
    const CLAVES = Object.keys(CONVERSIONES);
    SIM.select(row, 'Valor', CLAVES.map((k, i) => [i, esc(k)]), (v) => { S.v = CLAVES[+v]; pintar(); }).value = String(CLAVES.indexOf(S.v));
    SIM.select(row, 'Función', FUNCIONES.map((f) => [f, f + '()']), (v) => { S.f = v; pintar(); });
    const ro = SIM.readout(el);
    const tabla = document.createElement('div'); tabla.className = 'ei-scroll'; el.appendChild(tabla);
    SIM.note(el, 'Los valores entre comillas son textos (<code>str</code>), como los que devuelve <code>input()</code>. Las casillas rojas son errores: el programa se pararía ahí. Pulsa una casilla para ver el detalle.');
    function pintar() {
      const r = CONVERSIONES[S.v][FUNCIONES.indexOf(S.f)];
      const error = /^(Value|Type)Error/.test(r);
      ro.innerHTML = `<span><code>${S.f}(${esc(S.v)})</code> → <b data-resultado style="color:${error ? 'var(--bad)' : ''}">${esc(r)}</b></span>`;
      tabla.innerHTML = `<table class="ei-tabla ei-tabla--centro"><thead><tr><th>valor</th>${FUNCIONES.map((f) => `<th>${f}()</th>`).join('')}</tr></thead><tbody>${
        Object.entries(CONVERSIONES).map(([k, fila], ik) => `<tr><td><code>${esc(k)}</code></td>${fila.map((c, j) => {
          const err = /^(Value|Type)Error/.test(c);
          const sel = k === S.v && FUNCIONES[j] === S.f;
          return `<td class="${err ? 'ei-mal' : ''}${sel ? ' ei-sel' : ''}" data-k="${ik}" data-f="${FUNCIONES[j]}" tabindex="0"><code>${esc(err ? c.split(':')[0] : c)}</code></td>`;
        }).join('')}</tr>`).join('')}</tbody></table><p class="note">${POR_QUE[S.f]}</p>`;
      tabla.querySelectorAll('td[data-f]').forEach((td) => {
        const go = () => { S.v = CLAVES[+td.dataset.k]; S.f = td.dataset.f; el.querySelectorAll('select')[0].value = String(CLAVES.indexOf(S.v)); el.querySelectorAll('select')[1].value = S.f; pintar(); };
        td.addEventListener('click', go); td.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') go(); });
      });
    }
    pintar();
  },
}]);

// ---------- 3. Formatos de f-string ----------

export const ESPECIFICADORES = [
  ['', 'sin formato: como print()'],
  ['.2f', 'decimal fijo con 2 decimales'],
  ['.0f', 'sin decimales (redondea; los .5 al par)'],
  ['>10', 'alineado a la derecha en 10 caracteres'],
  ['<10', 'alineado a la izquierda en 10 caracteres'],
  ['^10', 'centrado en 10 caracteres'],
  ['>10.2f', 'derecha en 10, con 2 decimales'],
  ['010.2f', 'relleno con ceros hasta 10, 2 decimales'],
  [',.2f', 'separador de miles (coma, al estilo inglés)'],
  ['.1%', 'porcentaje: multiplica por 100, 1 decimal'],
  ['.2e', 'notación científica, 2 decimales'],
  ['+.1f', 'con signo siempre, 1 decimal'],
];
/** format(x, especificador) calculado con Python 3. */
export const FORMATOS = {
  '3.14159': ['3.14159', '3.14', '3', '   3.14159', '3.14159   ', ' 3.14159  ', '      3.14', '0000003.14', '3.14', '314.2%', '3.14e+00', '+3.1'],
  '1234567.891': ['1234567.891', '1234567.89', '1234568', '1234567.891', '1234567.891', '1234567.891', '1234567.89', '1234567.89', '1,234,567.89', '123456789.1%', '1.23e+06', '+1234567.9'],
  '0.0756': ['0.0756', '0.08', '0', '    0.0756', '0.0756    ', '  0.0756  ', '      0.08', '0000000.08', '0.08', '7.6%', '7.56e-02', '+0.1'],
  '42': ['42', '42.00', '42', '        42', '42        ', '    42    ', '     42.00', '0000042.00', '42.00', '4200.0%', '4.20e+01', '+42.0'],
  '-7.5': ['-7.5', '-7.50', '-8', '      -7.5', '-7.5      ', '   -7.5   ', '     -7.50', '-000007.50', '-7.50', '-750.0%', '-7.50e+00', '-7.5'],
};

addSims('variables', [{
  tab: 'f-strings',
  title: 'Lo que va detrás de los dos puntos',
  init(el, SIM) {
    const S = { x: '3.14159', i: 1 };
    const row = SIM.row(el);
    SIM.select(row, 'Número', Object.keys(FORMATOS).map((k) => [k, k]), (v) => { S.x = v; pintar(); });
    SIM.select(row, 'Formato', ESPECIFICADORES.map(([s, d], i) => [i, (s || '(nada)') + ' · ' + d]), (v) => { S.i = +v; pintar(); }).value = '1';
    const caja = document.createElement('div'); caja.className = 'ei-formato'; el.appendChild(caja);
    const ro = SIM.readout(el);
    SIM.note(el, 'Cada carácter del resultado ocupa una casilla; los puntos grises son espacios de relleno. El ancho (10) es un <b>mínimo</b>: si el número no cabe, se escribe entero. El número guardado no cambia: el formato solo decide cómo se escribe.');
    function pintar() {
      const [spec, desc] = ESPECIFICADORES[S.i];
      const r = FORMATOS[S.x][S.i];
      caja.innerHTML = `<code class="ei-formato__expr">f"{x${spec ? ':' + esc(spec) : ''}}"</code><div class="ei-formato__celdas" aria-label="Resultado: ${esc(r)}">${
        [...r].map((ch) => `<span class="${ch === ' ' ? 'ei-esp' : ''}">${ch === ' ' ? '·' : esc(ch)}</span>`).join('')}</div>`;
      ro.innerHTML = `<span>Resultado <b data-formato>${esc(r)}</b></span><span>Longitud <b>${r.length}</b></span><span>${esc(desc)}</span>`;
    }
    pintar();
  },
}]);

// ---------- 4. Decimales en coma flotante ----------

/** Valor decimal exacto que guarda un double (lo mismo que un float de Python). */
export function exacto(x) {
  const dv = new DataView(new ArrayBuffer(8)); dv.setFloat64(0, x);
  const hi = dv.getUint32(0), lo = dv.getUint32(4);
  const neg = hi >>> 31, expBits = (hi >>> 20) & 0x7ff;
  let mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo), e;
  if (expBits === 0) e = -1074; else { mant |= 1n << 52n; e = expBits - 1075; }
  const signo = neg ? '-' : '';
  if (e >= 0) return signo + (mant << BigInt(e)).toString();
  const k = -e;
  const s = (mant * 5n ** BigInt(k)).toString().padStart(k + 1, '0');
  const ent = s.slice(0, s.length - k), dec = s.slice(s.length - k).replace(/0+$/, '');
  return signo + ent + (dec ? '.' + dec : '');
}
/** Cómo escribe Python un float (repr): el más corto que vuelve al mismo número; los enteros con ".0". */
export function reprPy(x) {
  const s = String(x);
  return /^-?\d+$/.test(s) ? s + '.0' : s;
}
export function sumarRepetido(paso, n) { let t = 0; for (let i = 0; i < n; i++) t += paso; return t; }

addSims('variables', [{
  tab: '0,1 + 0,2',
  title: 'Por qué 0.1 + 0.2 no es exactamente 0.3',
  init(el, SIM) {
    const C = SIM.col();
    const S = { n: 10, paso: 0.1 };
    const row = SIM.row(el);
    SIM.select(row, 'Sumar', [['0.1', '0.1'], ['0.5', '0.5'], ['0.2', '0.2'], ['0.25', '0.25']], (v) => { S.paso = +v; pintar(); });
    SIM.slider(row, { label: 'Número de veces', min: 1, max: 100, step: 1, value: S.n }, (v) => { S.n = v; pintar(); });
    const ro = SIM.readout(el);
    const tabla = document.createElement('div'); el.appendChild(tabla);
    const cv = SIM.canvas(el, 0.32, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Error acumulado al sumar el mismo decimal muchas veces');
    SIM.note(el, 'Un float guarda el número en binario, con 53 cifras binarias. 0.5 y 0.25 son fracciones de potencias de 2 y se guardan exactas; 0.1 y 0.2, igual que 1/3 en decimal, tendrían infinitas cifras y se guardan redondeadas. Python escribe el número más corto que identifica al guardado, y por eso <code>print(0.1)</code> muestra 0.1 aunque no sea exactamente eso.');
    function pintar() {
      const t = sumarRepetido(S.paso, S.n), ideal = +(S.paso * S.n).toFixed(10);
      const ok = t === ideal;
      ro.innerHTML = `<span>Python escribe <b data-suma>${reprPy(t)}</b></span><span>Lo esperado <b>${reprPy(ideal)}</b></span><span><code>==</code> <b data-igual style="color:${ok ? 'var(--good)' : 'var(--bad)'}">${ok ? 'True' : 'False'}</b></span>`;
      tabla.innerHTML = `<table class="ei-tabla"><thead><tr><th>Número</th><th>Valor exacto que se guarda en memoria</th></tr></thead><tbody>
        <tr><td><code>${S.paso}</code></td><td class="ei-largo" data-exacto><code>${exacto(S.paso)}</code></td></tr>
        <tr><td><code>suma</code></td><td class="ei-largo"><code>${exacto(t)}</code></td></tr></tbody></table>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const errs = Array.from({ length: 100 }, (_, i) => sumarRepetido(S.paso, i + 1) - +(S.paso * (i + 1)).toFixed(10));
      const m = Math.max(1e-16, ...errs.map(Math.abs));
      const x = (i) => 40 + (i / 99) * (w - 50), y = (v) => h / 2 - (v / m) * (h / 2 - 14);
      ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(40, h / 2); ctx.lineTo(w - 10, h / 2); ctx.stroke();
      ctx.fillStyle = C.muted; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(m === 1e-16 && errs.every((v) => v === 0) ? 'error: 0 en todas las sumas' : `error (escala ±${m.toExponential(1)})`, 44, 2);
      ctx.fillStyle = C.c2;
      errs.forEach((v, i) => { ctx.beginPath(); ctx.arc(x(i), y(v), i + 1 === S.n ? 5 : 2.2, 0, 7); ctx.fill(); });
      ctx.fillStyle = C.muted; ctx.textBaseline = 'bottom'; ctx.fillText('1', 36, h); ctx.textAlign = 'right'; ctx.fillText('100 sumas', w - 10, h);
    }
    pintar();
  },
}]);

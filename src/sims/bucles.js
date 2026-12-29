// Simuladores del tema 5 de PIA·A: traza de bucles, range, bucles anidados y while (adivinar un número).
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- 1. Traza paso a paso ----------
// Generadas ejecutando cada programa en Python 3.14 con sys.settrace: l = línea recién ejecutada,
// v = variables (repr) después de ejecutarla, o = salida acumulada, e = qué ha pasado.
export const TRAZAS = {"suma":{"nombre":"Acumular con for y range","codigo":["total = 0","for n in range(1, 6):","    total += n","print(\"Suma:\", total)"],"pasos":[{"l":1,"v":{"total":"0"},"o":"","e":"crea total = 0"},{"l":2,"v":{"total":"0","n":"1"},"o":"","e":"n toma el valor 1: entra en el cuerpo"},{"l":3,"v":{"total":"1","n":"1"},"o":"","e":"total pasa de 0 a 1"},{"l":2,"v":{"total":"1","n":"2"},"o":"","e":"n toma el valor 2: entra en el cuerpo"},{"l":3,"v":{"total":"3","n":"2"},"o":"","e":"total pasa de 1 a 3"},{"l":2,"v":{"total":"3","n":"3"},"o":"","e":"n toma el valor 3: entra en el cuerpo"},{"l":3,"v":{"total":"6","n":"3"},"o":"","e":"total pasa de 3 a 6"},{"l":2,"v":{"total":"6","n":"4"},"o":"","e":"n toma el valor 4: entra en el cuerpo"},{"l":3,"v":{"total":"10","n":"4"},"o":"","e":"total pasa de 6 a 10"},{"l":2,"v":{"total":"10","n":"5"},"o":"","e":"n toma el valor 5: entra en el cuerpo"},{"l":3,"v":{"total":"15","n":"5"},"o":"","e":"total pasa de 10 a 15"},{"l":2,"v":{"total":"15","n":"5"},"o":"","e":"no quedan elementos: el bucle termina"},{"l":4,"v":{"total":"15","n":"5"},"o":"Suma: 15\n","e":"escribe en la salida"}]},"maximo":{"nombre":"Buscar el máximo","codigo":["notas = [6.5, 9, 4, 9.5, 7]","mejor = notas[0]","for nota in notas:","    if nota > mejor:","        mejor = nota","print(\"Máxima:\", mejor)"],"pasos":[{"l":1,"v":{"notas":"[6.5, 9, 4, 9.5, 7]"},"o":"","e":"crea notas = [6.5, 9, 4, 9.5, 7]"},{"l":2,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"6.5"},"o":"","e":"crea mejor = 6.5"},{"l":3,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"6.5","nota":"6.5"},"o":"","e":"nota toma el valor 6.5: entra en el cuerpo"},{"l":4,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"6.5","nota":"6.5"},"o":"","e":"la condición es False: se salta el bloque"},{"l":3,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"6.5","nota":"9"},"o":"","e":"nota toma el valor 9: entra en el cuerpo"},{"l":4,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"6.5","nota":"9"},"o":"","e":"la condición es True: entra en el if"},{"l":5,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"9","nota":"9"},"o":"","e":"mejor pasa de 6.5 a 9"},{"l":3,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"9","nota":"4"},"o":"","e":"nota toma el valor 4: entra en el cuerpo"},{"l":4,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"9","nota":"4"},"o":"","e":"la condición es False: se salta el bloque"},{"l":3,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"9","nota":"9.5"},"o":"","e":"nota toma el valor 9.5: entra en el cuerpo"},{"l":4,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"9","nota":"9.5"},"o":"","e":"la condición es True: entra en el if"},{"l":5,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"9.5","nota":"9.5"},"o":"","e":"mejor pasa de 9 a 9.5"},{"l":3,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"9.5","nota":"7"},"o":"","e":"nota toma el valor 7: entra en el cuerpo"},{"l":4,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"9.5","nota":"7"},"o":"","e":"la condición es False: se salta el bloque"},{"l":3,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"9.5","nota":"7"},"o":"","e":"no quedan elementos: el bucle termina"},{"l":6,"v":{"notas":"[6.5, 9, 4, 9.5, 7]","mejor":"9.5","nota":"7"},"o":"Máxima: 9.5\n","e":"escribe en la salida"}]},"primo":{"nombre":"break y else: ¿es primo?","codigo":["num = 35","for d in range(2, num):","    if num % d == 0:","        print(num, \"es divisible entre\", d)","        break","else:","    print(num, \"es primo\")","print(\"fin\")"],"pasos":[{"l":1,"v":{"num":"35"},"o":"","e":"crea num = 35"},{"l":2,"v":{"num":"35","d":"2"},"o":"","e":"d toma el valor 2: entra en el cuerpo"},{"l":3,"v":{"num":"35","d":"2"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"35","d":"3"},"o":"","e":"d toma el valor 3: entra en el cuerpo"},{"l":3,"v":{"num":"35","d":"3"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"35","d":"4"},"o":"","e":"d toma el valor 4: entra en el cuerpo"},{"l":3,"v":{"num":"35","d":"4"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"35","d":"5"},"o":"","e":"d toma el valor 5: entra en el cuerpo"},{"l":3,"v":{"num":"35","d":"5"},"o":"","e":"la condición es True: entra en el if"},{"l":4,"v":{"num":"35","d":"5"},"o":"35 es divisible entre 5\n","e":"escribe en la salida"},{"l":5,"v":{"num":"35","d":"5"},"o":"35 es divisible entre 5\n","e":"break: sale del bucle ya, sin pasar por su else"},{"l":8,"v":{"num":"35","d":"5"},"o":"35 es divisible entre 5\nfin\n","e":"escribe en la salida"}]},"primo2":{"nombre":"break y else: un número primo","codigo":["num = 11","for d in range(2, num):","    if num % d == 0:","        print(num, \"es divisible entre\", d)","        break","else:","    print(num, \"es primo\")","print(\"fin\")"],"pasos":[{"l":1,"v":{"num":"11"},"o":"","e":"crea num = 11"},{"l":2,"v":{"num":"11","d":"2"},"o":"","e":"d toma el valor 2: entra en el cuerpo"},{"l":3,"v":{"num":"11","d":"2"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"11","d":"3"},"o":"","e":"d toma el valor 3: entra en el cuerpo"},{"l":3,"v":{"num":"11","d":"3"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"11","d":"4"},"o":"","e":"d toma el valor 4: entra en el cuerpo"},{"l":3,"v":{"num":"11","d":"4"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"11","d":"5"},"o":"","e":"d toma el valor 5: entra en el cuerpo"},{"l":3,"v":{"num":"11","d":"5"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"11","d":"6"},"o":"","e":"d toma el valor 6: entra en el cuerpo"},{"l":3,"v":{"num":"11","d":"6"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"11","d":"7"},"o":"","e":"d toma el valor 7: entra en el cuerpo"},{"l":3,"v":{"num":"11","d":"7"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"11","d":"8"},"o":"","e":"d toma el valor 8: entra en el cuerpo"},{"l":3,"v":{"num":"11","d":"8"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"11","d":"9"},"o":"","e":"d toma el valor 9: entra en el cuerpo"},{"l":3,"v":{"num":"11","d":"9"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"11","d":"10"},"o":"","e":"d toma el valor 10: entra en el cuerpo"},{"l":3,"v":{"num":"11","d":"10"},"o":"","e":"la condición es False: se salta el bloque"},{"l":2,"v":{"num":"11","d":"10"},"o":"","e":"no quedan elementos: termina sin break, así que se ejecuta su else"},{"l":7,"v":{"num":"11","d":"10"},"o":"11 es primo\n","e":"escribe en la salida"},{"l":8,"v":{"num":"11","d":"10"},"o":"11 es primo\nfin\n","e":"escribe en la salida"}]},"continue":{"nombre":"continue: saltar los múltiplos de 3","codigo":["for n in range(1, 9):","    if n % 3 == 0:","        continue","    print(n)","print(\"fin\")"],"pasos":[{"l":1,"v":{"n":"1"},"o":"","e":"n toma el valor 1: entra en el cuerpo"},{"l":2,"v":{"n":"1"},"o":"","e":"la condición es False: se salta el bloque"},{"l":4,"v":{"n":"1"},"o":"1\n","e":"escribe en la salida"},{"l":1,"v":{"n":"2"},"o":"1\n","e":"n toma el valor 2: entra en el cuerpo"},{"l":2,"v":{"n":"2"},"o":"1\n","e":"la condición es False: se salta el bloque"},{"l":4,"v":{"n":"2"},"o":"1\n2\n","e":"escribe en la salida"},{"l":1,"v":{"n":"3"},"o":"1\n2\n","e":"n toma el valor 3: entra en el cuerpo"},{"l":2,"v":{"n":"3"},"o":"1\n2\n","e":"la condición es True: entra en el if"},{"l":3,"v":{"n":"3"},"o":"1\n2\n","e":"continue: se salta el resto de la vuelta y vuelve a la cabecera"},{"l":1,"v":{"n":"4"},"o":"1\n2\n","e":"n toma el valor 4: entra en el cuerpo"},{"l":2,"v":{"n":"4"},"o":"1\n2\n","e":"la condición es False: se salta el bloque"},{"l":4,"v":{"n":"4"},"o":"1\n2\n4\n","e":"escribe en la salida"},{"l":1,"v":{"n":"5"},"o":"1\n2\n4\n","e":"n toma el valor 5: entra en el cuerpo"},{"l":2,"v":{"n":"5"},"o":"1\n2\n4\n","e":"la condición es False: se salta el bloque"},{"l":4,"v":{"n":"5"},"o":"1\n2\n4\n5\n","e":"escribe en la salida"},{"l":1,"v":{"n":"6"},"o":"1\n2\n4\n5\n","e":"n toma el valor 6: entra en el cuerpo"},{"l":2,"v":{"n":"6"},"o":"1\n2\n4\n5\n","e":"la condición es True: entra en el if"},{"l":3,"v":{"n":"6"},"o":"1\n2\n4\n5\n","e":"continue: se salta el resto de la vuelta y vuelve a la cabecera"},{"l":1,"v":{"n":"7"},"o":"1\n2\n4\n5\n","e":"n toma el valor 7: entra en el cuerpo"},{"l":2,"v":{"n":"7"},"o":"1\n2\n4\n5\n","e":"la condición es False: se salta el bloque"},{"l":4,"v":{"n":"7"},"o":"1\n2\n4\n5\n7\n","e":"escribe en la salida"},{"l":1,"v":{"n":"8"},"o":"1\n2\n4\n5\n7\n","e":"n toma el valor 8: entra en el cuerpo"},{"l":2,"v":{"n":"8"},"o":"1\n2\n4\n5\n7\n","e":"la condición es False: se salta el bloque"},{"l":4,"v":{"n":"8"},"o":"1\n2\n4\n5\n7\n8\n","e":"escribe en la salida"},{"l":1,"v":{"n":"8"},"o":"1\n2\n4\n5\n7\n8\n","e":"no quedan elementos: el bucle termina"},{"l":5,"v":{"n":"8"},"o":"1\n2\n4\n5\n7\n8\nfin\n","e":"escribe en la salida"}]},"while":{"nombre":"while: reducir el paso a la mitad","codigo":["paso = 1.0","vueltas = 0","while paso > 0.1:","    paso = paso / 2","    vueltas += 1","print(vueltas, \"vueltas, paso =\", paso)"],"pasos":[{"l":1,"v":{"paso":"1.0"},"o":"","e":"crea paso = 1.0"},{"l":2,"v":{"paso":"1.0","vueltas":"0"},"o":"","e":"crea vueltas = 0"},{"l":3,"v":{"paso":"1.0","vueltas":"0"},"o":"","e":"la condición es True: entra en el cuerpo"},{"l":4,"v":{"paso":"0.5","vueltas":"0"},"o":"","e":"paso pasa de 1.0 a 0.5"},{"l":5,"v":{"paso":"0.5","vueltas":"1"},"o":"","e":"vueltas pasa de 0 a 1"},{"l":3,"v":{"paso":"0.5","vueltas":"1"},"o":"","e":"la condición es True: entra en el cuerpo"},{"l":4,"v":{"paso":"0.25","vueltas":"1"},"o":"","e":"paso pasa de 0.5 a 0.25"},{"l":5,"v":{"paso":"0.25","vueltas":"2"},"o":"","e":"vueltas pasa de 1 a 2"},{"l":3,"v":{"paso":"0.25","vueltas":"2"},"o":"","e":"la condición es True: entra en el cuerpo"},{"l":4,"v":{"paso":"0.125","vueltas":"2"},"o":"","e":"paso pasa de 0.25 a 0.125"},{"l":5,"v":{"paso":"0.125","vueltas":"3"},"o":"","e":"vueltas pasa de 2 a 3"},{"l":3,"v":{"paso":"0.125","vueltas":"3"},"o":"","e":"la condición es True: entra en el cuerpo"},{"l":4,"v":{"paso":"0.0625","vueltas":"3"},"o":"","e":"paso pasa de 0.125 a 0.0625"},{"l":5,"v":{"paso":"0.0625","vueltas":"4"},"o":"","e":"vueltas pasa de 3 a 4"},{"l":3,"v":{"paso":"0.0625","vueltas":"4"},"o":"","e":"la condición es False: el bucle termina"},{"l":6,"v":{"paso":"0.0625","vueltas":"4"},"o":"4 vueltas, paso = 0.0625\n","e":"escribe en la salida"}]},"rango_fijo":{"nombre":"range se calcula una sola vez","codigo":["a = 3","for i in range(a):","    a = a + 1","    print(\"i =\", i, \" a =\", a)","print(\"a final:\", a)"],"pasos":[{"l":1,"v":{"a":"3"},"o":"","e":"crea a = 3"},{"l":2,"v":{"a":"3","i":"0"},"o":"","e":"i toma el valor 0: entra en el cuerpo"},{"l":3,"v":{"a":"4","i":"0"},"o":"","e":"a pasa de 3 a 4"},{"l":4,"v":{"a":"4","i":"0"},"o":"i = 0  a = 4\n","e":"escribe en la salida"},{"l":2,"v":{"a":"4","i":"1"},"o":"i = 0  a = 4\n","e":"i toma el valor 1: entra en el cuerpo"},{"l":3,"v":{"a":"5","i":"1"},"o":"i = 0  a = 4\n","e":"a pasa de 4 a 5"},{"l":4,"v":{"a":"5","i":"1"},"o":"i = 0  a = 4\ni = 1  a = 5\n","e":"escribe en la salida"},{"l":2,"v":{"a":"5","i":"2"},"o":"i = 0  a = 4\ni = 1  a = 5\n","e":"i toma el valor 2: entra en el cuerpo"},{"l":3,"v":{"a":"6","i":"2"},"o":"i = 0  a = 4\ni = 1  a = 5\n","e":"a pasa de 5 a 6"},{"l":4,"v":{"a":"6","i":"2"},"o":"i = 0  a = 4\ni = 1  a = 5\ni = 2  a = 6\n","e":"escribe en la salida"},{"l":2,"v":{"a":"6","i":"2"},"o":"i = 0  a = 4\ni = 1  a = 5\ni = 2  a = 6\n","e":"no quedan elementos: el bucle termina"},{"l":5,"v":{"a":"6","i":"2"},"o":"i = 0  a = 4\ni = 1  a = 5\ni = 2  a = 6\na final: 6\n","e":"escribe en la salida"}]},"anidado":{"nombre":"Bucles anidados","codigo":["for fila in range(1, 4):","    for col in range(1, 3):","        print(fila, \"x\", col, \"=\", fila * col)","print(\"fin\")"],"pasos":[{"l":1,"v":{"fila":"1"},"o":"","e":"fila toma el valor 1: entra en el cuerpo"},{"l":2,"v":{"fila":"1","col":"1"},"o":"","e":"col toma el valor 1: entra en el cuerpo"},{"l":3,"v":{"fila":"1","col":"1"},"o":"1 x 1 = 1\n","e":"escribe en la salida"},{"l":2,"v":{"fila":"1","col":"2"},"o":"1 x 1 = 1\n","e":"col toma el valor 2: entra en el cuerpo"},{"l":3,"v":{"fila":"1","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n","e":"escribe en la salida"},{"l":2,"v":{"fila":"1","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n","e":"no quedan elementos: el bucle interno termina y se vuelve al externo"},{"l":1,"v":{"fila":"2","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n","e":"fila toma el valor 2: entra en el cuerpo"},{"l":2,"v":{"fila":"2","col":"1"},"o":"1 x 1 = 1\n1 x 2 = 2\n","e":"col toma el valor 1: entra en el cuerpo"},{"l":3,"v":{"fila":"2","col":"1"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n","e":"escribe en la salida"},{"l":2,"v":{"fila":"2","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n","e":"col toma el valor 2: entra en el cuerpo"},{"l":3,"v":{"fila":"2","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n2 x 2 = 4\n","e":"escribe en la salida"},{"l":2,"v":{"fila":"2","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n2 x 2 = 4\n","e":"no quedan elementos: el bucle interno termina y se vuelve al externo"},{"l":1,"v":{"fila":"3","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n2 x 2 = 4\n","e":"fila toma el valor 3: entra en el cuerpo"},{"l":2,"v":{"fila":"3","col":"1"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n2 x 2 = 4\n","e":"col toma el valor 1: entra en el cuerpo"},{"l":3,"v":{"fila":"3","col":"1"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n2 x 2 = 4\n3 x 1 = 3\n","e":"escribe en la salida"},{"l":2,"v":{"fila":"3","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n2 x 2 = 4\n3 x 1 = 3\n","e":"col toma el valor 2: entra en el cuerpo"},{"l":3,"v":{"fila":"3","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n2 x 2 = 4\n3 x 1 = 3\n3 x 2 = 6\n","e":"escribe en la salida"},{"l":2,"v":{"fila":"3","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n2 x 2 = 4\n3 x 1 = 3\n3 x 2 = 6\n","e":"no quedan elementos: el bucle interno termina y se vuelve al externo"},{"l":1,"v":{"fila":"3","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n2 x 2 = 4\n3 x 1 = 3\n3 x 2 = 6\n","e":"no quedan elementos: el bucle termina"},{"l":4,"v":{"fila":"3","col":"2"},"o":"1 x 1 = 1\n1 x 2 = 2\n2 x 1 = 2\n2 x 2 = 4\n3 x 1 = 3\n3 x 2 = 6\nfin\n","e":"escribe en la salida"}]}};

registerTopic({
  id: 'bucles',
  simTab: 'Traza',
  simTitle: 'Un bucle, vuelta a vuelta',
  initSim(el, SIM) {
    const S = { p: 'suma', i: 0 };
    const row = SIM.row(el);
    SIM.select(row, 'Programa', Object.entries(TRAZAS).map(([k, t]) => [k, esc(t.nombre)]), (v) => { S.p = v; S.i = 0; pintar(); });
    const row2 = SIM.row(el);
    const bIni = SIM.button(row2, '« Inicio', () => { S.i = 0; pintar(); });
    const bAnt = SIM.button(row2, '◀ Anterior', () => { S.i = Math.max(0, S.i - 1); pintar(); });
    const bSig = SIM.button(row2, 'Siguiente ▶', () => { S.i = Math.min(TRAZAS[S.p].pasos.length - 1, S.i + 1); pintar(); });
    const bFin = SIM.button(row2, 'Final »', () => { S.i = TRAZAS[S.p].pasos.length - 1; pintar(); });
    const caja = document.createElement('div'); caja.className = 'ei-traza'; el.appendChild(caja);
    const codigo = document.createElement('pre'); codigo.className = 'ei-codigo'; caja.appendChild(codigo);
    const lado = document.createElement('div'); caja.appendChild(lado);
    const ro = SIM.readout(el);
    SIM.note(el, 'La línea resaltada es la que <b>se acaba de ejecutar</b>; a la derecha, las variables justo después. Fíjate en que la cabecera del <code>for</code> se visita una vez por vuelta (y una más al final, cuando ya no quedan elementos), y en a dónde salta el programa con <code>break</code>, <code>continue</code> y el <code>else</code> del bucle. Los pasos se han obtenido ejecutando cada programa en Python.');
    function pintar() {
      const t = TRAZAS[S.p], paso = t.pasos[S.i], prev = S.i > 0 ? t.pasos[S.i - 1].v : {};
      codigo.innerHTML = t.codigo.map((ln, k) => `<span class="${k + 1 === paso.l ? 'ei-codigo__act' : ''}">${String(k + 1).padStart(2)}  ${esc(ln)}</span>`).join('\n');
      const filas = Object.entries(paso.v).map(([k, v]) => `<tr><td><code>${esc(k)}</code></td><td class="${prev[k] !== v ? 'ei-sel' : ''}" data-var="${esc(k)}"><code>${esc(v)}</code></td></tr>`).join('');
      lado.innerHTML = `<table class="ei-tabla"><thead><tr><th>Variable</th><th>Valor</th></tr></thead><tbody>${filas || '<tr><td colspan="2">(ninguna todavía)</td></tr>'}</tbody></table>
        <div class="ei-salida"><small>Salida</small><pre data-salida>${esc(paso.o) || ' '}</pre></div>`;
      ro.innerHTML = `<span>Paso <b data-paso>${S.i + 1}</b> de ${t.pasos.length}</span><span>Línea <b>${paso.l}</b></span><span><b data-explica>${esc(paso.e)}</b></span>`;
      bIni.disabled = bAnt.disabled = S.i === 0; bSig.disabled = bFin.disabled = S.i === t.pasos.length - 1;
    }
    pintar();
  },
});

// ---------- 2. range ----------

/** Los números de range(inicio, fin, paso), como Python. */
export function rangoPy(a, b, s) {
  if (s === 0) return null;
  const out = [];
  for (let x = a; s > 0 ? x < b : x > b; x += s) out.push(x);
  return out;
}

addSims('bucles', [{
  tab: 'range',
  title: 'Qué números genera range',
  init(el, SIM) {
    const C = SIM.col();
    const S = { a: 0, b: 10, s: 2 };
    const row = SIM.row(el);
    const sa = SIM.slider(row, { label: 'inicio', min: -10, max: 20, step: 1, value: S.a }, (v) => { S.a = v; pintar(); });
    const sb = SIM.slider(row, { label: 'fin (no se incluye)', min: -10, max: 20, step: 1, value: S.b }, (v) => { S.b = v; pintar(); });
    const ss = SIM.slider(row, { label: 'paso', min: -5, max: 5, step: 1, value: S.s }, (v) => { S.s = v; pintar(); });
    const row2 = SIM.row(el);
    [['range(5)', 0, 5, 1], ['range(3, 8)', 3, 8, 1], ['range(0, 20, 5)', 0, 20, 5], ['range(10, 0, -3)', 10, 0, -3], ['range(8, 3)', 8, 3, 1], ['range(10, -1, -1)', 10, -1, -1]]
      .forEach(([t, a, b, s]) => SIM.button(row2, t, () => { S.a = a; S.b = b; S.s = s; sa.set(a); sb.set(b); ss.set(s); pintar(); }));
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.16, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Recta numérica con los números que genera range');
    SIM.note(el, 'Empieza en <b>inicio</b> y suma el <b>paso</b> mientras no llegue al <b>fin</b>, que nunca se incluye. Con paso negativo cuenta hacia atrás, y entonces el inicio tiene que ser mayor que el fin. Si no se puede llegar en esa dirección, el rango sale vacío y el <code>for</code> no da ninguna vuelta. Con un solo número, <code>range(n)</code> es <code>range(0, n)</code>; sin paso, el paso es 1.');
    function texto() {
      if (S.s === 1) return S.a === 0 ? `range(${S.b})` : `range(${S.a}, ${S.b})`;
      return `range(${S.a}, ${S.b}, ${S.s})`;
    }
    function pintar() {
      const r = rangoPy(S.a, S.b, S.s);
      if (r === null) ro.innerHTML = `<span><code>${texto()}</code></span><span><b data-lista style="color:var(--bad)">ValueError: range() arg 3 must not be zero</b></span>`;
      else ro.innerHTML = `<span><code>list(${texto()})</code> = <b data-lista>[${r.join(', ')}]</b></span><span>len = <b data-len>${r.length}</b></span>${r.length === 0 ? '<span style="color:var(--bad)">vacío: el for no da ninguna vuelta</span>' : ''}`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const lo = -11, hi = 21, x = (v) => 14 + ((v - lo) / (hi - lo)) * (w - 28), y0 = h * 0.5;
      ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x(lo), y0); ctx.lineTo(x(hi), y0); ctx.stroke();
      ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (let v = -10; v <= 20; v++) { ctx.fillStyle = C.muted; ctx.fillRect(x(v), y0 - 2, 1, 4); if (v % 5 === 0) ctx.fillText(String(v), x(v), y0 + 8); }
      const r = rangoPy(S.a, S.b, S.s) || [];
      // inicio y fin
      ctx.textBaseline = 'bottom';
      ctx.strokeStyle = C.c5; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x(S.b), y0 - 26); ctx.lineTo(x(S.b), y0 + 6); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.c5; ctx.fillText('fin', x(S.b), y0 - 28);
      r.forEach((v, i) => {
        ctx.fillStyle = C.c1; ctx.beginPath(); ctx.arc(x(v), y0, 6, 0, 7); ctx.fill();
        if (i > 0) { // flecha del paso
          const x0 = x(r[i - 1]), x1 = x(v), ym = y0 - 14;
          ctx.strokeStyle = C.c2; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0 - 7); ctx.quadraticCurveTo((x0 + x1) / 2, ym - 6, x1, y0 - 7); ctx.stroke();
        }
      });
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x(S.a), y0 - 22); ctx.lineTo(x(S.a), y0 + 6); ctx.stroke();
      ctx.fillStyle = C.ink; ctx.fillText('inicio', x(S.a), y0 - 28 + (Math.abs(x(S.a) - x(S.b)) < 30 ? -12 : 0));
    }
    pintar();
  },
}]);

// ---------- 3. Bucles anidados ----------

export const MODOS = {
  todas: { nombre: 'Todas: for j in range(n)', cond: () => true, formula: (n) => `n · n = ${n * n}` },
  distintas: { nombre: 'Sin repetir el mismo: if i != j', cond: (i, j) => i !== j, formula: (n) => `n · (n − 1) = ${n * (n - 1)}` },
  sinOrden: { nombre: 'Sin importar el orden: range(i + 1, n)', cond: (i, j) => j > i, formula: (n) => `n · (n − 1) / 2 = ${(n * (n - 1)) / 2}` },
  conIguales: { nombre: 'Sin orden, con iguales: range(i, n)', cond: (i, j) => j >= i, formula: (n) => `n · (n + 1) / 2 = ${(n * (n + 1)) / 2}` },
};
export const parejas = (n, modo) => { const out = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (MODOS[modo].cond(i, j)) out.push([i, j]); return out; };
const EQUIPOS = ['Lobos', 'Osos', 'Linces', 'Zorros', 'Halcones', 'Búhos'];

addSims('bucles', [{
  tab: 'Anidados',
  title: 'Por cada vuelta de fuera, todas las de dentro',
  init(el, SIM) {
    const C = SIM.col();
    const S = { n: 4, modo: 'todas', k: -1, timer: null };
    const row = SIM.row(el);
    SIM.select(row, 'Bucle interno', Object.entries(MODOS).map(([k, m]) => [k, esc(m.nombre)]), (v) => { S.modo = v; parar(); S.k = -1; pintar(); });
    SIM.slider(row, { label: 'n (elementos)', min: 2, max: 6, step: 1, value: S.n }, (v) => { S.n = v; parar(); S.k = -1; pintar(); });
    const row2 = SIM.row(el);
    const bPlay = SIM.button(row2, '▶ Recorrer', () => { if (S.timer) { parar(); return; } if (S.k >= parejas(S.n, S.modo).length - 1) S.k = -1; S.timer = setInterval(() => { S.k++; if (S.k >= parejas(S.n, S.modo).length - 1) parar(); pintar(); }, 450); bPlay.textContent = '⏸ Pausa'; });
    SIM.button(row2, 'Siguiente vuelta', () => { parar(); S.k = Math.min(parejas(S.n, S.modo).length - 1, S.k + 1); pintar(); });
    SIM.button(row2, 'Ver todas', () => { parar(); S.k = parejas(S.n, S.modo).length - 1; pintar(); });
    const codigo = document.createElement('pre'); codigo.className = 'ei-codigo'; el.appendChild(codigo);
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.5, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Cuadrícula de parejas: filas del bucle externo, columnas del interno');
    SIM.note(el, 'Cada fila es una vuelta del bucle <b>externo</b> (<code>i</code>) y cada casilla, una vuelta del <b>interno</b> (<code>j</code>). El interno se recorre entero en cada vuelta del externo, por eso el total crece con n·n. Con <code>if i != j</code> el interno sigue dando todas sus vueltas (las casillas grises también se visitan): el if solo decide si se imprime. Cambiando dónde empieza <code>j</code> se evitan las parejas repetidas o el mismo elemento dos veces.');
    function parar() { clearInterval(S.timer); S.timer = null; bPlay.textContent = '▶ Recorrer'; }
    function pintar() {
      const lista = parejas(S.n, S.modo), m = MODOS[S.modo];
      const interno = { todas: 'range(n)', distintas: 'range(n)', sinOrden: 'range(i + 1, n)', conIguales: 'range(i, n)' }[S.modo];
      const cuerpo = S.modo === 'distintas' ? '        if i != j:\n            print(equipos[i], equipos[j])' : '        print(equipos[i], equipos[j])';
      codigo.textContent = `equipos = [${EQUIPOS.slice(0, S.n).map((x) => `'${x}'`).join(', ')}]\nn = len(equipos)   # ${S.n}\nfor i in range(n):\n    for j in ${interno}:\n${cuerpo}`;
      const act = S.k >= 0 ? lista[S.k] : null;
      ro.innerHTML = `<span>Pareja impresa <b>${Math.max(0, S.k + 1)}</b> de <b data-total>${lista.length}</b></span><span>Vueltas del interno: <b>${S.modo === 'todas' || S.modo === 'distintas' ? S.n * S.n : lista.length}</b></span><span>${act ? `i = <b>${act[0]}</b>, j = <b>${act[1]}</b> → ${EQUIPOS[act[0]]} + ${EQUIPOS[act[1]]}` : 'pulsa Recorrer'}</span><span>Total: <b>${m.formula(S.n)}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const n = S.n, lista = parejas(n, S.modo), m = MODOS[S.modo];
      const marg = 74, lado = Math.min((w - marg - 10) / n, (h - 40) / n), x0 = marg, y0 = 30;
      ctx.font = '12px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      const hechas = new Set(lista.slice(0, S.k + 1).map(([i, j]) => i * 10 + j));
      for (let i = 0; i < n; i++) {
        ctx.textAlign = 'right'; ctx.fillStyle = C.ink; ctx.fillText(`i=${i} ${EQUIPOS[i]}`, x0 - 6, y0 + i * lado + lado / 2);
        for (let j = 0; j < n; j++) {
          const ok = m.cond(i, j), x = x0 + j * lado, y = y0 + i * lado;
          ctx.fillStyle = !ok ? C.mist : hechas.has(i * 10 + j) ? C.c1 : C.bg; ctx.globalAlpha = ok ? 0.85 : 0.5;
          ctx.fillRect(x + 2, y + 2, lado - 4, lado - 4); ctx.globalAlpha = 1;
          ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(x + 2, y + 2, lado - 4, lado - 4);
          if (ok) { const ord = lista.findIndex(([a, b]) => a === i && b === j) + 1; ctx.textAlign = 'center'; ctx.fillStyle = hechas.has(i * 10 + j) ? '#fff' : C.muted; ctx.fillText(String(ord), x + lado / 2, y + lado / 2); }
        }
      }
      ctx.textAlign = 'center'; ctx.fillStyle = C.muted;
      for (let j = 0; j < n; j++) ctx.fillText(`j=${j}`, x0 + j * lado + lado / 2, y0 - 12);
      if (S.k >= 0) { const [i, j] = lista[S.k]; ctx.strokeStyle = C.c2; ctx.lineWidth = 3; ctx.strokeRect(x0 + j * lado + 2, y0 + i * lado + 2, lado - 4, lado - 4); }
    }
    pintar();
  },
}]);

// ---------- 4. while: adivinar un número ----------

/** Intentos de cada estrategia para adivinar `secreto` entre 1 y n. Devuelve la lista de [propuesta, lo, hi] antes de cada intento. */
export function adivinar(n, secreto, estrategia) {
  const intentos = []; let lo = 1, hi = n;
  while (true) {
    const g = estrategia === 'mitad' ? Math.floor((lo + hi) / 2) : lo;
    intentos.push([g, lo, hi]);
    if (g === secreto) break;
    if (g < secreto) lo = g + 1; else hi = g - 1;
  }
  return intentos;
}

addSims('bucles', [{
  tab: 'while',
  title: 'Adivinar un número: cuántas vueltas da el while',
  init(el, SIM) {
    const C = SIM.col();
    const S = { n: 100, secreto: 73, est: 'mitad' };
    const row = SIM.row(el);
    SIM.select(row, 'Estrategia', [['mitad', 'Probar la mitad del intervalo'], ['lineal', 'Probar de uno en uno']], (v) => { S.est = v; pintar(); });
    const sN = SIM.slider(row, { label: 'Números posibles (1 a n)', min: 10, max: 1000, step: 10, value: S.n }, (v) => { S.n = v; if (S.secreto > v) { S.secreto = v; sS.max = v; sS.set(v); } sS.max = v; pintar(); });
    const sS = SIM.slider(row, { label: 'Número secreto', min: 1, max: S.n, step: 1, value: S.secreto }, (v) => { S.secreto = v; pintar(); });
    const codigo = document.createElement('pre'); codigo.className = 'ei-codigo'; el.appendChild(codigo);
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.4, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'Intervalo de números posibles en cada vuelta del while');
    SIM.note(el, 'No sabemos de antemano cuántas vueltas hará falta: por eso es un <code>while</code>, que repite <b>mientras</b> no acertemos. Cada barra es una vuelta: la parte coloreada son los números que aún son posibles y la marca, la propuesta. Partiendo por la mitad, el intervalo se reduce a la mitad en cada vuelta: con 1000 números bastan 10 intentos como mucho, frente a 1000 de uno en uno. Es la <b>búsqueda binaria</b>, una idea que volverás a ver en los algoritmos de búsqueda.');
    function pintar() {
      const it = adivinar(S.n, S.secreto, S.est);
      const peor = S.est === 'mitad' ? Math.floor(Math.log2(S.n)) + 1 : S.n;
      codigo.textContent = `secreto = ${S.secreto}\nlo, hi = 1, ${S.n}\nintentos = 0\nwhile True:\n    propuesta = ${S.est === 'mitad' ? '(lo + hi) // 2' : 'lo'}\n    intentos += 1\n    if propuesta == secreto:\n        break\n    elif propuesta < secreto:\n        lo = propuesta + 1\n    else:\n        hi = propuesta - 1\nprint(intentos)   # ${it.length}`;
      ro.innerHTML = `<span>Intentos <b data-intentos>${it.length}</b></span><span>Peor caso con n = ${S.n}: <b data-peor>${peor}</b></span><span>Propuestas: <b>${it.slice(0, 12).map((x) => x[0]).join(', ')}${it.length > 12 ? ', …' : ''}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const it = adivinar(S.n, S.secreto, S.est), mostrar = it.slice(0, 14);
      const x = (v) => 40 + ((v - 1) / Math.max(1, S.n - 1)) * (w - 60), fila = Math.min(22, (h - 16) / mostrar.length);
      ctx.font = '11px system-ui, sans-serif'; ctx.textBaseline = 'middle';
      mostrar.forEach(([g, lo, hi], k) => {
        const y = 6 + k * fila;
        ctx.fillStyle = C.mist; ctx.fillRect(x(1), y, x(S.n) - x(1), fila - 5);
        ctx.fillStyle = C.c1; ctx.globalAlpha = 0.7; ctx.fillRect(x(lo), y, Math.max(2, x(hi) - x(lo)), fila - 5); ctx.globalAlpha = 1;
        ctx.fillStyle = g === S.secreto ? C.good : C.c2; ctx.fillRect(x(g) - 1.5, y - 2, 3, fila - 1);
        ctx.textAlign = 'right'; ctx.fillStyle = C.muted; ctx.fillText(String(k + 1), 32, y + (fila - 5) / 2);
      });
      if (it.length > mostrar.length) { ctx.textAlign = 'left'; ctx.fillStyle = C.muted; ctx.fillText(`… y ${it.length - mostrar.length} vueltas más`, 40, h - 6); }
      ctx.strokeStyle = C.good; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x(S.secreto), 0); ctx.lineTo(x(S.secreto), 6 + mostrar.length * fila); ctx.stroke(); ctx.setLineDash([]);
    }
    pintar();
  },
}]);

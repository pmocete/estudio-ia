// Simuladores del tema 8 de PIA·A: traza con la pila de llamadas, cómo se reparten los argumentos y el ahorcado inteligente.
import { registerTopic, addSims } from './registro.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Trazas y llamadas generadas ejecutando cada programa en Python (sys.settrace) y cada llamada de verdad.
export const DATOS = {"trazas": {"return": {"titulo": "print frente a return", "codigo": "def area_print(base, altura):\n    print(base * altura)\n\ndef area_return(base, altura):\n    return base * altura\n\na = area_print(3, 4)\nb = area_return(3, 4)\nprint(\"a =\", a, \"b =\", b)", "pasos": [{"l": 1, "pila": [{"f": "global", "v": {"area_print": "<función area_print>"}}], "o": "", "e": "define la función area_print (todavía no ejecuta su cuerpo)"}, {"l": 4, "pila": [{"f": "global", "v": {"area_print": "<función area_print>", "area_return": "<función area_return>"}}], "o": "", "e": "define la función area_return (todavía no ejecuta su cuerpo)"}, {"l": 7, "pila": [{"f": "global", "v": {"area_print": "<función area_print>", "area_return": "<función area_return>"}}, {"f": "area_print", "v": {"base": "3", "altura": "4"}}], "o": "", "e": "llama a area_print: se crea un marco nuevo con base = 3, altura = 4"}, {"l": 2, "pila": [{"f": "global", "v": {"area_print": "<función area_print>", "area_return": "<función area_return>"}}, {"f": "area_print", "v": {"base": "3", "altura": "4"}}], "o": "12\n", "e": "imprime '12'; se acaba el cuerpo sin return: area_print devolverá None"}, {"l": 7, "pila": [{"f": "global", "v": {"area_print": "<función area_print>", "area_return": "<función area_return>", "a": "None"}}], "o": "12\n", "e": "area_print devuelve None y su marco desaparece; de vuelta en la línea 7: crea a = None", "ret": true}, {"l": 8, "pila": [{"f": "global", "v": {"area_print": "<función area_print>", "area_return": "<función area_return>", "a": "None"}}, {"f": "area_return", "v": {"base": "3", "altura": "4"}}], "o": "12\n", "e": "llama a area_return: se crea un marco nuevo con base = 3, altura = 4"}, {"l": 5, "pila": [{"f": "global", "v": {"area_print": "<función area_print>", "area_return": "<función area_return>", "a": "None"}}, {"f": "area_return", "v": {"base": "3", "altura": "4"}}], "o": "12\n", "e": "return: area_return va a devolver 12"}, {"l": 8, "pila": [{"f": "global", "v": {"area_print": "<función area_print>", "area_return": "<función area_return>", "a": "None", "b": "12"}}], "o": "12\n", "e": "area_return devuelve 12 y su marco desaparece; de vuelta en la línea 8: crea b = 12", "ret": true}, {"l": 9, "pila": [{"f": "global", "v": {"area_print": "<función area_print>", "area_return": "<función area_return>", "a": "None", "b": "12"}}], "o": "12\na = None b = 12\n", "e": "imprime 'a = None b = 12'"}]}, "anidada": {"titulo": "Una función que llama a otra", "codigo": "def cuadrado(x):\n    return x * x\n\ndef distancia(x1, y1, x2, y2):\n    suma = cuadrado(x2 - x1) + cuadrado(y2 - y1)\n    return suma ** 0.5\n\nd = distancia(0, 0, 3, 4)\nprint(d)", "pasos": [{"l": 1, "pila": [{"f": "global", "v": {"cuadrado": "<función cuadrado>"}}], "o": "", "e": "define la función cuadrado (todavía no ejecuta su cuerpo)"}, {"l": 4, "pila": [{"f": "global", "v": {"cuadrado": "<función cuadrado>", "distancia": "<función distancia>"}}], "o": "", "e": "define la función distancia (todavía no ejecuta su cuerpo)"}, {"l": 8, "pila": [{"f": "global", "v": {"cuadrado": "<función cuadrado>", "distancia": "<función distancia>"}}, {"f": "distancia", "v": {"x1": "0", "y1": "0", "x2": "3", "y2": "4"}}], "o": "", "e": "llama a distancia: se crea un marco nuevo con x1 = 0, y1 = 0, x2 = 3, y2 = 4"}, {"l": 5, "pila": [{"f": "global", "v": {"cuadrado": "<función cuadrado>", "distancia": "<función distancia>"}}, {"f": "distancia", "v": {"x1": "0", "y1": "0", "x2": "3", "y2": "4"}}, {"f": "cuadrado", "v": {"x": "3"}}], "o": "", "e": "llama a cuadrado: se crea un marco nuevo con x = 3"}, {"l": 2, "pila": [{"f": "global", "v": {"cuadrado": "<función cuadrado>", "distancia": "<función distancia>"}}, {"f": "distancia", "v": {"x1": "0", "y1": "0", "x2": "3", "y2": "4"}}, {"f": "cuadrado", "v": {"x": "3"}}], "o": "", "e": "return: cuadrado va a devolver 9"}, {"l": 5, "pila": [{"f": "global", "v": {"cuadrado": "<función cuadrado>", "distancia": "<función distancia>"}}, {"f": "distancia", "v": {"x1": "0", "y1": "0", "x2": "3", "y2": "4"}}, {"f": "cuadrado", "v": {"x": "4"}}], "o": "", "e": "cuadrado devuelve 9 y su marco desaparece; ahora llama a cuadrado: se crea un marco nuevo con x = 4", "ret": true}, {"l": 2, "pila": [{"f": "global", "v": {"cuadrado": "<función cuadrado>", "distancia": "<función distancia>"}}, {"f": "distancia", "v": {"x1": "0", "y1": "0", "x2": "3", "y2": "4"}}, {"f": "cuadrado", "v": {"x": "4"}}], "o": "", "e": "return: cuadrado va a devolver 16"}, {"l": 5, "pila": [{"f": "global", "v": {"cuadrado": "<función cuadrado>", "distancia": "<función distancia>"}}, {"f": "distancia", "v": {"x1": "0", "y1": "0", "x2": "3", "y2": "4", "suma": "25"}}], "o": "", "e": "cuadrado devuelve 16 y su marco desaparece; de vuelta en la línea 5: crea suma = 25", "ret": true}, {"l": 6, "pila": [{"f": "global", "v": {"cuadrado": "<función cuadrado>", "distancia": "<función distancia>"}}, {"f": "distancia", "v": {"x1": "0", "y1": "0", "x2": "3", "y2": "4", "suma": "25"}}], "o": "", "e": "return: distancia va a devolver 5.0"}, {"l": 8, "pila": [{"f": "global", "v": {"cuadrado": "<función cuadrado>", "distancia": "<función distancia>", "d": "5.0"}}], "o": "", "e": "distancia devuelve 5.0 y su marco desaparece; de vuelta en la línea 8: crea d = 5.0", "ret": true}, {"l": 9, "pila": [{"f": "global", "v": {"cuadrado": "<función cuadrado>", "distancia": "<función distancia>", "d": "5.0"}}], "o": "5.0\n", "e": "imprime '5.0'"}]}, "ambito": {"titulo": "Variable local frente a global", "codigo": "umbral = 0.5\n\ndef cambiar():\n    umbral = 0.9\n    print(\"dentro:\", umbral)\n\ncambiar()\nprint(\"fuera:\", umbral)", "pasos": [{"l": 1, "pila": [{"f": "global", "v": {"umbral": "0.5"}}], "o": "", "e": "crea umbral = 0.5"}, {"l": 3, "pila": [{"f": "global", "v": {"umbral": "0.5", "cambiar": "<función cambiar>"}}], "o": "", "e": "define la función cambiar (todavía no ejecuta su cuerpo)"}, {"l": 7, "pila": [{"f": "global", "v": {"umbral": "0.5", "cambiar": "<función cambiar>"}}, {"f": "cambiar", "v": {}}], "o": "", "e": "llama a cambiar: se crea un marco nuevo, sin parámetros"}, {"l": 4, "pila": [{"f": "global", "v": {"umbral": "0.5", "cambiar": "<función cambiar>"}}, {"f": "cambiar", "v": {"umbral": "0.9"}}], "o": "", "e": "crea umbral = 0.9"}, {"l": 5, "pila": [{"f": "global", "v": {"umbral": "0.5", "cambiar": "<función cambiar>"}}, {"f": "cambiar", "v": {"umbral": "0.9"}}], "o": "dentro: 0.9\n", "e": "imprime 'dentro: 0.9'; se acaba el cuerpo sin return: cambiar devolverá None"}, {"l": 7, "pila": [{"f": "global", "v": {"umbral": "0.5", "cambiar": "<función cambiar>"}}], "o": "dentro: 0.9\n", "e": "cambiar devuelve None y su marco desaparece", "ret": true}, {"l": 8, "pila": [{"f": "global", "v": {"umbral": "0.5", "cambiar": "<función cambiar>"}}], "o": "dentro: 0.9\nfuera: 0.5\n", "e": "imprime 'fuera: 0.5'"}]}, "mutable": {"titulo": "Valor por defecto mutable", "codigo": "def anotar(x, historial=[]):\n    historial.append(x)\n    return historial\n\nr1 = anotar(1)\nr2 = anotar(2)\nprint(r1, r2, r1 is r2)", "pasos": [{"l": 1, "pila": [{"f": "global", "v": {"anotar": "<función anotar>"}}], "o": "", "e": "define la función anotar (todavía no ejecuta su cuerpo)"}, {"l": 5, "pila": [{"f": "global", "v": {"anotar": "<función anotar>"}}, {"f": "anotar", "v": {"x": "1", "historial": "[]"}}], "o": "", "e": "llama a anotar: se crea un marco nuevo con x = 1, historial = []"}, {"l": 2, "pila": [{"f": "global", "v": {"anotar": "<función anotar>"}}, {"f": "anotar", "v": {"x": "1", "historial": "[1]"}}], "o": "", "e": "se modifica el objeto de historial, sin asignar nada: ahora [1]"}, {"l": 3, "pila": [{"f": "global", "v": {"anotar": "<función anotar>"}}, {"f": "anotar", "v": {"x": "1", "historial": "[1]"}}], "o": "", "e": "return: anotar va a devolver [1]"}, {"l": 5, "pila": [{"f": "global", "v": {"anotar": "<función anotar>", "r1": "[1]"}}], "o": "", "e": "anotar devuelve [1] y su marco desaparece; de vuelta en la línea 5: crea r1 = [1]", "ret": true}, {"l": 6, "pila": [{"f": "global", "v": {"anotar": "<función anotar>", "r1": "[1]"}}, {"f": "anotar", "v": {"x": "2", "historial": "[1]"}}], "o": "", "e": "llama a anotar: se crea un marco nuevo con x = 2, historial = [1]"}, {"l": 2, "pila": [{"f": "global", "v": {"anotar": "<función anotar>", "r1": "[1, 2]"}}, {"f": "anotar", "v": {"x": "2", "historial": "[1, 2]"}}], "o": "", "e": "se modifica el objeto de historial, sin asignar nada: ahora [1, 2]; r1 (en global) también cambia: es el mismo objeto"}, {"l": 3, "pila": [{"f": "global", "v": {"anotar": "<función anotar>", "r1": "[1, 2]"}}, {"f": "anotar", "v": {"x": "2", "historial": "[1, 2]"}}], "o": "", "e": "return: anotar va a devolver [1, 2]"}, {"l": 6, "pila": [{"f": "global", "v": {"anotar": "<función anotar>", "r1": "[1, 2]", "r2": "[1, 2]"}}], "o": "", "e": "anotar devuelve [1, 2] y su marco desaparece; de vuelta en la línea 6: crea r2 = [1, 2]", "ret": true}, {"l": 7, "pila": [{"f": "global", "v": {"anotar": "<función anotar>", "r1": "[1, 2]", "r2": "[1, 2]"}}], "o": "[1, 2] [1, 2] True\n", "e": "imprime '[1, 2] [1, 2] True'"}]}, "lista": {"titulo": "Una función que modifica una lista", "codigo": "def poner_a_cero(lista):\n    for i in range(len(lista)):\n        lista[i] = 0\n\npesos = [0.3, -1.2]\nponer_a_cero(pesos)\nprint(pesos)", "pasos": [{"l": 1, "pila": [{"f": "global", "v": {"poner_a_cero": "<función poner_a_cero>"}}], "o": "", "e": "define la función poner_a_cero (todavía no ejecuta su cuerpo)"}, {"l": 5, "pila": [{"f": "global", "v": {"poner_a_cero": "<función poner_a_cero>", "pesos": "[0.3, -1.2]"}}], "o": "", "e": "crea pesos = [0.3, -1.2]"}, {"l": 6, "pila": [{"f": "global", "v": {"poner_a_cero": "<función poner_a_cero>", "pesos": "[0.3, -1.2]"}}, {"f": "poner_a_cero", "v": {"lista": "[0.3, -1.2]"}}], "o": "", "e": "llama a poner_a_cero: se crea un marco nuevo con lista = [0.3, -1.2]"}, {"l": 2, "pila": [{"f": "global", "v": {"poner_a_cero": "<función poner_a_cero>", "pesos": "[0.3, -1.2]"}}, {"f": "poner_a_cero", "v": {"lista": "[0.3, -1.2]", "i": "0"}}], "o": "", "e": "i toma el valor 0"}, {"l": 3, "pila": [{"f": "global", "v": {"poner_a_cero": "<función poner_a_cero>", "pesos": "[0, -1.2]"}}, {"f": "poner_a_cero", "v": {"lista": "[0, -1.2]", "i": "0"}}], "o": "", "e": "se modifica el objeto de lista, sin asignar nada: ahora [0, -1.2]; pesos (en global) también cambia: es el mismo objeto"}, {"l": 2, "pila": [{"f": "global", "v": {"poner_a_cero": "<función poner_a_cero>", "pesos": "[0, -1.2]"}}, {"f": "poner_a_cero", "v": {"lista": "[0, -1.2]", "i": "1"}}], "o": "", "e": "i toma el valor 1"}, {"l": 3, "pila": [{"f": "global", "v": {"poner_a_cero": "<función poner_a_cero>", "pesos": "[0, 0]"}}, {"f": "poner_a_cero", "v": {"lista": "[0, 0]", "i": "1"}}], "o": "", "e": "se modifica el objeto de lista, sin asignar nada: ahora [0, 0]; pesos (en global) también cambia: es el mismo objeto"}, {"l": 2, "pila": [{"f": "global", "v": {"poner_a_cero": "<función poner_a_cero>", "pesos": "[0, 0]"}}, {"f": "poner_a_cero", "v": {"lista": "[0, 0]", "i": "1"}}], "o": "", "e": "no quedan elementos: el bucle termina; se acaba el cuerpo sin return: poner_a_cero devolverá None"}, {"l": 6, "pila": [{"f": "global", "v": {"poner_a_cero": "<función poner_a_cero>", "pesos": "[0, 0]"}}], "o": "", "e": "poner_a_cero devuelve None y su marco desaparece", "ret": true}, {"l": 7, "pila": [{"f": "global", "v": {"poner_a_cero": "<función poner_a_cero>", "pesos": "[0, 0]"}}], "o": "[0, 0]\n", "e": "imprime '[0, 0]'"}]}, "recursion": {"titulo": "Recursión: la pila crece", "codigo": "def factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n - 1)\n\nprint(factorial(3))", "pasos": [{"l": 1, "pila": [{"f": "global", "v": {"factorial": "<función factorial>"}}], "o": "", "e": "define la función factorial (todavía no ejecuta su cuerpo)"}, {"l": 6, "pila": [{"f": "global", "v": {"factorial": "<función factorial>"}}, {"f": "factorial", "v": {"n": "3"}}], "o": "", "e": "llama a factorial: se crea un marco nuevo con n = 3"}, {"l": 2, "pila": [{"f": "global", "v": {"factorial": "<función factorial>"}}, {"f": "factorial", "v": {"n": "3"}}], "o": "", "e": "la condición es False: se salta el if"}, {"l": 4, "pila": [{"f": "global", "v": {"factorial": "<función factorial>"}}, {"f": "factorial", "v": {"n": "3"}}, {"f": "factorial", "v": {"n": "2"}}], "o": "", "e": "return: antes hay que calcular la expresión; llama a factorial: se crea un marco nuevo con n = 2"}, {"l": 2, "pila": [{"f": "global", "v": {"factorial": "<función factorial>"}}, {"f": "factorial", "v": {"n": "3"}}, {"f": "factorial", "v": {"n": "2"}}], "o": "", "e": "la condición es False: se salta el if"}, {"l": 4, "pila": [{"f": "global", "v": {"factorial": "<función factorial>"}}, {"f": "factorial", "v": {"n": "3"}}, {"f": "factorial", "v": {"n": "2"}}, {"f": "factorial", "v": {"n": "1"}}], "o": "", "e": "return: antes hay que calcular la expresión; llama a factorial: se crea un marco nuevo con n = 1"}, {"l": 2, "pila": [{"f": "global", "v": {"factorial": "<función factorial>"}}, {"f": "factorial", "v": {"n": "3"}}, {"f": "factorial", "v": {"n": "2"}}, {"f": "factorial", "v": {"n": "1"}}], "o": "", "e": "la condición es True: entra en el if"}, {"l": 3, "pila": [{"f": "global", "v": {"factorial": "<función factorial>"}}, {"f": "factorial", "v": {"n": "3"}}, {"f": "factorial", "v": {"n": "2"}}, {"f": "factorial", "v": {"n": "1"}}], "o": "", "e": "return: factorial va a devolver 1"}, {"l": 4, "pila": [{"f": "global", "v": {"factorial": "<función factorial>"}}, {"f": "factorial", "v": {"n": "3"}}, {"f": "factorial", "v": {"n": "2"}}], "o": "", "e": "factorial devuelve 1 y su marco desaparece; de vuelta en factorial(n = 2), que termina de calcular su return", "ret": true}, {"l": 4, "pila": [{"f": "global", "v": {"factorial": "<función factorial>"}}, {"f": "factorial", "v": {"n": "3"}}], "o": "", "e": "factorial devuelve 2 y su marco desaparece; de vuelta en factorial(n = 3), que termina de calcular su return", "ret": true}, {"l": 6, "pila": [{"f": "global", "v": {"factorial": "<función factorial>"}}], "o": "6\n", "e": "factorial devuelve 6 y su marco desaparece; imprime '6'", "ret": true}]}}, "llamadas": [{"c": "entrenar([1, 2])", "ok": {"datos": "[1, 2]", "epocas": "10", "tasa": "0.01", "verbose": "False"}, "origen": {"datos": "argumento posicional", "epocas": "valor por defecto", "tasa": "valor por defecto", "verbose": "valor por defecto"}}, {"c": "entrenar([1, 2], 50)", "ok": {"datos": "[1, 2]", "epocas": "50", "tasa": "0.01", "verbose": "False"}, "origen": {"datos": "argumento posicional", "epocas": "argumento posicional", "tasa": "valor por defecto", "verbose": "valor por defecto"}}, {"c": "entrenar([1, 2], 50, 0.1)", "ok": {"datos": "[1, 2]", "epocas": "50", "tasa": "0.1", "verbose": "False"}, "origen": {"datos": "argumento posicional", "epocas": "argumento posicional", "tasa": "argumento posicional", "verbose": "valor por defecto"}}, {"c": "entrenar([1, 2], tasa=0.1)", "ok": {"datos": "[1, 2]", "epocas": "10", "tasa": "0.1", "verbose": "False"}, "origen": {"datos": "argumento posicional", "epocas": "valor por defecto", "tasa": "argumento nombrado", "verbose": "valor por defecto"}}, {"c": "entrenar([1, 2], verbose=True, epocas=5)", "ok": {"datos": "[1, 2]", "epocas": "5", "tasa": "0.01", "verbose": "True"}, "origen": {"datos": "argumento posicional", "epocas": "argumento nombrado", "tasa": "valor por defecto", "verbose": "argumento nombrado"}}, {"c": "entrenar(datos=[1, 2])", "ok": {"datos": "[1, 2]", "epocas": "10", "tasa": "0.01", "verbose": "False"}, "origen": {"datos": "argumento nombrado", "epocas": "valor por defecto", "tasa": "valor por defecto", "verbose": "valor por defecto"}}, {"c": "entrenar()", "error": "TypeError: entrenar() missing 1 required positional argument: 'datos'"}, {"c": "entrenar([1, 2], epocas=5, epocas=6)", "error": "SyntaxError: keyword argument repeated: epocas"}, {"c": "entrenar([1, 2], 50, epocas=5)", "error": "TypeError: entrenar() got multiple values for argument 'epocas'"}, {"c": "entrenar([1, 2], capas=3)", "error": "TypeError: entrenar() got an unexpected keyword argument 'capas'"}, {"c": "entrenar([1, 2], 5, 0.1, True, 7)", "error": "TypeError: entrenar() takes from 1 to 4 positional arguments but 5 were given"}, {"c": "entrenar(epocas=5, [1, 2])", "error": "SyntaxError: positional argument follows keyword argument"}]};

// ---------- 1. Traza con la pila de llamadas ----------

registerTopic({
  id: 'funciones',
  simTab: 'Pila de llamadas',
  simTitle: 'Traza paso a paso con los marcos de cada llamada',
  initSim(el, SIM) {
    const S = { p: 'return', i: -1 };
    const row = SIM.row(el);
    SIM.select(row, 'Programa', Object.entries(DATOS.trazas).map(([k, t]) => [k, esc(t.titulo)]), (v) => { S.p = v; S.i = -1; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, '« Inicio', () => { S.i = -1; pintar(); });
    SIM.button(row2, '◀ Anterior', () => { S.i = Math.max(-1, S.i - 1); pintar(); });
    SIM.button(row2, 'Siguiente ▶', () => { S.i = Math.min(DATOS.trazas[S.p].pasos.length - 1, S.i + 1); pintar(); });
    SIM.button(row2, 'Final »', () => { S.i = DATOS.trazas[S.p].pasos.length - 1; pintar(); });
    const caja = document.createElement('div'); caja.className = 'ei-traza'; el.appendChild(caja);
    const codigo = document.createElement('pre'); codigo.className = 'ei-codigo'; caja.appendChild(codigo);
    const pila = document.createElement('div'); pila.className = 'ei-pila'; caja.appendChild(pila);
    const sal = document.createElement('div'); sal.className = 'ei-salida'; el.appendChild(sal);
    const ro = SIM.readout(el);
    SIM.note(el, 'Cada llamada crea un <b>marco</b> nuevo encima de la pila, con sus parámetros y sus variables locales. Al terminar (con <code>return</code> o al acabarse el cuerpo), el marco desaparece y el valor devuelto sustituye a la llamada en la línea que la hizo. Por eso las variables locales no existen fuera, y por eso dos funciones pueden usar el mismo nombre sin pisarse. La traza se ha generado ejecutando cada programa en Python.');
    function pintar() {
      const t = DATOS.trazas[S.p], paso = S.i >= 0 ? t.pasos[S.i] : null;
      codigo.innerHTML = t.codigo.split('\n').map((l, k) => `<span class="${paso && paso.l === k + 1 ? 'ei-codigo__act' : ''}">${String(k + 1).padStart(2)}  ${esc(l)}</span>`).join('\n');
      const marcos = paso ? paso.pila : [{ f: 'global', v: {} }];
      pila.innerHTML = `<small>Pila de llamadas (arriba, la que se está ejecutando)</small>${[...marcos].reverse().map((m, k) => `<div class="ei-marco${k === 0 ? ' ei-marco--activo' : ''}"><b>${m.f === 'global' ? 'global' : esc(m.f) + '()'}</b>${Object.entries(m.v).map(([n, v]) => `<div><code>${esc(n)}</code> = <code>${esc(v)}</code></div>`).join('') || '<div><small>(sin variables)</small></div>'}</div>`).join('')}`;
      pila.dataset.marcos = marcos.length;
      sal.innerHTML = `<small>Salida</small><pre data-salida>${esc(paso ? paso.o : '')}</pre>`;
      ro.innerHTML = `<span>Paso <b data-paso>${S.i + 1}</b> de ${t.pasos.length}</span><span data-explica>${paso ? esc(paso.e) : 'Pulsa «Siguiente» para ejecutar la primera línea.'}</span>`;
    }
    pintar();
  },
});

// ---------- 2. Parámetros y argumentos ----------

addSims('funciones', [{
  tab: 'Argumentos',
  title: '¿Qué parámetro recibe cada argumento?',
  init(el, SIM) {
    const S = { i: 0 };
    const def = document.createElement('pre'); def.className = 'ei-codigo'; el.appendChild(def);
    def.textContent = 'def entrenar(datos, epocas=10, tasa=0.01, verbose=False):\n    ...';
    const row = SIM.row(el);
    SIM.select(row, 'Llamada', DATOS.llamadas.map((l, i) => [i, esc(l.c)]), (v) => { S.i = +v; pintar(); });
    const tabla = document.createElement('div'); el.appendChild(tabla);
    SIM.note(el, 'Primero se reparten los argumentos <b>posicionales</b>, por orden. Después, los <b>nombrados</b> (<code>tasa=0.1</code>) van a su parámetro, estén donde estén. Los que se quedan sin argumento toman su <b>valor por defecto</b>; si alguno no tiene, es un error. Y en la llamada, los posicionales van siempre antes que los nombrados. Cada resultado se ha obtenido ejecutando la llamada en Python.');
    function pintar() {
      const l = DATOS.llamadas[S.i];
      if (l.error) { tabla.innerHTML = `<p class="ei-mal" data-res style="color:var(--bad)"><code>${esc(l.error)}</code></p>`; return; }
      tabla.innerHTML = `<table class="ei-tabla" data-res><thead><tr><th>Parámetro</th><th>Valor</th><th>De dónde viene</th></tr></thead><tbody>${Object.entries(l.ok).map(([p, v]) => `<tr><td><code>${p}</code></td><td><code>${esc(v)}</code></td><td>${l.origen[p]}</td></tr>`).join('')}</tbody></table>`;
    }
    pintar();
  },
}]);

// ---------- 3. El ahorcado inteligente ----------

export const PALABRAS = ['datos', 'modelo', 'red', 'capa', 'peso', 'sesgo', 'clase', 'lote', 'error', 'nodo',
  'grafo', 'tensor', 'vector', 'matriz', 'media', 'moda', 'ruido', 'señal', 'cluster', 'arbol'];
export function encaja(palabra, patron, falladas) {
  const p = [...palabra], q = [...patron];
  if (p.length !== q.length) return false;
  for (let i = 0; i < p.length; i++) {
    if (q[i] !== '_' && p[i] !== q[i]) return false;
    if (q[i] === '_' && (q.includes(p[i]) || falladas.includes(p[i]))) return false;
  }
  return true;
}
export const candidatas = (patron, falladas) => PALABRAS.filter((p) => encaja(p, patron, falladas));
/** Como en Python: cuentas en orden de inserción (candidatas en orden, letras ordenadas) y max se queda con la primera. */
export function cuentasLetras(cands, usadas) {
  const m = new Map();
  for (const w of cands) for (const l of [...new Set(w)].sort()) if (!usadas.includes(l)) m.set(l, (m.get(l) ?? 0) + 1);
  return m;
}
export function mejorLetra(cands, usadas) {
  let mejor = null, max = -1;
  for (const [l, c] of cuentasLetras(cands, usadas)) if (c > max) { max = c; mejor = l; }
  return mejor;
}
export const ORDEN_FIJO = [...'eaosrnidlctumpbgvyqhfzjñxkw'];
/** Juega una partida entera: devuelve la lista de jugadas {letra, acierto, patron, quedan}. */
export function jugar(secreto, estrategia) {
  let patron = '_'.repeat([...secreto].length), falladas = '';
  const jugadas = [];
  while (patron.includes('_')) {
    const usadas = [...new Set(patron.replace(/_/g, '') + falladas)].join('');
    const cands = candidatas(patron, falladas);
    const letra = estrategia === 'fija' ? ORDEN_FIJO.find((l) => !usadas.includes(l)) : mejorLetra(cands, usadas);
    const acierto = secreto.includes(letra);
    if (acierto) patron = [...secreto].map((c, i) => (c === letra ? c : [...patron][i])).join(''); else falladas += letra;
    jugadas.push({ letra, acierto, patron, falladas, quedan: candidatas(patron, falladas).length, antes: cands.length });
  }
  return jugadas;
}

addSims('funciones', [{
  tab: 'Ahorcado',
  title: 'El ahorcado inteligente',
  init(el, SIM) {
    const C = SIM.col();
    const S = { secreto: 'sesgo', est: 'frecuencia', k: 0 };
    const row = SIM.row(el);
    SIM.select(row, 'Palabra secreta', PALABRAS.map((p) => [p, p]), (v) => { S.secreto = v; S.k = 0; pintar(); }).value = S.secreto;
    SIM.select(row, 'Estrategia', [['frecuencia', 'Letra más frecuente entre las candidatas'], ['fija', 'Orden fijo (e, a, o, s, r…)']], (v) => { S.est = v; S.k = 0; pintar(); });
    const row2 = SIM.row(el);
    SIM.button(row2, 'Siguiente letra', () => { S.k = Math.min(jugar(S.secreto, S.est).length, S.k + 1); pintar(); });
    SIM.button(row2, 'Jugar entera', () => { S.k = jugar(S.secreto, S.est).length; pintar(); });
    SIM.button(row2, 'Empezar de nuevo', () => { S.k = 0; pintar(); });
    const ro = SIM.readout(el);
    const cv = SIM.canvas(el, 0.3, (ctx, w, h) => dibujar(ctx, w, h));
    cv.cv.setAttribute('role', 'img'); cv.cv.setAttribute('aria-label', 'En cuántas palabras candidatas aparece cada letra');
    const cands = document.createElement('p'); cands.className = 'note'; el.appendChild(cands);
    const res = SIM.readout(el);
    SIM.note(el, 'La «inteligencia» son tres funciones pequeñas: <code>encaja</code> decide si una palabra es compatible con lo que se sabe, <code>candidatas</code> filtra el diccionario y <code>mejor_letra</code> cuenta en cuántas candidatas aparece cada letra y elige la más repetida. No es magia: es usar los datos para elegir la letra con más probabilidad de estar en la palabra. La barra naranja es la letra que se va a probar.');
    const estado = () => {
      const js = jugar(S.secreto, S.est), previo = S.k > 0 ? js[S.k - 1] : null;
      const patron = previo ? previo.patron : '_'.repeat([...S.secreto].length), falladas = previo ? previo.falladas : '';
      return { js, patron, falladas, usadas: [...new Set(patron.replace(/_/g, '') + falladas)].join(''), cands: candidatas(patron, falladas) };
    };
    function pintar() {
      const e = estado(), fin = !e.patron.includes('_');
      const sig = fin ? null : S.est === 'fija' ? ORDEN_FIJO.find((l) => !e.usadas.includes(l)) : mejorLetra(e.cands, e.usadas);
      ro.innerHTML = `<span>Patrón <b data-patron>${[...e.patron].join(' ')}</b></span><span>Fallos: <b data-fallos>${e.falladas.length}</b>${e.falladas ? ` (${[...e.falladas].join(', ')})` : ''}</span><span>${fin ? '<b style="color:var(--good)">¡Adivinada!</b>' : `Siguiente: <b data-letra>${sig}</b>`}</span>`;
      cands.innerHTML = `<b data-cands>${e.cands.length}</b> candidata${e.cands.length === 1 ? '' : 's'}: ${e.cands.map((c) => `<code>${c}</code>`).join(' ')}`;
      const media = (est) => (PALABRAS.reduce((s, p) => s + jugar(p, est).filter((j) => !j.acierto).length, 0) / PALABRAS.length).toFixed(2);
      res.innerHTML = `<span>Fallos de media con las ${PALABRAS.length} palabras: frecuencia <b data-media-frec>${media('frecuencia')}</b>, orden fijo <b data-media-fija>${media('fija')}</b></span>`;
      cv.redraw();
    }
    function dibujar(ctx, w, h) {
      const e = estado(), m = [...cuentasLetras(e.cands, e.usadas)].sort((a, b) => b[1] - a[1]).slice(0, 14);
      const fin = !e.patron.includes('_'), sig = fin ? null : S.est === 'fija' ? ORDEN_FIJO.find((l) => !e.usadas.includes(l)) : mejorLetra(e.cands, e.usadas);
      if (!m.length) return;
      const max = m[0][1], bw = (w - 20) / Math.max(m.length, 8);
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      m.forEach(([l, c], i) => {
        const bh = (c / max) * (h - 40), x = 10 + i * bw;
        ctx.fillStyle = l === sig ? C.c2 : C.c1; ctx.globalAlpha = 0.85; ctx.fillRect(x + 3, h - 20 - bh, bw - 6, bh); ctx.globalAlpha = 1;
        ctx.fillStyle = C.ink; ctx.fillText(String(c), x + bw / 2, h - 34 - bh); ctx.fillStyle = C.muted; ctx.fillText(l, x + bw / 2, h - 15);
      });
    }
    pintar();
  },
}]);

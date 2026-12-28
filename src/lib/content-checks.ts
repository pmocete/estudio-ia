import GithubSlugger from 'github-slugger';
import type { Pregunta } from './schemas';

/** Quita la sintaxis Markdown en línea para quedarse con el texto que ve el lector. */
function textoPlano(s: string): string {
  return s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // enlaces
    .replace(/`([^`]*)`/g, '$1') // código en línea
    .replace(/\$([^$]*)\$/g, '$1') // matemáticas en línea
    .replace(/(\*\*|__|\*|_)(.+?)\1/g, '$2') // énfasis
    .trim();
}

/** Cierre de un `codigo={`…`}`: el primer acento grave sin escapar seguido de `}`. */
function finDeCodigo(mdx: string, desde: number): number {
  for (let i = desde; i < mdx.length; i++) {
    if (mdx[i] === '\\') { i++; continue; }
    if (mdx[i] === '`' && mdx[i + 1] === '}') return i;
  }
  return -1;
}

const INICIO_CODIGO = 'codigo={`';

/** Quita el contenido de cada `codigo={`…`}` para que sus líneas no se confundan con Markdown. */
function sinCodigoDeCeldas(mdx: string): string {
  let salida = '';
  let pos = 0;
  for (;;) {
    const ini = mdx.indexOf(INICIO_CODIGO, pos);
    if (ini < 0) return salida + mdx.slice(pos);
    const fin = finDeCodigo(mdx, ini + INICIO_CODIGO.length);
    if (fin < 0) return salida + mdx.slice(pos);
    salida += mdx.slice(pos, ini + INICIO_CODIGO.length);
    pos = fin;
  }
}

export interface CeldaPython {
  codigo: string;
  datasets: string[];
}

/** Las celdas `<PythonCell … codigo={`…`} datasets={[…]} />` de un MDX, en orden. */
export function celdasDe(mdx: string): CeldaPython[] {
  const celdas: CeldaPython[] = [];
  let pos = 0;
  for (;;) {
    const tag = mdx.indexOf('<PythonCell', pos);
    if (tag < 0) return celdas;
    const ini = mdx.indexOf(INICIO_CODIGO, tag);
    const fin = ini < 0 ? -1 : finDeCodigo(mdx, ini + INICIO_CODIGO.length);
    if (fin < 0) { pos = tag + 1; continue; }
    const cierre = mdx.indexOf('/>', fin);
    const atributos = mdx.slice(tag, ini) + mdx.slice(fin, cierre < 0 ? undefined : cierre);
    const ds = /datasets=\{\[([^\]]*)\]\}/.exec(atributos);
    const datasets = ds ? [...ds[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1]) : [];
    const codigo = mdx.slice(ini + INICIO_CODIGO.length, fin).replace(/\\([`\\$])/g, '$1');
    celdas.push({ codigo, datasets });
    pos = fin;
  }
}

/** Slugs de los encabezados ## y ### de un MDX, con el mismo algoritmo que Starlight (github-slugger). */
export function headingSlugs(mdx: string): Set<string> {
  const slugger = new GithubSlugger();
  const slugs = new Set<string>();
  let enCodigo = false;
  const cuerpo = sinCodigoDeCeldas(mdx).replace(/^---\n[\s\S]*?\n---\n/, '');
  for (const linea of cuerpo.split('\n')) {
    if (/^\s*(```|~~~)/.test(linea)) {
      enCodigo = !enCodigo;
      continue;
    }
    if (enCodigo) continue;
    const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(linea);
    if (!m) continue;
    const slug = slugger.slug(textoPlano(m[2]));
    if (m[1].length === 2 || m[1].length === 3) slugs.add(slug);
  }
  return slugs;
}

export interface TemaParaComprobar {
  mdx: string;
  conceptos: { id: string }[];
  preguntas: Pregunta[];
  ejercicios: { id: string; concepto: string }[];
}

export const MIN_PREGUNTAS = 10;
export const MAX_PREGUNTAS = 15;
export const MIN_CONCEPTOS = 3;
export const MAX_CONCEPTOS = 8;
export const MIN_EJERCICIOS = 2;
export const MIN_TIPOS_PREGUNTA = 3;

/** Ids de los `<ExerciseBlock tema="…" id="X"` del MDX (atributos en cualquier orden). */
function exerciseBlocksDe(mdx: string): string[] {
  const ids: string[] = [];
  for (const m of sinCodigoDeCeldas(mdx).matchAll(/<ExerciseBlock\b([^>]*)>/g)) {
    const id = /\bid="([^"]+)"/.exec(m[1]);
    if (id) ids.push(id[1]);
  }
  return ids;
}

/** Devuelve la lista de problemas del tema (vacía si está bien). */
export function checkTopic(t: TemaParaComprobar): string[] {
  const errores: string[] = [];
  const slugs = headingSlugs(t.mdx);
  const ids = new Set(t.conceptos.map((c) => c.id));

  for (const c of t.conceptos) {
    if (!slugs.has(c.id)) errores.push(`El concepto "${c.id}" no tiene un encabezado ##/### cuyo ancla coincida.`);
  }

  const vistos = new Set<string>();
  for (const p of t.preguntas) {
    if (vistos.has(p.id)) errores.push(`Id de pregunta duplicado: "${p.id}".`);
    vistos.add(p.id);
    if (!ids.has(p.concepto)) errores.push(`La pregunta "${p.id}" usa el concepto inexistente "${p.concepto}".`);
    if (p.tipo === 'unica' && (p.correcta < 0 || p.correcta >= p.opciones.length)) {
      errores.push(`La pregunta "${p.id}" tiene la respuesta correcta fuera de rango.`);
    }
    if (p.tipo === 'multiple' && p.correcta.some((i) => i < 0 || i >= p.opciones.length)) {
      errores.push(`La pregunta "${p.id}" tiene respuestas correctas fuera de rango.`);
    }
  }

  const idsConcepto = new Set<string>();
  for (const c of t.conceptos) {
    if (idsConcepto.has(c.id)) errores.push(`Id de concepto duplicado: "${c.id}".`);
    idsConcepto.add(c.id);
  }
  if (t.conceptos.length < MIN_CONCEPTOS || t.conceptos.length > MAX_CONCEPTOS) {
    errores.push(`El tema tiene ${t.conceptos.length} conceptos; debe tener entre ${MIN_CONCEPTOS} y ${MAX_CONCEPTOS} conceptos.`);
  }

  const idsEjercicio = new Set<string>();
  for (const e of t.ejercicios) {
    if (idsEjercicio.has(e.id)) errores.push(`Id de ejercicio duplicado: "${e.id}".`);
    idsEjercicio.add(e.id);
  }
  if (t.ejercicios.length < MIN_EJERCICIOS) {
    errores.push(`El tema tiene ${t.ejercicios.length} ejercicios; debe tener al menos ${MIN_EJERCICIOS} ejercicios.`);
  }
  const enMdx = new Set(exerciseBlocksDe(t.mdx));
  for (const e of t.ejercicios) {
    if (!enMdx.has(e.id)) errores.push(`El ejercicio "${e.id}" no aparece en el MDX como <ExerciseBlock id="${e.id}" />.`);
  }
  for (const id of enMdx) {
    if (!idsEjercicio.has(id)) errores.push(`El <ExerciseBlock id="${id}"> del MDX no existe en el YAML de ejercicios.`);
  }

  for (const e of t.ejercicios) {
    if (!ids.has(e.concepto)) errores.push(`El ejercicio "${e.id}" usa el concepto inexistente "${e.concepto}".`);
  }

  for (const c of t.conceptos) {
    if (!t.preguntas.some((p) => p.concepto === c.id)) errores.push(`El concepto "${c.id}" está sin preguntas.`);
  }

  const n = t.preguntas.length;
  if (n < MIN_PREGUNTAS || n > MAX_PREGUNTAS) {
    errores.push(`El cuestionario tiene ${n} preguntas; debe tener entre ${MIN_PREGUNTAS} y ${MAX_PREGUNTAS}.`);
  }
  const tipos = new Set(t.preguntas.map((p) => p.tipo));
  if (tipos.size < MIN_TIPOS_PREGUNTA) {
    errores.push(`El cuestionario usa ${tipos.size} tipos de pregunta; debe mezclar al menos ${MIN_TIPOS_PREGUNTA} tipos distintos.`);
  }
  return errores;
}

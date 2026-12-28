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

/** Slugs de los encabezados ## y ### de un MDX, con el mismo algoritmo que Starlight (github-slugger). */
export function headingSlugs(mdx: string): Set<string> {
  const slugger = new GithubSlugger();
  const slugs = new Set<string>();
  let enCodigo = false;
  const cuerpo = mdx.replace(/^---\n[\s\S]*?\n---\n/, '');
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
  return errores;
}

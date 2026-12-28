import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { quizSchema, ejerciciosSchema, conceptoSchema, type Quiz, type Ejercicio } from '../../src/lib/schemas';
import { z } from 'astro/zod';

const ROOT = join(import.meta.dirname, '../../src/content');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)],
  );
}

export interface TemaEnDisco {
  tema: string;
  archivo: string;
  mdx: string;
  conceptos: z.infer<typeof conceptoSchema>[];
  quiz: Quiz | null;
  ejercicios: Ejercicio[];
}

/** Carga desde disco todos los temas (MDX con `tema:` en el frontmatter) con su quiz y ejercicios. */
export function cargarTemas(): TemaEnDisco[] {
  const docs = walk(join(ROOT, 'docs')).filter((f) => f.endsWith('.mdx') || f.endsWith('.md'));
  const temas: TemaEnDisco[] = [];
  for (const archivo of docs) {
    const mdx = readFileSync(archivo, 'utf8');
    const fm = /^---\n([\s\S]*?)\n---/.exec(mdx);
    if (!fm) continue;
    const datos = parseYaml(fm[1]) ?? {};
    if (!datos.tema) continue;
    const tema: string = datos.tema;
    const conceptos = z.array(conceptoSchema).parse(datos.conceptos ?? []);
    const qPath = join(ROOT, 'quizzes', `${tema}.json`);
    const quiz = existsSync(qPath) ? quizSchema.parse(JSON.parse(readFileSync(qPath, 'utf8'))) : null;
    const ePath = join(ROOT, 'exercises', `${tema}.yaml`);
    const ejercicios = existsSync(ePath)
      ? ejerciciosSchema.parse(parseYaml(readFileSync(ePath, 'utf8'))).ejercicios
      : [];
    temas.push({ tema, archivo: relative(ROOT, archivo), mdx, conceptos, quiz, ejercicios });
  }
  return temas;
}

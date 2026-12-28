import { getCollection } from 'astro:content';
import { url } from './url';

export interface TemaInfo {
  tema: string;
  numero: string;
  titulo: string;
  descripcion?: string;
  href: string;
  conceptos: { id: string; nombre: string }[];
}

/** Temas de una asignatura (MDX con `tema: <asignatura>/...`), ordenados por su id. */
export async function temasDe(asignatura: string): Promise<TemaInfo[]> {
  const docs = await getCollection('docs', (e) => e.data.tema?.startsWith(`${asignatura}/`));
  return docs
    .sort((a, b) => a.data.tema!.localeCompare(b.data.tema!))
    .map((e) => {
      const m = /^(\d+)\.\s*(.*)$/.exec(e.data.title);
      return {
        tema: e.data.tema!,
        numero: m ? m[1] : '',
        titulo: m ? m[2] : e.data.title,
        descripcion: e.data.description,
        href: url(`${e.id}/`),
        conceptos: e.data.conceptos ?? [],
      };
    });
}

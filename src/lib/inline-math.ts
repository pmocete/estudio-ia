import katex from 'katex';
import { inlineMd } from './inline';
import type { Pregunta } from './schemas';

/**
 * Como `inlineMd`, pero además convierte las fórmulas `$...$` con KaTeX.
 * Pensado para ejecutarse al generar la página (en el servidor), no en el navegador:
 * así las islas reciben HTML ya hecho y no cargan KaTeX.
 * Un `$` dentro de `código` no se toma como fórmula.
 */
export function inlineMdMath(s: string): string {
  const trozos = s.split(/(`[^`]*`)/g);
  return trozos
    .map((t) => {
      if (t.startsWith('`') && t.endsWith('`') && t.length >= 2) return inlineMd(t);
      return t
        .split(/(\$[^$\n]+?\$)/g)
        .map((m) =>
          m.length > 2 && m.startsWith('$') && m.endsWith('$')
            ? katex.renderToString(m.slice(1, -1), { throwOnError: false })
            : inlineMd(m),
        )
        .join('');
    })
    .join('');
}

/** Pregunta con enunciado, opciones y explicación ya convertidos a HTML. */
export function preguntaHtml(p: Pregunta): Pregunta {
  const base = { ...p, enunciado: inlineMdMath(p.enunciado), explicacion: inlineMdMath(p.explicacion) };
  return 'opciones' in p ? ({ ...base, opciones: p.opciones.map(inlineMdMath) } as Pregunta) : (base as Pregunta);
}

import { describe, it, expect } from 'vitest';
import { headingSlugs, checkTopic } from '../../src/lib/content-checks';
import type { Pregunta } from '../../src/lib/schemas';

const mdx = `---
title: X
---

## Elección de k

Texto con \`código\`.

\`\`\`python
## esto es un comentario, no un encabezado
\`\`\`

### DBSCAN
`;

function preguntas(n: number, concepto = 'dbscan'): Pregunta[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i}`,
    concepto: i === 0 ? 'elección-de-k' : concepto,
    tipo: 'unica' as const,
    enunciado: '¿?',
    opciones: ['a', 'b'],
    correcta: 0,
    explicacion: 'porque',
  }));
}

const base = () => ({
  mdx,
  conceptos: [{ id: 'elección-de-k' }, { id: 'dbscan' }],
  preguntas: preguntas(10),
  ejercicios: [{ id: 'e1', concepto: 'dbscan' }],
});

describe('headingSlugs', () => {
  it('genera slugs como Starlight (acentos conservados, minúsculas)', () => {
    const s = headingSlugs(mdx);
    expect(s.has('elección-de-k')).toBe(true);
    expect(s.has('dbscan')).toBe(true);
  });
  it('ignora líneas dentro de bloques de código', () => {
    expect(headingSlugs(mdx).has('esto-es-un-comentario-no-un-encabezado')).toBe(false);
  });
  it('quita signos de puntuación iniciales y finales', () => {
    expect(headingSlugs('## ¿Qué es el clustering?').has('qué-es-el-clustering')).toBe(true);
  });
});

describe('checkTopic', () => {
  it('acepta un tema válido', () => {
    expect(checkTopic(base())).toEqual([]);
  });
  it('detecta un concepto sin encabezado', () => {
    const t = base();
    t.conceptos.push({ id: 'k-means' });
    expect(checkTopic(t).join('\n')).toMatch(/k-means/);
  });
  it('detecta una pregunta con concepto inexistente', () => {
    const t = base();
    t.preguntas[3] = { ...t.preguntas[3], concepto: 'nada' };
    expect(checkTopic(t).join('\n')).toMatch(/p3.*nada/);
  });
  it('detecta un ejercicio con concepto inexistente', () => {
    const t = base();
    t.ejercicios = [{ id: 'e9', concepto: 'nada' }];
    expect(checkTopic(t).join('\n')).toMatch(/e9.*nada/);
  });
  it('detecta un concepto sin preguntas', () => {
    const t = base();
    t.preguntas = preguntas(10, 'elección-de-k');
    expect(checkTopic(t).join('\n')).toMatch(/dbscan.*sin preguntas/);
  });
  it('detecta ids de pregunta duplicados', () => {
    const t = base();
    t.preguntas[5] = { ...t.preguntas[5], id: 'p1' };
    expect(checkTopic(t).join('\n')).toMatch(/duplicad.*p1/);
  });
  it('exige entre 10 y 15 preguntas', () => {
    expect(checkTopic({ ...base(), preguntas: preguntas(9) }).join('\n')).toMatch(/10.*15/);
    expect(checkTopic({ ...base(), preguntas: preguntas(16) }).join('\n')).toMatch(/10.*15/);
  });
  it('detecta respuesta correcta fuera de rango', () => {
    const t = base();
    t.preguntas[2] = { ...t.preguntas[2], correcta: 5 } as Pregunta;
    expect(checkTopic(t).join('\n')).toMatch(/p2/);
  });
  it('detecta índices fuera de rango en opción múltiple', () => {
    const t = base();
    t.preguntas[2] = { id: 'p2', concepto: 'dbscan', tipo: 'multiple', enunciado: 'x', opciones: ['a', 'b'], correcta: [0, 2], explicacion: 'y' };
    expect(checkTopic(t).join('\n')).toMatch(/p2/);
  });
});

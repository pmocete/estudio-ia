import { describe, it, expect } from 'vitest';
import { headingSlugs, checkTopic, celdasDe } from '../../src/lib/content-checks';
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

## Silueta

<ExerciseBlock tema="saa/x" id="e1" />
<ExerciseBlock id="e2" tema="saa/x" />
`;

function preguntas(n: number, concepto = 'dbscan'): Pregunta[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `p${i}`,
    concepto: i === 0 ? 'elección-de-k' : i === 1 ? 'silueta' : concepto,
    tipo: 'unica' as const,
    enunciado: '¿?',
    opciones: ['a', 'b'],
    correcta: 0,
    explicacion: 'porque',
  })).map((p, i): Pregunta => {
    if (i % 3 === 1) return { id: p.id, concepto: p.concepto, tipo: 'vf', enunciado: '¿?', correcta: true, explicacion: 'porque' };
    if (i % 3 === 2) return { id: p.id, concepto: p.concepto, tipo: 'numerica', enunciado: '¿?', correcta: 1, tolerancia: 0.1, explicacion: 'porque' };
    return p;
  });
}

const base = () => ({
  mdx,
  conceptos: [{ id: 'elección-de-k' }, { id: 'dbscan' }, { id: 'silueta' }],
  preguntas: preguntas(10),
  ejercicios: [{ id: 'e1', concepto: 'dbscan' }, { id: 'e2', concepto: 'silueta' }],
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
    t.ejercicios = [...t.ejercicios, { id: 'e9', concepto: 'nada' }];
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
  it('detecta ids de concepto duplicados', () => {
    const t = base();
    t.conceptos.push({ id: 'dbscan' });
    expect(checkTopic(t).join('\n')).toMatch(/duplicad.*dbscan/);
  });
  it('exige entre 3 y 8 conceptos', () => {
    const t = base();
    t.conceptos = t.conceptos.slice(0, 2);
    expect(checkTopic(t).join('\n')).toMatch(/3.*8 conceptos/);
    const u = base();
    u.conceptos = Array.from({ length: 9 }, (_, i) => ({ id: `c${i}` }));
    expect(checkTopic(u).join('\n')).toMatch(/3.*8 conceptos/);
  });
  it('detecta ids de ejercicio duplicados', () => {
    const t = base();
    t.ejercicios = [...t.ejercicios, { id: 'e1', concepto: 'dbscan' }];
    expect(checkTopic(t).join('\n')).toMatch(/Id de ejercicio duplicado.*e1/);
  });
  it('exige al menos 2 ejercicios', () => {
    const t = base();
    t.ejercicios = t.ejercicios.slice(0, 1);
    expect(checkTopic(t).join('\n')).toMatch(/al menos 2 ejercicios/);
  });
  it('detecta un ejercicio del YAML que no está en el MDX', () => {
    const t = base();
    t.ejercicios = [...t.ejercicios, { id: 'e3', concepto: 'dbscan' }];
    expect(checkTopic(t).join('\n')).toMatch(/e3.*no aparece en el MDX/);
  });
  it('detecta un ExerciseBlock que no existe en el YAML', () => {
    const t = base();
    t.mdx += '\n<ExerciseBlock tema="saa/x" id="fantasma" />\n';
    expect(checkTopic(t).join('\n')).toMatch(/fantasma.*no existe en el YAML/);
  });
  it('exige al menos 3 tipos de pregunta distintos', () => {
    const t = base();
    t.preguntas = t.preguntas.map((p, i) =>
      i === 0 ? p : { id: p.id, concepto: p.concepto, tipo: 'unica' as const, enunciado: '¿?', opciones: ['a', 'b'], correcta: 0, explicacion: 'x' },
    );
    expect(checkTopic(t).join('\n')).toMatch(/3 tipos/);
  });
  it('detecta respuesta correcta fuera de rango', () => {
    const t = base();
    t.preguntas[3] = { ...t.preguntas[3], correcta: 5 } as Pregunta;
    expect(checkTopic(t).join('\n')).toMatch(/p3/);
  });
  it('detecta índices fuera de rango en opción múltiple', () => {
    const t = base();
    t.preguntas[2] = { id: 'p2', concepto: 'dbscan', tipo: 'multiple', enunciado: 'x', opciones: ['a', 'b'], correcta: [0, 2], explicacion: 'y' };
    expect(checkTopic(t).join('\n')).toMatch(/p2/);
  });
});

describe('headingSlugs en celdas', () => {
  it('ignora un ## dentro de codigo={`...`}', () => {
    const m = '## Real\n\n<PythonCell client:visible codigo={`x = 1\n## comentario falso\nprint(x)`} />\n';
    const s = headingSlugs(m);
    expect(s.has('real')).toBe(true);
    expect(s.has('comentario-falso')).toBe(false);
  });
});

describe('celdasDe', () => {
  it('devuelve el código y los datasets de cada PythonCell', () => {
    const m = `## A

<PythonCell client:visible codigo={\`print(1)\`} />

<PythonCell client:visible paquetes={["pandas"]} datasets={["saa/x.csv"]} codigo={\`import pandas as pd
print(2)\`} />
`;
    const c = celdasDe(m);
    expect(c).toHaveLength(2);
    expect(c[0]).toEqual({ codigo: 'print(1)', datasets: [] });
    expect(c[1].codigo).toBe('import pandas as pd\nprint(2)');
    expect(c[1].datasets).toEqual(['saa/x.csv']);
  });
});

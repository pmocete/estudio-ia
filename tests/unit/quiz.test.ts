import { describe, it, expect } from 'vitest';
import { corregir, conceptosFlojos } from '../../src/lib/quiz';
import type { Pregunta } from '../../src/lib/schemas';

const b = { concepto: 'c', enunciado: 'e', explicacion: 'x' };
const unica: Pregunta = { ...b, id: 'u', tipo: 'unica', opciones: ['a', 'b', 'c'], correcta: 1 };
const multiple: Pregunta = { ...b, id: 'm', tipo: 'multiple', opciones: ['a', 'b', 'c'], correcta: [0, 2] };
const vf: Pregunta = { ...b, id: 'v', tipo: 'vf', correcta: false };
const num: Pregunta = { ...b, id: 'n', tipo: 'numerica', correcta: 0.5, tolerancia: 0.01 };

describe('corregir', () => {
  it('única', () => {
    expect(corregir(unica, 1)).toBe(true);
    expect(corregir(unica, 0)).toBe(false);
  });
  it('múltiple exige el conjunto exacto, sin importar el orden', () => {
    expect(corregir(multiple, [2, 0])).toBe(true);
    expect(corregir(multiple, [0])).toBe(false);
    expect(corregir(multiple, [0, 1, 2])).toBe(false);
    expect(corregir(multiple, [0, 0, 2])).toBe(true);
  });
  it('verdadero/falso', () => {
    expect(corregir(vf, false)).toBe(true);
    expect(corregir(vf, true)).toBe(false);
  });
  it('numérica con tolerancia inclusiva', () => {
    expect(corregir(num, 0.51)).toBe(true);
    expect(corregir(num, 0.49)).toBe(true);
    expect(corregir(num, 0.52)).toBe(false);
    expect(corregir(num, '0,5')).toBe(true);
    expect(corregir(num, ' 0.505 ')).toBe(true);
    expect(corregir(num, 'abc')).toBe(false);
    expect(corregir(num, '')).toBe(false);
  });
  it('respuesta ausente o de tipo incorrecto cuenta como fallo', () => {
    for (const p of [unica, multiple, vf, num]) expect(corregir(p, undefined)).toBe(false);
    expect(corregir(unica, 'b')).toBe(false);
    expect(corregir(vf, 'false')).toBe(false);
  });
});

describe('conceptosFlojos', () => {
  const ps: Pregunta[] = [
    { ...unica, id: '1', concepto: 'dbscan' },
    { ...unica, id: '2', concepto: 'k-means' },
    { ...unica, id: '3', concepto: 'dbscan' },
    { ...unica, id: '4', concepto: 'k-means' },
    { ...unica, id: '5', concepto: 'jerarquico' },
  ];
  it('devuelve los conceptos con < 80 % de acierto, en orden de aparición', () => {
    expect(conceptosFlojos(ps, { 1: true, 2: true, 3: false, 4: true, 5: false })).toEqual(['dbscan', 'jerarquico']);
  });
  it('lista vacía si todo está bien', () => {
    expect(conceptosFlojos(ps, { 1: true, 2: true, 3: true, 4: true, 5: true })).toEqual([]);
  });
});

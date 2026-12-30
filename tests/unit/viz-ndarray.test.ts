import { describe, it, expect } from 'vitest';
import { apilar, concatenar, reducir, reshape, textoForma, type Arr } from '../../src/lib/viz/ndarray';

// Los valores esperados se obtuvieron ejecutando NumPy (2.x) con los mismos datos.
const VENTAS: Arr = {
  forma: [2, 4, 3],
  datos: [12, 5, 8, 15, 7, 6, 9, 4, 10, 14, 8, 7, 20, 3, 5, 18, 6, 4, 22, 2, 6, 25, 5, 3],
};

describe('ndarray de juguete: reshape', () => {
  it('resuelve -1 y valida el total', () => {
    expect(reshape(12, [3, 4]).forma).toEqual([3, 4]);
    expect(reshape(12, [2, -1, 3]).forma).toEqual([2, 2, 3]);
    expect(reshape(12, [-1]).forma).toEqual([12]);
    expect(reshape(12, [5, 2]).error).toBe('ValueError: cannot reshape array of size 12 into shape (5,2)');
    expect(reshape(12, [5, -1]).error).toBe('ValueError: cannot reshape array of size 12 into shape (5,newaxis)');
    expect(reshape(12, [-1, -1]).error).toBe('ValueError: can only specify one unknown dimension');
  });
  it('escribe las formas como Python', () => {
    expect(textoForma([4])).toBe('(4,)');
    expect(textoForma([2, 3])).toBe('(2, 3)');
    expect(textoForma([])).toBe('()');
  });
});

describe('ndarray de juguete: reducciones con axis', () => {
  it('sum', () => {
    expect(reducir(VENTAS, 'sum', null)).toMatchObject({ forma: [], valores: [224] });
    expect(reducir(VENTAS, 'sum', [0])).toMatchObject({ forma: [4, 3], valores: [32, 8, 13, 33, 13, 10, 31, 6, 16, 39, 13, 10] });
    expect(reducir(VENTAS, 'sum', [1])).toMatchObject({ forma: [2, 3], valores: [50, 24, 31, 85, 16, 18] });
    expect(reducir(VENTAS, 'sum', [2])).toMatchObject({ forma: [2, 4], valores: [25, 28, 23, 29, 28, 28, 30, 33] });
    expect(reducir(VENTAS, 'sum', [0, 1])).toMatchObject({ forma: [3], valores: [135, 40, 49] });
    expect(reducir(VENTAS, 'sum', [1, 2])).toMatchObject({ forma: [2], valores: [105, 119] });
    expect(reducir(VENTAS, 'sum', [0, 2])).toMatchObject({ forma: [4], valores: [53, 56, 53, 62] });
  });
  it('mean y max', () => {
    expect(reducir(VENTAS, 'mean', [1]).valores).toEqual([12.5, 6.0, 7.75, 21.25, 4.0, 4.5]);
    expect(reducir(VENTAS, 'mean', [0, 1]).valores).toEqual([16.875, 5.0, 6.125]);
    expect(reducir(VENTAS, 'max', [2]).valores).toEqual([12, 15, 10, 14, 20, 18, 22, 25]);
  });
  it('argmax da la posición a lo largo del eje, o en el array aplanado sin axis', () => {
    expect(reducir(VENTAS, 'argmax', null).valores).toEqual([21]);
    expect(reducir(VENTAS, 'argmax', [0]).valores).toEqual([1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0]);
    expect(reducir(VENTAS, 'argmax', [1]).valores).toEqual([1, 3, 2, 3, 1, 2]);
    expect(reducir(VENTAS, 'argmax', [2]).valores).toEqual([0, 0, 2, 0, 0, 0, 0, 0]);
    expect(reducir(VENTAS, 'argmax', [1, 2]).error).toBe("TypeError: 'tuple' object cannot be interpreted as an integer");
  });
  it('cada elemento va a su grupo', () => {
    const g = reducir(VENTAS, 'sum', [1]).grupo!;
    // VENTAS[1, 2, 0] (índice plano 18) se suma en el resultado [1, 0] (índice plano 3)
    expect(g[18]).toBe(3);
  });
});

describe('ndarray de juguete: concatenate y stack', () => {
  const a: Arr = { forma: [2, 3], datos: [1, 2, 3, 4, 5, 6] };
  const b: Arr = { forma: [2, 3], datos: [7, 8, 9, 10, 11, 12] };
  it('concatenate', () => {
    expect(concatenar(a, b, 0)).toMatchObject({ forma: [4, 3], valores: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
    expect(concatenar(a, b, 1)).toMatchObject({ forma: [2, 6], valores: [1, 2, 3, 7, 8, 9, 4, 5, 6, 10, 11, 12] });
    expect(concatenar(a, { forma: [1, 3], datos: [7, 8, 9] }, 0)).toMatchObject({ forma: [3, 3] });
    expect(concatenar(a, { forma: [2, 2], datos: [7, 8, 9, 10] }, 1)).toMatchObject({ forma: [2, 5], valores: [1, 2, 3, 7, 8, 4, 5, 6, 9, 10] });
    expect(concatenar(a, { forma: [1, 3], datos: [7, 8, 9] }, 1).error).toBe(
      'ValueError: all the input array dimensions except for the concatenation axis must match exactly, but along dimension 0, the array at index 0 has size 2 and the array at index 1 has size 1',
    );
  });
  it('stack', () => {
    expect(apilar(a, b, 0)).toMatchObject({ forma: [2, 2, 3], valores: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
    expect(apilar(a, b, 1)).toMatchObject({ forma: [2, 2, 3], valores: [1, 2, 3, 7, 8, 9, 4, 5, 6, 10, 11, 12] });
    expect(apilar(a, b, 2)).toMatchObject({ forma: [2, 3, 2], valores: [1, 7, 2, 8, 3, 9, 4, 10, 5, 11, 6, 12] });
    expect(apilar(a, { forma: [2, 2], datos: [7, 8, 9, 10] }, 0).error).toBe('ValueError: all input arrays must have the same shape');
  });
});

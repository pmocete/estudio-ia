import { describe, it, expect } from 'vitest';
import { unirBase } from '../../src/lib/url';

describe('unirBase', () => {
  it('une base y ruta con una sola barra y barra final en páginas', () => {
    expect(unirBase('/estudio-ia', 'saa/progreso/')).toBe('/estudio-ia/saa/progreso/');
    expect(unirBase('/estudio-ia/', '/saa/')).toBe('/estudio-ia/saa/');
    expect(unirBase('/', 'saa/')).toBe('/saa/');
  });
  it('no añade barra final a ficheros', () => {
    expect(unirBase('/estudio-ia', 'datasets/saa/x.csv')).toBe('/estudio-ia/datasets/saa/x.csv');
  });
});

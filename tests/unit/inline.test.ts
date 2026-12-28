import { describe, it, expect } from 'vitest';
import { inlineMd } from '../../src/lib/inline';

describe('inlineMd', () => {
  it('escapa HTML', () => {
    expect(inlineMd('a < b & <script>')).toBe('a &lt; b &amp; &lt;script&gt;');
  });
  it('convierte código, negrita y cursiva', () => {
    expect(inlineMd('usa `fit()` y **no** *transform*')).toBe('usa <code>fit()</code> y <strong>no</strong> <em>transform</em>');
  });
  it('no interpreta marcas dentro del código', () => {
    expect(inlineMd('`a*b*c`')).toBe('<code>a*b*c</code>');
  });
  it('escapa dentro del código', () => {
    expect(inlineMd('`x<1`')).toBe('<code>x&lt;1</code>');
  });
});

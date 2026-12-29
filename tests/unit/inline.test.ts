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

import { inlineMdMath } from '../../src/lib/inline-math';

describe('inlineMdMath', () => {
  it('convierte $...$ con KaTeX y deja el resto como inlineMd', () => {
    const h = inlineMdMath('vale $x^2$ y **no** más');
    expect(h).toContain('class="katex"');
    expect(h).toContain('<strong>no</strong>');
    expect(h).not.toContain('$');
  });
  it('no toma como fórmula un $ dentro de código', () => {
    expect(inlineMdMath('usa `a$b$c` ya')).toBe('usa <code>a$b$c</code> ya');
  });
  it('sin fórmulas da lo mismo que inlineMd', () => {
    expect(inlineMdMath('a < b, cuesta 5 $')).toBe('a &lt; b, cuesta 5 $');
  });
});

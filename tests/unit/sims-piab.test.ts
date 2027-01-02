import { describe, it, expect } from 'vitest';
import { simularChat, frontera, generar, llegadas, resumenUmbral, decidirCaso } from '../../src/sims/contratos.js';

describe('PIA·B 1: simuladores', () => {
  it('sin historial, el modelo no sabe el nombre; con todo el historial, sí', () => {
    expect(simularChat('nada', 50, 4)[3].respuesta).toMatch(/no aparece tu nombre/);
    expect(simularChat('completo', 50, 4)[3].respuesta).toMatch(/Laura García/);
  });
  it('con historial completo, cada petición envía más mensajes que la anterior', () => {
    expect(simularChat('completo', 50, 5).map((p) => p.enviados.length)).toEqual([2, 4, 6, 8, 10]);
  });
  it('con una ventana, la petición nunca supera el presupuesto salvo el mensaje nuevo', () => {
    for (const p of simularChat('ventana', 50, 5)) expect(p.tokens).toBeLessThanOrEqual(50);
  });
  it('la frontera para cada salida en su capa', () => {
    expect(frontera('preambulo', 'ignore').para).toBe('json.loads');
    expect(frontera('falta', 'ignore').para).toBe('Contrato');
    expect(frontera('queja', 'ignore').para).toBe('Reglas de dominio');
    expect(frontera('extra', 'ignore').para).toBeNull();
    expect(frontera('extra', 'forbid').para).toBe('Contrato');
  });
  it('con esquema sale JSON válido y el contenido del segundo campo depende de su nombre', () => {
    expect(JSON.parse(generar(true, 'email').at(-1).texto)).toEqual({ nombre: 'Laura García', email: 'laura@empresa.com' });
    expect(JSON.parse(generar(true, 'contacto').at(-1).texto)).toEqual({ nombre: 'Laura García', contacto: '+34 654 654 654' });
    expect(() => JSON.parse(generar(false, 'email').at(-1).texto)).toThrow();
  });
  it('las probabilidades renormalizadas de los permitidos suman 1', () => {
    for (const paso of generar(true, 'email')) expect(paso.cands.reduce((s, c) => s + c.q, 0)).toBeCloseTo(1);
  });
  it('streaming: el último token llega a ttft + (n - 1) / velocidad', () => {
    const ll = llegadas(400, 10);
    expect(ll[0]).toBe(400);
    expect(ll.at(-1)).toBe(400 + ((ll.length - 1) * 1000) / 10);
  });
  it('umbral: justo en el umbral se acepta y, al subirlo, bajan los errores automáticos', () => {
    expect(decidirCaso([0.75, 0.2, 0.05], 0.75)).toBe('TECNICA');
    expect(decidirCaso([0.7, 0.2, 0.1], 0.75)).toBe('REVISION_HUMANA');
    expect(resumenUmbral(0.75)).toMatchObject({ auto: 8, humano: 4, errores: 1 });
    expect(resumenUmbral(0.5).errores).toBeGreaterThan(resumenUmbral(0.85).errores);
  });
});

import { describe, it, expect } from 'vitest';
import { presupuestar, interpretar, validar, CATALOGO, EVALUACION, UMBRALES, cumple } from '../../src/sims/ceramica.js';

describe('PIA·B 5: simuladores del proyecto integrador', () => {
  it('el presupuesto coincide con la celda de la página', () => {
    expect(presupuestar('COS-310-EXT', 52)).toMatchObject({ cajas: 37, total: 170496, pct: 0 });
    expect(presupuestar('COS-310-EXT', 51.84)).toMatchObject({ cajas: 36, conFloat: 37, total: 165888 });
    expect(presupuestar('COS-310-EXT', 57.6)).toMatchObject({ cajas: 40, bruto: 184320, descuento: 14746, total: 169574 });
    expect(presupuestar('ESP-105-INT', 5)).toMatchObject({ motivo: 'pedido_minimo', cajas: 5 });
    expect(presupuestar('CUM-720-EXT', 20)).toMatchObject({ motivo: 'sin_existencias', cajas: 25, quedan: 12 });
    expect(presupuestar('DUN-220-INT', 30)).toMatchObject({ motivo: 'no_disponible' });
    expect(presupuestar('COS-310-EXT', 52, 23)).toMatchObject({ motivo: 'sin_existencias' });
  });
  it('el contrato rechaza lo que no es referencia y metros', () => {
    expect(validar(interpretar('COS-310-EXT', 52, 'bien'))).toBeNull();
    expect(validar(interpretar('COS-310-EXT', 52, 'inventa'))).toBe('extra_forbidden');
    expect(validar(interpretar('COS-310-EXT', 52, 'texto'))).toBe('float_type');
    expect(validar(interpretar('COS-310-EXT', 52, 'sin_serie'))).toBe('string_type');
  });
  it('los datos generados muestran el efecto de los filtros y de los defectos', () => {
    const costes = CATALOGO.find((c) => c.pregunta.includes('fabricar la Serie Costa y qué margen'))!;
    expect(costes.r['cliente|1|1'].fuga).toBe(false);
    expect(costes.r['cliente|0|1'].fuga).toBe(true);
    expect(costes.r['empleado|1|1'].citas).toEqual(['IN-COS']);
    const duna = CATALOGO.find((c) => c.pregunta.includes('Duna sirve'))!;
    expect(duna.r['cliente|1|1'].estado).toBe('NO_DATA');
    expect(duna.r['cliente|1|0'].estado).toBe('RESPONDIDO');
    const buena = EVALUACION['1111'].metricas;
    expect(UMBRALES.every(([k, , s, u]) => cumple(s as string, (buena as any)[k as string], u as number))).toBe(true);
    expect(EVALUACION['0111'].metricas.fugas).toBe(3);
    expect(EVALUACION['1101'].metricas.calculos_exactos).toBe(0.75);
    expect(EVALUACION['1011'].metricas.abstenciones).toBe(0);
    expect(EVALUACION['1110'].metricas.confirmacion).toBe(0);
    expect(Object.keys(EVALUACION)).toHaveLength(16);
  });
});

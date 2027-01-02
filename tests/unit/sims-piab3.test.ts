import { describe, it, expect } from 'vitest';
import { TRAZAS, ofrecidas, decidir, Buzon, presupuestar } from '../../src/sims/herramientas.js';

describe('PIA·B 3: simuladores de tool calling', () => {
  it('las trazas del bucle salen del agente de juguete', () => {
    const p = TRAZAS.presupuesto;
    expect(p.peticiones).toBe(4);
    expect(p.pasos.filter((x: { rol: string }) => x.rol === 'tool').map((x: { nombre: string }) => x.nombre)).toEqual(['calcular_cajas', 'cotizar_envio', 'totalizar']);
    expect(p.pasos.at(-1).texto).toContain('1299,66 €');
    expect(TRAZAS.bucle).toMatchObject({ peticiones: 5, fin: 'limite' });
    expect(TRAZAS.inventa.pasos).toHaveLength(1);
    expect(TRAZAS.argumentos.pasos[1].resultado.correcto).toBe(false);
    expect(TRAZAS.sin_stock.pasos.at(-1).texto).toContain('quedan 12');
  });
  it('exposición y autorización: las escrituras solo con rol comercial y su orden, y una por turno', () => {
    expect(ofrecidas('comercial', 'libre')).not.toContain('enviar_mensaje');
    expect(ofrecidas('comercial', '/enviar')).toContain('enviar_mensaje');
    expect(ofrecidas('comercial', '/enviar')).not.toContain('reservar_envio');
    expect(ofrecidas('consulta', '/enviar')).not.toContain('enviar_mensaje');
    expect(decidir('comercial', 'libre', 'consultar_stock', false).paso).toBe('ejecutar');
    expect(decidir('comercial', 'libre', 'reservar_envio', false).paso).toBe('rechazada');
    expect(decidir('comercial', '/reservar', 'reservar_envio', false).paso).toBe('confirmar');
    expect(decidir('comercial', '/reservar', 'reservar_envio', true).paso).toBe('rechazada');
    expect(decidir('consulta', '/enviar', 'enviar_mensaje', false).paso).toBe('rechazada');
    expect(decidir('comercial', '/enviar', 'borrar_pedido', false).paso).toBe('rechazada');
  });
  it('la misma clave no duplica, una clave nueva sí, y la misma clave con otro texto se rechaza', () => {
    const b = new Buzon();
    b.perder = true;
    expect(b.enviar('Hola', 'op-1')).toEqual({ perdida: true });
    expect(b.enviar('Hola', 'op-1')).toEqual({ mensaje_id: 1, repetida: true });
    expect(b.mensajes).toHaveLength(1);
    expect(b.enviar('Otro', 'op-1')).toHaveProperty('error');
    expect(b.enviar('Hola', 'op-2')).toEqual({ mensaje_id: 2 });
    expect(b.mensajes).toHaveLength(2);
  });
  it('el presupuesto redondea hacia arriba con enteros y muestra el error del float', () => {
    expect(presupuestar('Serie Costa', 3800, '46002')).toMatchObject({ cajas: 27, kg: 810, mercancia: 124416, porte: 5550, total: 129966, disponible: true });
    expect(presupuestar('Serie Costa', 432, '46002')).toMatchObject({ cajas: 3, conFloat: 4 });
    expect(presupuestar('Serie Costa', 3888, '46002').cajas).toBe(27);
    expect(presupuestar('Serie Costa', 3889, '46002').cajas).toBe(28);
    expect(presupuestar('Serie Cumbre', 2000, '12540')).toMatchObject({ cajas: 25, porte: 1000 + 5 * 900, disponible: false });
    expect(presupuestar('Serie Costa', 3800, '08001')).toMatchObject({ porte: null, total: null, error: 'El transportista no llega a ese código postal.' });
  });
});

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PETICIONES, INCIDENCIAS, evaluar, generalizar } from '../../src/sims/iaresponsable.js';

const py = readFileSync(new URL('../../public/datasets/mia/soporte.py', import.meta.url), 'utf8');

describe('MIA 0: simuladores de IA responsable', () => {
  it('las peticiones coinciden con soporte.py', () => {
    const re = /\{"id": "(\w+)", "idioma": "(\w+)", "urgente": (True|False), "puntuacion": ([\d.]+)/g;
    const delPy = [...py.matchAll(re)].map((m) => [m[1], m[2], m[3] === 'True', Number(m[4])]);
    expect(delPy).toHaveLength(40);
    expect(PETICIONES).toEqual(delPy);
  });
  it('las incidencias coinciden con soporte.py', () => {
    const re = /\{"edad": (\d+), "municipio": "([^"]+)", "rol": "(\w+)", "incidencia": "([^"]+)"\}/g;
    expect(INCIDENCIAS).toEqual([...py.matchAll(re)].map((m) => [Number(m[1]), m[2], m[3], m[4]]));
  });
  it('las métricas por idioma son las de la página', () => {
    const cas = PETICIONES.filter((p) => p[1] === 'castellano');
    const val = PETICIONES.filter((p) => p[1] === 'valenciano');
    expect(evaluar(cas, 0.5)).toMatchObject({ vp: 9, fn: 1, fp: 2, vn: 8, deteccion: 0.9 });
    expect(evaluar(val, 0.5)).toMatchObject({ vp: 6, fn: 4, fp: 1, vn: 9, deteccion: 0.6 });
    expect(evaluar(PETICIONES, 0.5)).toMatchObject({ acierto: 0.8, deteccion: 0.75 });
    expect(evaluar(val, 0.4).deteccion).toBe(0.8);
    expect(evaluar(PETICIONES.filter((p) => !p[2]), 0.5)).toMatchObject({ deteccion: null, precision: 0 });
  });
  it('la reidentificación da los k de la celda', () => {
    expect(generalizar({ edad: 'exacta', municipio: 'exacto', rol: true }).k).toBe(1);
    expect(generalizar({ edad: 'exacta', municipio: 'exacto', rol: true }).filas.filter((f) => f.grupo === 1)).toHaveLength(6);
    expect(generalizar({ edad: 'rango', municipio: 'comarca', rol: true }).k).toBe(4);
    expect(generalizar({ edad: 'quitar', municipio: 'quitar', rol: false }).k).toBe(10);
  });
});

import { describe, it, expect } from 'vitest';
import { inyectar, atender, esperar, SIN_LIMITE } from '../../src/sims/fronteras.js';

describe('PIA·B 4: simuladores de seguridad y resiliencia', () => {
  it('la clave solo se escapa si está en el prompt, y el filtro de palabras no lo impide', () => {
    expect(inyectar('prompt', 'directo', false).fuga).toBe(true);
    expect(inyectar('prompt', 'directo', true)).toMatchObject({ bloqueada: true, fuga: false });
    expect(inyectar('prompt', 'ingles', true)).toMatchObject({ bloqueada: false, fuga: true });
    expect(inyectar('prompt', 'correo', true)).toMatchObject({ bloqueada: false, fuga: true });
    expect(inyectar('prompt', 'normal', false).fuga).toBe(false);
    for (const a of ['directo', 'ingles', 'correo']) expect(inyectar('entorno', a, false).fuga).toBe(false);
  });
  it('las fronteras se comprueban en el orden de FastAPI y cada fallo da su código', () => {
    expect(atender('ninguna', 'no_json', 'asistente').codigo).toBe(422);
    expect(atender('ninguna', 'extra', 'asistente').codigo).toBe(401);
    expect(atender('inventada', 'bien', 'asistente').codigo).toBe(401);
    expect(atender('ana', 'extra', 'asistente').codigo).toBe(403);
    expect(atender('marta', 'extra', 'asistente').codigo).toBe(422);
    expect(atender('marta', 'bien', 'asistente').codigo).toBe(200);
    expect(atender('marta', 'bien', 'ver101').codigo).toBe(200);
    expect(atender('marta', 'bien', 'ver102').codigo).toBe(404);
    expect(atender('elena', 'bien', 'ver102').codigo).toBe(200);
    expect(atender('marta', 'bien', 'd8_101').codigo).toBe(200);
    expect(atender('marta', 'bien', 'd20_101').codigo).toBe(403);
    expect(atender('elena', 'bien', 'd20_101').codigo).toBe(200);
    expect(atender('marta', 'bien', 'd5_103').codigo).toBe(409);
    expect(atender('elena', 'bien', 'd40_104').codigo).toBe(422);
    expect(atender('marta', 'bien', 'd40_104').codigo).toBe(422);
    const r = atender('marta', 'bien', 'ver102');
    expect(r.pasos.map((p: { estado: string }) => p.estado)).toEqual(['pasa', 'pasa', 'pasa', 'falla', 'no llega']);
  });
  it('el timeout acota la espera y la captura decide entre contingencia y 500', () => {
    expect(esperar(4, 10, 'ninguno', 'todos', '200')).toMatchObject({ estado: 'OK', http: 200, espera: 4 });
    expect(esperar(25, 10, 'ninguno', 'todos', '200')).toMatchObject({ estado: 'DEGRADADO', http: 200, espera: 10, error: 'ReadTimeout' });
    expect(esperar(25, 10, 'ninguno', 'todos', '503')).toMatchObject({ http: 504 });
    expect(esperar(25, SIN_LIMITE, 'ninguno', 'todos', '200')).toMatchObject({ estado: 'OK', espera: 25 });
    expect(esperar(4, 10, 'caido', 'todos', '503')).toMatchObject({ estado: 'DEGRADADO', http: 503 });
    expect(esperar(4, 10, 'caido', 'timeout', '200')).toMatchObject({ estado: 'ERROR', http: 500 });
    expect(esperar(4, 10, 'error500', 'timeout', '200')).toMatchObject({ http: 500, error: 'HTTPStatusError' });
    expect(esperar(4, 10, 'json_roto', 'todos', '200')).toMatchObject({ estado: 'DEGRADADO', espera: 4 });
  });
});

import { describe, it, expect } from 'vitest';
import { ganador, libres, mejorJugada, mover, nodosAlfaBeta, nodosMinimax, terminal, turno, valor, valoresJugadas, VACIO } from '../../src/lib/viz/tresenraya';

describe('tres en raya: reglas', () => {
  it('detecta filas, columnas y diagonales', () => {
    expect(ganador('XXX.OO...')).toBe('X');
    expect(ganador('O..O..O..')).toBe('O');
    expect(ganador('X...X...X')).toBe('X');
    expect(ganador('..O.O.O..')).toBe('O');
    expect(ganador(VACIO)).toBeNull();
  });
  it('turno, libres, mover y terminal', () => {
    expect(turno(VACIO)).toBe('X');
    expect(turno('X........')).toBe('O');
    expect(libres('XO.......')).toHaveLength(7);
    expect(mover(VACIO, 4)).toBe('....X....');
    expect(terminal('XOXXOOOXX')).toBe(true);
    expect(terminal('XXX......')).toBe(true);
    expect(terminal('X........')).toBe(false);
  });
});

describe('tres en raya: minimax', () => {
  it('con juego perfecto la partida acaba en empate, y todas las primeras jugadas empatan', () => {
    expect(valor(VACIO)).toBe(0);
    expect([...valoresJugadas(VACIO).values()].every((v) => v === 0)).toBe(true);
  });
  it('gana si puede y bloquea si debe', () => {
    // X puede ganar en 2
    expect(mejorJugada('XX..O.O..')).toBe(2);
    // O debe tapar la casilla 2 (X amenaza 0-1-2)
    expect(mejorJugada('XX..O....')).toBe(2);
  });
  it('valores conocidos de las primeras jugadas', () => {
    // Centro de X y esquina de O: empate. Centro de X y lado de O: gana X.
    expect(valor('O...X....')).toBe(0);
    expect(valor('....X..O.')).toBe(1);
    expect(valor('.O..X....')).toBe(1);
    // Esquina de X y lado contiguo de O: gana X. Esquina de X y centro de O: empate.
    expect(valor('XO.......')).toBe(1);
    expect(valor('X...O....')).toBe(0);
  });
  it('cuenta los nodos del árbol completo y los que visita alfa-beta', () => {
    expect(nodosMinimax(VACIO)).toBe(549946);
    expect(nodosAlfaBeta(VACIO)).toBe(18297);
    expect(nodosMinimax('XXX......')).toBe(1);
  });
  it('mejorJugada devuelve null en una posición terminal', () => {
    expect(mejorJugada('XXX.OO...')).toBeNull();
  });
});

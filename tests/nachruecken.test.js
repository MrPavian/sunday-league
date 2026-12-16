// #19 Angriffsordnung (ai/decide.js CATCH_UP, CARRY_WAIT; docs/FIS-2.0-45-ANGRIFF-2.md): gemessen ohne Wirkung auf dem Großfeld, beide aus.
import { describe, expect, it } from 'vitest';
import { CARRY_WAIT, CATCH_UP } from '../src/sim/ai/decide.js';

describe('Nachrücken im Ballbesitz', () => {
  it('Schalter sind aus', () => {
    expect(CATCH_UP.on).toBe(false);
    expect(CARRY_WAIT.on).toBe(false);
  });
});

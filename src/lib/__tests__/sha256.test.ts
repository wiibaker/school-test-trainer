import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { sha256Hex } from '../sha256';

describe('sha256Hex', () => {
  it('matches Node crypto SHA-256 for standard PIN and UTF-8 inputs', () => {
    const inputs = ['', '1234', '0000', '987654', 'Maantieto: päiväntasaaja 0°'];
    for (const input of inputs) {
      const expected = createHash('sha256').update(input).digest('hex');
      expect(sha256Hex(input)).toBe(expected);
    }
  });
});

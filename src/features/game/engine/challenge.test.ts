import { describe, expect, it } from 'vitest';
import { decodeChallenge, encodeChallenge, normalizeSeed, resolveChallenge } from './challenge';
import { createRandomSeed } from './random';

describe('seeded challenges', () => {
  it('round-trips settings without browser base64 helpers', () => {
    const settings = { version: 1 as const, seed: 'maple-sun-42', hardMode: true };
    expect(decodeChallenge(encodeChallenge(settings))).toEqual(settings);
  });

  it('creates valid, distinct random seeds without changing an existing seed', () => {
    const seeds = new Set(Array.from({ length: 100 }, () => createRandomSeed()));
    expect(seeds.size).toBe(100);
    for (const seed of seeds) expect(normalizeSeed(seed)).toBe(seed);
  });

  it('reproduces the same answer for the same seed', () => {
    const settings = { version: 1 as const, seed: 'maple-sun-42', hardMode: false };
    expect(resolveChallenge(settings).answer).toBe(resolveChallenge(settings).answer);
  });

  it('rejects malformed or oversized payloads', () => {
    expect(decodeChallenge('not!valid')).toBeNull();
    expect(decodeChallenge('A'.repeat(200))).toBeNull();
    expect(decodeChallenge(encodeChallenge({ version: 2 as unknown as 1, seed: 'abcd', hardMode: false }))).toBeNull();
  });

  it('validates seed shape', () => {
    expect(normalizeSeed('  maple-sun_42  ')).toBe('maple-sun_42');
    expect(normalizeSeed('abc')).toBeNull();
    expect(normalizeSeed('has spaces')).toBeNull();
  });

  it('never places the answer in the challenge payload', () => {
    const settings = { version: 1 as const, seed: 'maple-sun-42', hardMode: false };
    const { answer } = resolveChallenge(settings);
    const payload = encodeChallenge(settings);
    expect(payload).not.toContain(answer);
    expect(decodeChallenge(payload)).toEqual(settings);
  });
});

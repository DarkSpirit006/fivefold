import { ANSWER_WORDS } from './practice';
import { seededIndex } from './random';

export const CHALLENGE_VERSION = 1;
export const CHALLENGE_PARAM = 'challenge';
const SEED_PATTERN = /^[A-Za-z0-9_-]{4,64}$/;

export interface ChallengeSettings {
  version: 1;
  seed: string;
  hardMode: boolean;
}

export interface ChallengeTarget {
  answer: string;
  settings: ChallengeSettings;
}

export function normalizeSeed(seed: string): string | null {
  const trimmed = seed.trim();
  return SEED_PATTERN.test(trimmed) ? trimmed : null;
}

const base64Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function encodeChallenge(settings: ChallengeSettings): string {
  // Keep this engine independent of browser base64 helpers.
  const json = JSON.stringify(settings);
  let output = '';
  for (let index = 0; index < json.length; index += 3) {
    const a = json.charCodeAt(index);
    const b = index + 1 < json.length ? json.charCodeAt(index + 1) : 0;
    const c = index + 2 < json.length ? json.charCodeAt(index + 2) : 0;
    output += base64Alphabet[a >> 2];
    output += base64Alphabet[((a & 3) << 4) | (b >> 4)];
    output += index + 1 < json.length ? base64Alphabet[((b & 15) << 2) | (c >> 6)] : '';
    output += index + 2 < json.length ? base64Alphabet[c & 63] : '';
  }
  return output;
}

function decodeBase64(value: string): string | null {
  let binary = '';
  for (let index = 0; index < value.length; index += 4) {
    const a = base64Alphabet.indexOf(value[index]!);
    const b = base64Alphabet.indexOf(value[index + 1] ?? 'A');
    const c = base64Alphabet.indexOf(value[index + 2] ?? 'A');
    const d = base64Alphabet.indexOf(value[index + 3] ?? 'A');
    if (a < 0 || b < 0 || c < 0 || d < 0) return null;
    binary += String.fromCharCode((a << 2) | (b >> 4));
    if (index + 2 < value.length) binary += String.fromCharCode(((b & 15) << 4) | (c >> 2));
    if (index + 3 < value.length) binary += String.fromCharCode(((c & 3) << 6) | d);
  }
  return binary;
}

function parseChallengeSettings(value: unknown): ChallengeSettings | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  if (data.version !== CHALLENGE_VERSION || typeof data.seed !== 'string' || typeof data.hardMode !== 'boolean') {
    return null;
  }
  const seed = normalizeSeed(data.seed);
  return seed ? { version: CHALLENGE_VERSION, seed, hardMode: data.hardMode } : null;
}

export function decodeChallenge(value: string): ChallengeSettings | null {
  if (value.length > 160 || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const binary = decodeBase64(value);
    return binary === null ? null : parseChallengeSettings(JSON.parse(binary));
  } catch {
    return null;
  }
}

export function resolveChallenge(settings: ChallengeSettings): ChallengeTarget {
  const normalized = normalizeSeed(settings.seed);
  if (!normalized || settings.version !== CHALLENGE_VERSION) throw new Error('Invalid challenge settings.');
  const answer = ANSWER_WORDS[seededIndex(normalized, ANSWER_WORDS.length, 'fivefold:challenge:v1')]!;
  return { answer, settings: { ...settings, seed: normalized } };
}

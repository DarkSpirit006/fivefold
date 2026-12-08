import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const schedulePath = resolve(root, 'src/data/daily-schedule.json');
const version = 'v1';
const startDate = '2025-01-01';
const endDate = '2040-12-31';
const puzzleEpoch = '2025-01-01';
const seedPhrase = 'fivefold:daily-schedule:v1:2025-01-01';
const answers: string[] = JSON.parse(readFileSync(resolve(root, 'src/data/words/answers.json'), 'utf8'));

function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let value = seed;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function utcDayNumber(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00.000Z`) / 86_400_000);
}

const random = mulberry32(fnv1a(seedPhrase));
const shuffled = [...answers];
for (let i = shuffled.length - 1; i > 0; i -= 1) {
  const j = Math.floor(random() * (i + 1));
  [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
}

const dayCount = utcDayNumber(endDate) - utcDayNumber(startDate) + 1;
const words = Array.from({ length: dayCount }, (_, index) => shuffled[index % shuffled.length]);
const schedule = { version, startDate, endDate, puzzleEpoch, words };
const content = `${JSON.stringify(schedule)}\n`;
const checksum = createHash('sha256').update(content).digest('hex');

if (process.argv.includes('--verify')) {
  const actual = readFileSync(schedulePath, 'utf8');
  if (actual !== content) throw new Error('Daily schedule is stale. Run npm run schedule:build.');
  console.log(`Daily schedule verified: ${version}, ${dayCount} puzzles, SHA-256 ${checksum.slice(0, 12)}….`);
} else {
  mkdirSync(dirname(schedulePath), { recursive: true });
  writeFileSync(schedulePath, content);
  console.log(`Daily schedule built: ${version}, ${dayCount} puzzles, SHA-256 ${checksum.slice(0, 12)}….`);
  console.log(`Schedule covers ${startDate} through ${endDate}; later dates cycle this immutable schedule.`);
}

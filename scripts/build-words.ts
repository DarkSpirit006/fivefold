import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const vendor = (name: string) => resolve(root, 'scripts/vendor', name);

const sources = {
  'english-words.10.txt': 'f19988ecdb0280ab63340e5c5e155a814ab3d0f225ae60f5cb9e000252283b0b',
  'english-words.20.txt': '618998fff18fb9e143a5bab49e669ec48c023758f0db476d6b64ec06994ba71e',
  'english-words.35.txt': 'f36ace33ff09bd5eda5f3ccbcc9971c1b6a8887fa62f5ad7f93e3c220d871388',
  'american-words.10.txt': '6ed66394d8b46ed12feac7aad989dfc4620c4f2051316ab774560aae71140994',
  'american-words.20.txt': 'a7ae730cd5f2ee11b584c163bf0750cc7659e336c3a04da1a8a2e9c44b604b9e',
  'american-words.35.txt': 'c999d002cfe31a2c3d9726eee1b87697402bb71cc831a2c63d064403c6a3a7fb',
  'enable1.txt': '3f16130220645692ed49c7134e24a18504c2ca55b3c012f7290e3e77c63b1a89',
  'en_50k.txt': '5351ff405b1126ef555791dd4d9798a48e3e9a501a9fc481a9da957752cfb458',
} as const;

function sha256(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}

function readVerified(name: keyof typeof sources): string {
  const value = readFileSync(vendor(name));
  const actual = sha256(value);
  if (actual !== sources[name]) {
    throw new Error(`Source checksum mismatch for ${name}: expected ${sources[name]}, got ${actual}`);
  }
  return value.toString('latin1');
}

function fiveLetterWords(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((word) => word.trim())
    .filter((word) => /^[a-z]{5}$/.test(word));
}

function uniqueSorted(words: Iterable<string>): string[] {
  return [...new Set(words)].sort((a, b) => a.localeCompare(b, 'en'));
}

const scowl = uniqueSorted(
  ['english', 'american'].flatMap((kind) =>
    [10, 20, 35].flatMap((size) => fiveLetterWords(readVerified(`${kind}-words.${size}.txt` as keyof typeof sources))),
  ),
);
const enable = uniqueSorted(fiveLetterWords(readVerified('enable1.txt')));
const accepted = uniqueSorted([...scowl, ...enable]);

const frequencyOrder = readVerified('en_50k.txt')
  .split(/\r?\n/)
  .map((line) => line.split(' ')[0] ?? '')
  .filter((word) => /^[a-z]{5}$/.test(word));
const frequencyRank = new Map(frequencyOrder.map((word, index) => [word, index]));
const exclusions = new Set(
  readFileSync(resolve(root, 'scripts/answer-exclusions.txt'), 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#')),
);

// Start with words that are both in SCOWL's smaller lists and in the top 50k
// OpenSubtitles frequency list. Take a generous pool, then apply the explicit
// editorial exclusions above. The schedule is generated separately and frozen.
const rankedCandidates = scowl
  .filter((word) => frequencyRank.has(word))
  .sort((a, b) => (frequencyRank.get(a)! - frequencyRank.get(b)!) || a.localeCompare(b, 'en'));
const answerPool = rankedCandidates.slice(0, 1800).filter((word) => !exclusions.has(word));
const answers = uniqueSorted(answerPool);

if (answers.length < 1500 || answers.length > 2500) {
  throw new Error(`Answer count ${answers.length} is outside the 1,500–2,500 target. Review the exclusions.`);
}
if (accepted.length < 8000 || accepted.length > 12000) {
  throw new Error(`Accepted count ${accepted.length} is outside the 8,000–12,000 target.`);
}
if (answers.some((word) => !accepted.includes(word))) {
  throw new Error('Every answer must also be an accepted guess.');
}

const answersText = `${answers.join('\n')}\n`;
const acceptedText = `${accepted.join('\n')}\n`;
const metadata = {
  schemaVersion: 1,
  answerCount: answers.length,
  acceptedCount: accepted.length,
  answerPoolSize: rankedCandidates.length,
  editorialExclusionCount: exclusions.size,
  answersSha256: sha256(answersText),
  acceptedSha256: sha256(acceptedText),
  sources: {
    scowl: {
      version: '2020.12.07',
      repository: 'https://github.com/deepin-community/scowl',
      commit: '3eaac49325afdd27b7092c8700708ad47a275218',
      files: ['english-words.10.txt', 'english-words.20.txt', 'english-words.35.txt', 'american-words.10.txt', 'american-words.20.txt', 'american-words.35.txt'],
      license: 'SCOWL permissive notice; see THIRD_PARTY_NOTICES.md',
    },
    enable: {
      repository: 'https://github.com/dolph/dictionary',
      commit: '233d25a56b9ac8bef906916ccf091a976995cce0',
      file: 'enable1.txt',
      license: 'Public domain; compiled by Mendel Cooper and Alan Beale',
    },
    frequency: {
      repository: 'https://github.com/hermitdave/FrequencyWords',
      commit: '525f9b560de45753a5ea01069454e72e9aa541c6',
      file: 'content/2018/en/en_50k.txt',
      corpus: 'OpenSubtitles 2018',
      license: 'CC BY-SA 4.0 for content; MIT for generator code',
    },
  },
  answerDataLicense: 'CC BY-SA 4.0 (adapted from SCOWL and FrequencyWords)',
};

const outputs = new Map<string, string>([
  [resolve(root, 'src/data/words/answers.json'), `${JSON.stringify(answers, null, 2)}\n`],
  [resolve(root, 'public/words/accepted.txt'), acceptedText],
  [resolve(root, 'src/data/words/metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`],
]);

if (process.argv.includes('--verify')) {
  for (const [path, expected] of outputs) {
    const actual = readFileSync(path, 'utf8');
    if (actual !== expected) throw new Error(`Generated file is stale: ${path}. Run npm run vocab:build.`);
  }
  console.log(`Vocabulary verified: ${answers.length} answers, ${accepted.length} accepted guesses.`);
} else {
  for (const [path, content] of outputs) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  console.log(`Vocabulary built: ${answers.length} answers, ${accepted.length} accepted guesses.`);
  console.log(`Answer pool: ${rankedCandidates.length}; explicit exclusions applied: ${exclusions.size}.`);
}

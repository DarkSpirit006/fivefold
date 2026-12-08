# Third-party notices

Fivefold application code is licensed under the MIT License in `LICENSE`. The
data and fonts below retain their own licences.

## SCOWL 2020.12.07

- Project: Spell Checking Oriented Word Lists (SCOWL), version 2020.12.07.
- Source: <https://github.com/deepin-community/scowl>
- Pinned commit: `3eaac49325afdd27b7092c8700708ad47a275218`
- Files used: `final/english-words.{10,20,35}.txt` and
  `final/american-words.{10,20,35}.txt`.
- Licence: permissive SCOWL notice. The complete upstream copyright, permission,
  warranty, and source-credit notice is preserved in
  [`licenses/SCOWL-COPYRIGHT.txt`](licenses/SCOWL-COPYRIGHT.txt) and in
  `scripts/vendor/SCOWL-COPYRIGHT.txt`.

The source files are vendored so vocabulary generation is reproducible without
network access. `scripts/build-words.ts` verifies their SHA-256 checksums before
building.

## ENABLE word list

- List: ENABLE (Enhanced North American Benchmark LExicon), `enable1.txt`.
- Source mirror: <https://github.com/dolph/dictionary>
- Pinned commit: `233d25a56b9ac8bef906916ccf091a976995cce0`
- Originators: Mendel Cooper and Alan Beale, among others.
- Licence: public domain. The preserved SCOWL copyright file reproduces the
  upstream release statement: “The ENABLE master word list, WORD.LST, is
  herewith formally released into the Public Domain.” Source and originator
  credit is provided here as requested in that statement.
- SHA-256: `3f16130220645692ed49c7134e24a18504c2ca55b3c012f7290e3e77c63b1a89`.

## FrequencyWords / OpenSubtitles 2018

- Project: FrequencyWords.
- Source: <https://github.com/hermitdave/FrequencyWords>
- Pinned commit: `525f9b560de45753a5ea01069454e72e9aa541c6`
- File: `content/2018/en/en_50k.txt`.
- Corpus: OpenSubtitles 2018, distributed through OPUS.
- Content licence: Creative Commons Attribution-ShareAlike 4.0 International
  (<https://creativecommons.org/licenses/by-sa/4.0/>).
- Generator code licence: MIT; the upstream MIT notice is preserved in
  [`licenses/FrequencyWords-LICENSE.txt`](licenses/FrequencyWords-LICENSE.txt).

Fivefold uses this file only to rank and select common answer candidates from
SCOWL. The adapted answer dataset is distributed under CC BY-SA 4.0; see
[`DATA_LICENSE.md`](DATA_LICENSE.md). No FrequencyWords content is used as the
accepted-guess authority.

## Fonts

Both fonts are bundled locally; the game makes no remote font requests.

- **DM Sans Variable** — Copyright 2014 The DM Sans Project Authors.
  SIL Open Font License 1.1. Full notice:
  [`licenses/DM-Sans-OFL.txt`](licenses/DM-Sans-OFL.txt).
- **Newsreader Variable** — Copyright 2020 The Newsreader Project Authors.
  SIL Open Font License 1.1. Full notice:
  [`licenses/Newsreader-OFL.txt`](licenses/Newsreader-OFL.txt).

Font packages are installed from `@fontsource-variable/dm-sans` and
`@fontsource-variable/newsreader`.

## Icons and interface

The Fivefold mark, app icons, interface styling, and sound synthesis are original
to this project. Lucide React supplies interface icons under the ISC licence;
its licence is included with the installed package.

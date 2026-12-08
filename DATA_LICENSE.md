# Vocabulary data licence

## Answer dataset

`src/data/words/answers.json` and the derived `src/data/daily-schedule.json`
are adapted from:

1. SCOWL 2020.12.07, under its permissive notice; and
2. FrequencyWords `content/2018/en/en_50k.txt`, under Creative Commons
   Attribution-ShareAlike 4.0 International.

The adapted answer dataset is licensed under **Creative Commons
Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)**.

You may copy, redistribute, and adapt it provided that you:

- give appropriate credit to Fivefold, SCOWL, and FrequencyWords/OpenSubtitles;
- link to the CC BY-SA 4.0 licence;
- indicate if changes were made; and
- distribute adaptations under the same licence.

Full upstream notices are in `THIRD_PARTY_NOTICES.md` and `licenses/`.

Changes made by Fivefold include five-letter filtering, American-spelling
filtering, frequency ranking, editorial exclusions, alphabetisation, and
conversion into a fixed daily schedule. The answer list is editorially filtered,
not claimed to be individually hand-reviewed word by word.

## Accepted-guess dataset

`public/words/accepted.txt` is a filtered union of SCOWL 2020.12.07 and the
public-domain ENABLE list. SCOWL's permissive notice and ENABLE's public-domain
status are documented in `THIRD_PARTY_NOTICES.md`.

## Regeneration

Run:

```sh
npm run vocab:build
npm run schedule:build
npm run vocab:verify
npm run schedule:verify
```

The daily schedule is a frozen release artifact. Regenerating vocabulary does
not automatically rewrite it. If a future schedule is intentionally versioned,
keep the old schedule available for existing saved games and historical dates.

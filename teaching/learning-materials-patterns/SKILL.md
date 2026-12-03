---
name: learning-materials-patterns
description: "Use when designing or adapting glossed texts, read-and-listen lessons, daily calendars, song practice or video explainers."
---

# Learning materials patterns

Advent here means the Advent calendar engine and the two day-by-day countdowns built with it for 2026.

For research comparison of answers or versions, use synoptic-text.

## Pick a pattern

1. State what the learner needs to do. Use the [family guide](references/families.md) and filter the [offline gallery](assets/gallery/index.html) by use case, family or status. To filter [patterns.json](references/patterns.json), use `statusKind`: `approved`, `rejected`, `unreviewed` or `in-use`. Read the `status` note for the scope of the decision.
2. Check the required data against a real sample. For audio, check which recording each cue belongs to.
3. Use the Online Reader Framework for publication navigation, reading preferences and playback. [Online Reader Framework](https://github.com/techczech/onlinereaderframework)
4. Use the Above the Line skill for a worked example of annotating glossed text and rendering it as offline HTML.

## Record the decision

- Use `id`, `family`, `title`, `problem`, `whenToUse` (`cases` and `guidance`), `dataNeeded`, `decision` and `why`.
- Use `quotes` for the author's exact words and date when available (`text` and `date`). Mark paraphrases as such. Record what version and scope the author approved.
- Set `statusKind` and add the `status` note. Use `liveExample` and `code` for public links (`label` and `url`), and `related` for related card IDs or published skills supported by the gallery. Keep restricted material out of the public repository.

## Replicate it

1. Start from one real reading unit or calendar day. Keep its source wording and stable ID. Supply the inputs listed on the chosen card.
2. Open the live example and inspect the named public implementation where available. Test the behaviour with the current material. For a bilingual reader, align by meaning pair and verify each track on its own clock. See [parallel bilingual text](assets/gallery/index.html#parallel-text) and [audio-driven sentence highlight](assets/gallery/index.html#sentence-sync).
3. Check the result on a narrow screen and with the keyboard. Exercise any promised offline path or hosted media from the address the learner will use.

Edit the cards in `references/patterns.json`. Rebuild the gallery with `python3 scripts/build_gallery.py` from this skill's folder.

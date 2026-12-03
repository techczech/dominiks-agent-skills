---
name: synoptic-text
description: Use when readers need to compare answers, versions or passages, or see a text alongside translations, definitions, related answers, annotations or audio they would otherwise have to look up.
---

# Synoptic text

Put the text and the information needed to read, compare or check it in the same view. Ask what the reader would otherwise look up and which item they need it beside. Start with a few real units or clearly labelled invented examples.

## Choose the view by the reader's question

| Reader's task | Layout and join |
| --- | --- |
| Compare groups' answers to one question | Filter to that question, then give each group a labelled column with its count. Keep each answer's own ID. Let the columns read independently. |
| Read one item in context | Show the item with its translation, metadata, definition, neighbouring text or the person's other answers. Put essentials inline and make longer context available at the point of use. |
| Follow one person across all questions | Join by stable person ID. Show all permitted answers in questionnaire order, with question labels and source IDs. Distinguish unanswered questions from unavailable data. |
| Compare versions of a text | Align original, translation, back-translation, editions or transcript and audio by meaningful units. Offer a focus view that shows the selected unit or pair at reading size. |

Combine views when they serve the same task. Let a reader open an answer in context from a group column and return to the same position.

For learner-facing parallel bilingual text and audio-driven sentence highlighting, see [learning-materials-patterns](../../teaching/learning-materials-patterns/SKILL.md).

## Build one comparison end to end

1. **Choose units and keys.** Use a question with its options, a survey answer, a sentence, a turn or a passage. Preserve exact source wording and stable IDs. Separate the display row or alignment ID from source and version IDs. Join on keys and check counts, duplicates, missing values and one-to-many matches before rendering.
2. **Choose what to emphasise.** Use word or character diffs for edits and shared-wording highlights for overlap. Label the difference between literal overlap and semantic alignment. Provide a way to hide highlights or columns without losing alignment, notes or position. Keep headings and source labels when columns stack.
3. **Bring context to the text.** Use inline labels, disclosures or a keyboard-accessible detail panel. For corpus hits, use a keyword-in-context view with document references and a way back to the full passage. Show the window and counting rules with collocates.
4. **Fit the delivery.** Use a standalone HTML file for a portable review with modest data. For audio, drive sentence highlights from the active track's time and share the passage ID across tracks. For an iframe, offer an embed mode such as `?embed=1` and test it in the actual host.
5. **Close the return loop.** Key notes, ratings and comments to the dataset revision, unit and, where relevant, version. Let the reader export JSON to paste or upload to the agent. When direct disk saves are needed, serve the checker and a fixed save route from a small loopback server. Verify a returned note by reading it back against its source ID.

Read [view patterns](references/view-patterns.md) for alignment, highlighting, audio, embedding and blinded workbooks. Read [feedback return](references/feedback-return.md) when collecting notes, scores or comments. Open [the standalone template](assets/synoptic-template.html) for a minimal comparison with column controls, focus and note export.

## Check the view

- Trace a displayed record in each group or version back to the source. Check a missing item, a one-to-many join and one case where the wording changes.
- Navigate and toggle columns with the keyboard at a narrow width. Keep a readable path from a focused item back to the comparison.
- When audio is present, seek and switch tracks. Confirm the active sentence follows the actual audio position and stays attached to the right text.
- Open the offline deliverable from disk. Verify that permitted data is all it contains and that essential actions work with no network.

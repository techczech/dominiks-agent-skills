# View patterns

## Keys and alignment

Keep source records and their revisions separate from the view. Store an explicit alignment map such as this invented example:

```json
{
  "row_id": "section-02",
  "members": {
    "source": ["original:p02"],
    "revision": ["revision:p03", "revision:p04"],
    "back_translation": []
  },
  "alignment_status": "checked"
}
```

Choose an alignment spine, such as question IDs, canonical passage references or transcript turns. Allow one-to-many, many-to-one and unmatched units. Flag uncertain matches for review. Keep the full source and version label visible or one action away. For independent groups, preserve each answer's own ID and show counts for the visible filter. Row positions across groups carry no pairing.

Use scoped person IDs to retrieve other answers. Preserve the difference between missing, excluded and explicitly blank. Check that every shown metadata field is permitted for that audience. Keep translators' text and author-provided text distinguishable. Identify the language from the actual text when language metadata is unreliable.

## What to highlight

- **Diff** — select a baseline, align corresponding passages, then show additions and deletions. Preserve punctuation and whitespace where they matter. Add labels or styles beyond colour.
- **Shared wording** — highlight literal shared words or phrases. State any case-folding, punctuation removal or tokenisation. Preserve the original display. Review awkward repeated-token matches and cross-language results separately.
- **Key word in context (KWIC)** — show left context, the match and right context in separate cells. Keep the document and offset or unit ID. Offer an expanded source passage. Sort by adjacent words when looking for recurrent patterns.
- **Collocates** — make the window, boundaries, overlap/counting policy and query form visible. Link counts or association measures back to matching passages. Use exact or mechanical queries to locate examples and read those examples for interpretation.
- **Inline annotations** — show a selected span with its code, gloss or definition at the point of use. Allow overlapping annotations to be inspected together. Keep headings, original wording and the full source accessible.

## Audio, focus and embedding

Store cue records keyed by track and sentence ID with start and end times in seconds. Use a separate mapping from sentence IDs to aligned passage IDs across languages or editions. Update the active cue from the media element on playback, seek and track change. Clear the highlight in cue gaps. Treat automatically generated timings as provisional until checked. When switching tracks, seek to the mapped sentence on the new track or show that the counterpart is unavailable.

Keep play, pause, seek and navigation in focus view. Make automatic following optional so readers can inspect earlier text during playback. Retain a readable transcript when audio is unavailable.

In embed mode, remove duplicate page chrome while keeping essential navigation, headings and media controls. Give the iframe a descriptive title. If iframe resizing uses messages, check both sender origin and source window, send to a specific origin, and keep messages limited to the resize contract. Test framing rules and media playback in the actual host.

For a downloadable single HTML reader, inline the selected document's assets and permitted media and test offline. Separate the shareable reader from notes, answers and hidden comparison metadata. For larger media, offer a hosted version with on-demand loading and state which assets the standalone file contains.

## Review workbooks

Put the source question or passage above distinct comparison arms. Provide anchored score labels, per-unit comments and an optional phrase-level note. Export by package revision, unit ID and arm label. When blinding is required, keep the label-to-source mapping in a separate private file. Check filenames, HTML source, embedded data, links and exports for clues. Keep prompt review in a separate working view with rubric text, exact visible inputs, settings and expected output. That view lets a collaborator identify which judgement came from which prompt and item.

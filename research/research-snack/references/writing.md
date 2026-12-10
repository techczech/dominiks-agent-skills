# Writing the snack: the deep unslop process

Required for every snack draft and every substantial revision, before the author sees the preview (Dominik, 8 December 2026). A snack that passes its data checks can still fail as writing. The author reads the page after he has forgotten the details; if he cannot follow it cold, nobody else can.

The failure this process exists to stop, from the Palladium pair of December 2026: a page assembled from a facts brief and rebuilt by accretion. Terms used hundreds of lines before they were explained; a summary made of dataset names; sections that read their tables back without saying what the thing is or why it is there; six repetitions that an article's figures were not checked, when the snack was about something else; a message ("each halving costs a steady price") that the author had to work out was misleading. Dominik's words: "this is just dense slop".

## The steps

1. **Narrative plan before prose.** Write it to the working folder: purpose, reader, the author's confirmed position in his words, and for each section what the reader knows on arrival, what it teaches and why it comes there. The reader is educated and curious, not a specialist in the field.
2. **A writer who is not the builder.** Use `dominik-writer` (Opus for a snack whose argument needs judgement). The writer gets the plan, the facts brief, the current page and the data package, and loads `expository-writing` and `unslop` itself. The writer may drop numbers and may not add or change any.
3. **An independent critic from another model family** (Gemini Neon, or another seat from `agent-roles`). It loads `expository-writing`, `unslop` (with `references/independent-critic.md`) and `cohesion-review`, and writes a findings file with:
   - a reader-knowledge map, section by section;
   - every forward reference (a term, dataset, number or name used before it is explained), with line numbers;
   - the importance order, and whether the first screen gives the point;
   - a proposed outline;
   - sentence-level findings.
   Run it on the first draft and again on the revision.
   The critic only suggests (Dominik, 10 December 2026): never let a GPT or Sol critic be the last reviewer or rewrite the page. A Claude writer takes its substantive findings and drops nitpicks.
4. **A cold-reader say-back** (`cold-reader-copy`, steps 5 and 6) on the rendered preview: a fresh model says back what the page claims and how it knows. The page passes when the say-back matches the author's thesis and nothing is quoted as not understood.
5. **Show the author** only then (rule 16), with a plain account of what changed.

## Rules the writer and critic apply

- **Lead with what was checked, then the verdict.** When the snack checks our own earlier work, open with the assumption, what the first analysis gave, then the verdict. Never put process talk on the page (who asked, what was or wasn't published, internal scoping): it makes no sense out of context.
- **Nothing named before it is explained.** The first mention of any dataset, benchmark, unit or acronym carries a plain one-clause definition. The verdict, summary and "In short" use only words a cold reader already knows, with one concrete number each.
- **Every section: point, then what, why and what it shows, then evidence.** Open with the section's point in one sentence. Say in prose what the thing is, why it is on the page and what it shows. Only then give the tables and charts. Prose never reads a table back; a table that only repeats the prose goes.
- **The hook is a hook.** When the snack develops the author's response to a claim rather than checking the claim's numbers, the claim gets two or three sentences. Do not source-trace or disclaim figures the snack does not use (house rule 2 applies to the number being checked, not to everything the source says).
- **Caveats only where they change the conclusion.** Provenance detail ("page not opened", "abstract only", second-hand chains) goes in Data and method, not the argument. Links stay with the claims.
- **Re-plan after a rebuild.** When the argument changes, redo the narrative plan for the whole page. Do not bolt new sections onto the old frame.
- **Check the message against the numbers.** A summary sentence can be arithmetically true and still mislead (equal cost per halving, but half the payoff each time). Say what the numbers mean for the reader's question, including where they cut against the thesis.
- **One narrator.** No "we", "the agent's reading" or "the agent computed" in the argument. Plain statements of what the data shows; the author's views under his name.
- **Readable names.** Display names for models and series, never raw ids.
- **Secondary material at the end**, in a section labelled as supporting detail: reference tables, sensitivity grids, side notes.
- **Explaining to the author.** When the author asks what something means, answer in plain terms with the one step he may have forgotten, and carry the answer into the page.

# Rigour checks: the armoury

Optional checks against the ways a quick analysis goes wrong: forking paths, hand-coding errors, data-handling slips, and publishing only the interesting results. They draw on Gelman (forking paths, multiverse analysis, fake-data simulation) and Bishop (the "four horsemen" of irreproducibility, fallibility, replication packages). Only the check log (6) and the search log (9) are always on, and the analysis log (10) joins them whenever a judgement step carries the verdict. Choose the others during scoping, in proportion to the snack: a lookup of one published figure needs none of them, while a snack that codes 300 corpus lines or rests on one cut-off needs several.

Record the choice in `brief.md` (`Checks chosen:` with one line of reason for each, plus `Checks not used:` with one line saying why not). Report the checks that ran under `### Data and method` on the page.

## Cost and complexity

Agent time is the extra time on top of a normal run; human time is the author's.

| # | Check | When to use | Agent time | Human time | Complexity | Automation |
|---|---|---|---|---|---|---|
| 1 | Plan committed before data | Any snack with a verdict that could drift: several measures, a threshold, a "true or false" call | 2 min | none (the brief already exists) | trivial | A Git commit of `brief.md` |
| 2 | Reproduce the source's own number first | The claim rests on a published figure, and we pull the same or similar data | 5–20 min | none | low | Add the source figure as a row in `expected/`; `check.py` then guards it on every run |
| 3 | Small multiverse | The verdict rests on a judgement step: a cut-off, a mapping, a category merge, a time window, a sample | 10–30 min | 2 min to agree the alternatives | medium | Write analysis with the choices as parameters; loop over 2–4 alternatives; one table |
| 4 | Second coder | Hand-coded or model-coded units (corpus lines, classifications, sorted cases) carry the result | 10–40 min plus tokens for the second model | none, unless the author codes a sample | medium | `annotate-text` protocol; agreement table from the two frozen codings |
| 5 | Blind rerun | A sharp numerical verdict that will be quoted, or the analysis took many steps | 20–60 min and a second model's tokens | none | medium | A packet (brief, data, no answer, no draft) sent to another model family by `delegate_task` |
| 6 | Check log | Always | under 1 min | none | trivial | Manual line; no tool needed |
| 7 | Data hygiene | Any snack that loads tabular data | 2–5 min | none | low | `uv run tools/hygiene.py <csv>...` in the data repo |
| 8 | Corrections note | When a published snack changes in substance | 5 min | the author sees the preview (rule 16) | low | Dated `## Corrections` line at the end of the argument, above `## How this was made` |
| 9 | Query log | Always (SKILL.md rule 18) | 3–5 min | none | low | `scripts/search-log.py` for web searches plus data queries from the transcripts into `queries.jsonl`; mark queries that carry an unestablished value |
| 10 | Analysis log | Any judgement step (SKILL.md rule 19) | 5–15 min | none | medium | Skeleton of commands and reasoning notes from the transcripts; a reader judges before/after |

Rough rule: a plain fact check gets 6, 7 and 9; a snack with one judgement step adds 2 and 3; a coded or modelled snack adds 4; a snack that will be widely quoted adds 5.

## How each check runs

**1. Plan committed before data.** Before pulling data, add to `brief.md`: the parts of the claim (rule 1), the measure for each, and what result counts as supported, partly supported or not supported. Commit it. Anything decided after that commit is labelled exploratory in the method section. Where the plan changed, say what changed and why.

**2. Reproduce the source's number.** Recompute the figure the claim rests on, from the same data, before computing anything new. Report the match (or the gap and its likely reason) in a short table. If there is no source figure, run the pipeline on a small synthetic table with a known answer and keep that test in `code/`.

**3. Small multiverse.** List the judgement steps (rule 13). For each one that could change the verdict, pick 2–4 reasonable alternatives before seeing their results, run them all, and show one table: choice, headline number, verdict. If the verdict flips under a reasonable choice, the flip goes into `### In short`. Do not search for the alternative that gives the most interesting result.

**4. Second coder.** Follow `annotate-text` (`references/checking.md`): the same units, the same frozen codebook, a model from a different family, neither coder seeing the other's labels. Report agreement per label, the disagreements with examples, and how they were resolved. With small samples, give ranges, not bare percentages (for a proportion, a Wilson interval).

**5. Blind rerun.** Give another model family only the brief, the data and the method notes, never the first answer, the draft or the charts. Ask it to compute the headline figure. Compare it and report the result either way. A mismatch is investigated, not averaged. This differs from a model council (rule 15), which reviews a finished draft.

**6. Check log.** At the start of a run, add a line to the check log (local route in `references/local.md`): date, slug, claim in a few words, status (`started`, `published`, `parked`, `dropped`, `answered privately`), and one line on the outcome, including "the claim held up". Update the status when it changes. Counts of dropped and unremarkable checks are what keep the series honest about selection. Whether the log appears on the site is the author's call.

**7. Data hygiene.** Before analysis, run the hygiene script on every table loaded. It reports blanks against zeros, exact duplicate rows, numbers stored as text, columns that mix types, category labels that differ only in case or spacing, and negative values in count-like columns. Decide what to do with each flag, and record the decision in the method notes. The script lists suspicions; it does not fix the data.

**8. Corrections note.** If a snack changes after publication in a way that alters a number, a verdict or a caveat, add a dated line saying what changed and why, and keep the old figure visible in the line. Typo and layout fixes need no note.

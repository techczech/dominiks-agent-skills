---
name: annotate-text
description: Use when applying a codebook to interviews, survey responses, documents or spans with agents, or when chunking text for coding, checking annotator agreement or returning feedback on annotations.
---

# Annotate text

Define what counts as evidence, where it belongs in the source and who decides on disagreements. Use deterministic code for slicing, joins, counts and validation. Use a reader, human or model, for decisions that depend on meaning.

## Set up the units and rules

1. **Define the task.** State the research question, eligible source, unit of judgement and expected output. Choose a unit that preserves the evidence for one decision, such as a complete answer, turn or paragraph. Add labelled read-only neighbouring context where the unit alone is ambiguous.
2. **Freeze an input manifest.** Give sources and units stable IDs, record source revision, boundaries and offset convention, and assign each unit to one primary batch. List context separately. Keep existing human or model labels out of first-pass coding inputs when checking independence. See [worked chunking example](references/chunking.md).
3. **Write a codebook.** Give each code an ID, definition, inclusion/exclusion rules and invented boundary examples. State whether labels can overlap or co-occur, and when to return no code or request review. Version it. Pilot on a small, reproducible random sample and deliberately inspect a few difficult cases separately.
4. **Write a process file.** Require every fresh coder, reviewer and judge to read the current rules for their role. State what they may see, which files to produce, the schema, escalation conditions and how to record deviations. Record the codebook, process and source versions in each run.

## Code, check and resolve

1. **Code independently.** If parallel model coders are available and authorised, assign disjoint primary batches and a common overlap sample to independent runs. Preserve each first pass. Use separate fresh chats or manually assigned batches when there is no delegation.
2. **Validate output.** Require one result status per assigned unit, even if it has no spans. Join by ID. Check allowed codes, valid offsets and source quotes. Log failed, missing and ambiguous cases. Use a retry that preserves prior attempts.
3. **Compare before review.** Have a second coder apply the same frozen codebook to the overlap sample without seeing first-pass labels. Compute agreement on those paired first passes. Then let model coders cross-review one another's batches, recording disagreements and proposed corrections with source evidence. Reserve interpretation, codebook changes and unresolved cases for human review.
4. **Show the evidence.** Put source text, context, proposed code or span and review comments together in a checker page. For a blind exercise, keep second-pass inputs and hidden labels out of the first-pass file. Use [the minimal checker](assets/checker-template.html) for an offline JSON feedback loop.
5. **Return feedback and log decisions.** Save the returned feedback, validate its dataset revision and IDs, and read one item back. Keep raw passes, proposed changes and final decisions separately. Log batch and run IDs, source/codebook/process revisions, annotator and model version if known, sample seed and IDs, failures and decision rationale.

## Choose an agreement or judging pattern

- For a single label per unit, give counts and raw agreement. For two coders, Cohen's kappa describes agreement above the level expected from their label frequencies. Show the label mix and disagreement counts alongside it.
- For multiple labels per unit, report exact set matches or Jaccard overlap (shared labels divided by all distinct labels across the two coders). State how you handle two empty sets.
- For spans, decide what counts as the same code and text boundary before scoring. Report exact and, if justified, partial matches using a fixed overlap threshold. Include denominators and keep skipped units separate from explicit no-code decisions.
- Use model judges only for basic, bounded checks with a clear criterion. Give one complete item per call in fresh context. Use anchored Likert-style scores for criterion-level ratings or a pairwise critic for a direct preference. For pairs, reverse order in a second fresh call, map both results to original IDs and surface flips. See [agreement and judging](references/checking.md) for the pilot trade-off and review procedure.

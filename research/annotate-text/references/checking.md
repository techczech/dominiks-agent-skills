# Check annotations and judgements

## Independent coding and cross-review

Record the role, eligible inputs and finish signal for each pass in the process file. Give a second coder the same source units, permitted context and frozen codebook. Keep other labels and reviewer comments outside that prompt or workspace during independent coding. Freeze both returns before comparison. Keep codebook development samples identifiable when reporting later agreement.

Compare exactly the units both coders completed. Report mismatches and missing cases. For span matches use a documented one-to-one matching rule so several candidates cannot all earn credit for one reference span. Check partial matches in context. For example, if both coders label a seating difficulty but select different boundaries, show both spans and the sentence. High agreement can reflect easy or rare labels, a common bias or a narrow sample. Examine disagreements and label frequencies directly.

During cross-review, ask the reviewer to cite the relevant unit, codebook rule and reason for disagreement. Have them propose a change, an abstention or a codebook clarification. Keep reviewer notes attached to the original proposal. Log any codebook revision and check which earlier batches need another pass.

## Corpus annotations

For token or phrase work, keep surface wording, token or span IDs and document positions with each layer. Keep mechanical search matches, automatic tags and human interpretations distinguishable. Use keyword-in-context lines to sample matches, collocates to locate recurring neighbourhoods and full passages to check the reading. Inspect ambiguous uses and some misses as well as hits. Record the query, corpus subset and window when using these views to select cases.

Keep the original text beside the annotation layer on export. Validate each quote and its offsets against the exact source revision. If offsets drift, repair only a unique, verified match and log the change. Send repeated or ambiguous quotes to review. Label offset units in the interchange format so different tools highlight the same span.

## Judges for bounded checks

Use deterministic checks for exact quote or ID match. Give a judge a clearly stated criterion that requires reading, such as whether a proposed label is supported by this sentence or whether its explanation cites available evidence. Ask for a short reason, evidence and abstention when indeterminate. Keep the full decision context for that item and run each item in a fresh call. Leave thematic interpretation and adjudication to human review.

- **Likert-style score:** Use an ordered scale with written anchors such as deficient, adequate and strong. Rate each candidate against the same criterion. Retain equal ratings and the evidence for each. Scores are easier to summarise across items on the same rubric.
- **Pairwise critic:** Ask which candidate better meets the criterion. Allow tie or insufficient evidence when warranted. Use neutral labels, reverse the order in a separate fresh call and map both choices back to stable IDs. Retain both answers. Mark preference flips as order-sensitive and send material disagreements to review.
- **Use both when needed:** Compare scores and preferences on a small pilot before scaling. A preference can expose differences inside a score category. Track how often the same inputs yield a different judgement.

In one small translation pilot, 12 of 50 repeated pairwise judgements changed and 2 of 52 repeated scores changed. In 36 of 50 matched comparisons, equal Likert scores still came with a pairwise preference. Use these figures as an example of the trade-off between repeatability and finer discrimination. The rates are specific to that pilot.

## Return checker feedback

Show the evidence and the decision required on the same page. For a span, include the marked quote and surrounding text. Make a missing label, explicit no-code and undecided review visibly distinct. Give each comment a stable unit or annotation ID plus a revision. Keep machine suggestions, human feedback and accepted changes as distinct records.

The [checker template](../assets/checker-template.html) downloads only feedback, keyed by unit ID. Ask the reviewer to paste or attach the JSON to the agent. Validate the schema, revision and eligible IDs before using it. If direct saving is needed, serve the same page and a dedicated save route from a same-origin loopback server. Validate on the server and use a fixed output path. Read back a returned comment before applying any decisions.

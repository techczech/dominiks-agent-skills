# Chunking worked example

Chunking defines what the agent is allowed to label and what text it can read around it. Keep the unit of judgement separate from the batch size.

## Choose boundaries

- Use an intact survey question with its answer, a speaker turn, a paragraph or a meaningful passage. Tune batch size on a pilot by checking omissions, boundary errors and work per item.
- Preserve meaning across boundaries. Include the smallest useful preceding or following units, labelled as context. Keep speaker labels and question wording when reference or attribution depends on them.
- Preserve the source bytes or record a separate normalised revision. Specify whether offsets count Unicode code points, UTF-16 code units or bytes and use half-open spans `[start, end)`. Test accented text, line breaks and supplementary characters across any tools that consume offsets.
- Record the ordered eligible IDs, sampling rule and seed, chosen IDs, and which batches own each unit. Make overlap assignments for independent checking explicit.

## Invented interview

Source `demo-interview`, revision `1`. A turn is the primary unit. Read at most one neighbouring turn on either side. The example uses offsets local to the turn, as zero-based UTF-16 positions with an exclusive end.

| Unit | Speaker | Text |
| --- | --- | --- |
| t01 | Interviewer | How did the reading room work for you? |
| t02 | Visitor | The signs were clear. |
| t03 | Visitor | It was still hard to find a quiet seat. |
| t04 | Visitor | The back table was quieter. |
| t05 | Interviewer | What would you change? |
| t06 | Visitor | Add a quiet table near the entrance. |

Use code `barrier` for text that states an obstacle to using the room. Exclude suggestions that do not themselves state an obstacle. Use code `suggestion` for an explicit proposal. Permit both when both are supported. Treat “It” in `t03` in light of the adjacent turns. Keep `t04` read-only in batch A.

```json
{
  "source_id": "demo-interview",
  "source_revision": "1",
  "codebook_version": "1",
  "process_version": "1",
  "offsets": "unit-local-utf16-half-open",
  "primary": [
    {"batch_id": "A", "unit_ids": ["t01", "t02", "t03"], "context_ids": ["t04"]},
    {"batch_id": "B", "unit_ids": ["t04", "t05", "t06"], "context_ids": ["t03"]}
  ],
  "independent_overlap": {
    "batch_id": "C",
    "unit_ids": ["t03", "t06"],
    "context_ids": ["t02", "t04", "t05"],
    "selection": "Fixed teaching example"
  }
}
```

Example output for `t03` from batch A:

```json
{
  "unit_id": "t03",
  "status": "coded",
  "annotations": [
    {"code": "barrier", "start": 13, "end": 38, "quote": "hard to find a quiet seat"}
  ]
}
```

A complete batch A also records `no_code` for `t01` and `t02`. For `t04`, take the primary result from batch B. Use batch C only for overlap comparison until adjudication. Check that the quote equals `text.slice(13, 38)` on `t03`, every source turn has one primary owner and every assigned turn received a status. Keep batch input and output file references and record any repairs.

In a real sample, use a seed with a named sampling method on a stable ordering of eligible IDs. Save the resulting ID list. If you also choose unusual cases to stress the codebook, report those separately from the random sample.

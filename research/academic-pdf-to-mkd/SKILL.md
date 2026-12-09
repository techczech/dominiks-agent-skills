---
name: academic-pdf-to-mkd
description: "Use to convert academic PDFs into Markdown with figures and tables, OCR scans, or repair scanned PDFs for reference managers."
---

# Academic PDF to Markdown

Extracts academic PDFs into structured Markdown, with figures, tables, and page thumbnails as separate artefacts. The orchestrator runs an OCR preflight, picks the right engine per file, and produces a consistent output tree regardless of engine.

## Engines

| Engine | When chosen | Notes |
|---|---|---|
| **docling** *(default for most papers)* | Two-column papers, layout-heavy PDFs, fall-through case | MIT. Runs on whatever accelerator PyTorch finds (MPS, CUDA, else CPU). Layout and figure extraction. |
| **fast** *(pymupdf4llm)* | Short (≤12 pp), dense, low-math, born-digital | AGPL. No model load — sub-second on small docs. |
| **math** *(MinerU)* | Table-heavy papers or maths-symbol density ≥ 2.5% of word count | Apache-2.0 with usage thresholds. Strong on tables and formulas. **~4.5 GB of models require download opt-in.** |
| **poppler** *(fallback)* | Explicit `--engine poppler` when no Python venv | GPL. Deterministic, no models, weak structure. |

Auto-detection checks for at least two distinct numbered tables with a row of five or more numeric columns near each caption, then checks maths-symbol ratio, page count and words per page. Table-heavy auto runs fall back to Docling with a warning when MinerU models are missing and download is disabled. An explicit `--engine` overrides auto-detection.

These four were chosen from a wider survey of eight extractors — Docling, Marker,
MinerU, pymupdf4llm, markitdown, Nougat, olmOCR and Poppler — on two criteria:
licence terms permissive enough to embed, and structure recovery on two-column
academic layout. Per-engine licence terms are in [Licence notes](#licence-notes)
below; if you need a different trade-off, the dispatch table in
`scripts/extract-pdf.sh` is where another engine would be wired in.

Baidu's Unlimited-OCR 2 was tested against Docling and MinerU on 10 academic
papers (2026-10-28) and not adopted: on born-digital papers it was about nine
times slower than Docling with no accuracy gain. It did better than Docling on
the one scanned chapter, but OCRmyPDF already covers scans here. Results and a
reproducible setup are in `research/2026-10-27-unlimited-ocr-bench/`.

OCRia-1 was tested on the same ten papers (24–25 November 2026). The
26 November decision declined adoption given ordinary-paper accuracy, a
restrictive licence and about 35 times Docling's measured time per page on
different hardware. Across eight source-checked tables, Docling got 12 of 382
cells wrong and lost structure in all eight. MinerU had zero errors on both
measures. OCRia-1 had four structure errors. See
`research/2026-11-24-ocria-1-bench/`.

The 9 December 2026 benchmark tested Granite Docling v2 with Docling 2.157.0.
On eight source-checked tables, 2B got 0 of 382 cells wrong, 500M got 4 wrong
and standard Docling got 12 wrong. All three lost structure in eight Markdown
tables. The archived MinerU output preserved all eight tables with zero cell
errors. The 2B preset took 38.9 seconds per page on an M4 Max. Keep standard
Docling and MinerU for the existing workflows. See
`research/2026-12-09-granite-docling-v2-bench/`.

## Prerequisites

Python deps via [`uv`](https://docs.astral.sh/uv/) (per `pyproject.toml`), run
from the skill directory:

```bash
cd path/to/academic-pdf-to-mkd
uv sync
```

This creates `.venv/` alongside `pyproject.toml` with `docling`, `pymupdf4llm`,
and `mineru[all]`. `extract-pdf.sh` and `ocr-pdf-for-zotero.sh` use
`.venv/bin/python` automatically when that directory exists and fall back to
`python3` otherwise. The poppler-branch helpers (`clean-text.py`,
`detect-tables.py`) import nothing outside the standard library and always run
under plain `python3`, which is why that engine works with no venv at all.

The committed `uv.lock` pins one resolution snapshot, so `uv sync` reproduces a
known-good dependency set rather than today's releases. Run `uv lock --upgrade`
if you want current versions instead.

System tools (macOS/Homebrew shown; use the equivalent packages on Linux):

```bash
brew install poppler ocrmypdf ghostscript
```

`poppler` supplies `pdftotext`, `pdftoppm`, `pdfinfo` and `pdfimages`, which
every branch of the pipeline uses. `ocrmypdf` is required for the OCR preflight
on scan-only PDFs. `ghostscript` is optional and only compresses the repaired
PDFs from the reference-manager branch. Missing optional tools are detected and
skipped rather than crashing the run.

### Model footprint (check before running the math engine)

`uv sync` installs the *code*, not the model weights. Disk footprint per engine:

- **docling** (default) — ~506 MB (`docling-models` + `docling-layout-heron`), kept cached.
- **fast** / **poppler** — no models.
- **math** (MinerU) — **~4.5 GB** (`opendatalab/PDF-Extract-Kit-1.0` + `MinerU2.5-Pro`), **not pre-cached**.

The math engine's models are **not bundled** to keep the cache small. `mineru-extract.sh`
checks the HF cache (`$HF_HOME` or `~/.cache/huggingface/hub`) first: if the `opendatalab`
models are absent it **refuses to run** rather than silently pulling ~4.5 GB. To proceed,
re-run with `MINERU_ALLOW_DOWNLOAD=1`; otherwise use `--engine docling` for non-math papers.
Reclaim the space later with
`rm -rf "${HF_HOME:-$HOME/.cache/huggingface}"/hub/models--opendatalab--*`.

## Quick start

```bash
./scripts/extract-pdf.sh /path/to/paper.pdf
# or pin an engine
./scripts/extract-pdf.sh /path/to/paper.pdf --engine docling
./scripts/extract-pdf.sh /path/to/paper.pdf ~/out/paper-x --engine fast
```

Default output directory: `./output/<paper_id>/`.

### Zotero-ready OCR PDF

Use this branch when the deliverable should remain a searchable PDF for Zotero
rather than Markdown.

```bash
./scripts/ocr-pdf-for-zotero.sh /path/to/chapter.pdf
./scripts/ocr-pdf-for-zotero.sh /path/to/chapter.pdf ~/out/chapter-zotero.pdf --split-spreads
```

Use `--split-spreads` for scanned book chapters where one PDF page contains
two printed pages. This produces one printed page per PDF page and prevents text
selection from crossing facing pages. Use `--no-compress` if Ghostscript
compression damages a particular scan.

## Pipeline stages

```
Stage 0   ocr-preflight.sh         Detect scan-only PDFs (< 100 words in pdftotext)
                                   → ocrmypdf -l eng --deskew --rotate-pages
Stage 1   detect-engine.py         Choose docling | fast | math   (skip if --engine ≠ auto)
Stage 2   <engine>-extract.{py,sh} Produce fulltext.md + figures/ + tables/
Stage 3   extract-pages.sh         pdftoppm thumbnails (skipped if engine emits them)
```

### Zotero PDF repair stages

```
Stage Z0  ocr-pdf-for-zotero.sh       Run OCRmyPDF with deskew, rotation, and low rotation threshold
Stage Z1  split-copyfriendly-ocr-pdf  Rebuild hidden text as whole-line invisible text
Stage Z2  --split-spreads optional    Split two-up scans into one printed page per PDF page
Stage Z3  Ghostscript optional        Compress the final PDF
Stage Z4  validation                  Word count, page count, raw text sample, preview PNGs
```

## Output structure

```text
{output_dir}/
├── {paper_id}-fulltext.md          # YAML frontmatter records engine used
├── pages/page-NNN.png              # Page thumbnails
├── figures/
│   ├── {paper_id}-figure-NN.png
│   └── {paper_id}-figure-NN.md     # Caption + TODO description
└── tables/
    ├── {paper_id}-table-NN.md      # Markdown rendering + caption
    └── {paper_id}-table-NN.csv     # Raw data (docling only)
```

Every engine writes an `engine:` key into the frontmatter of the fulltext and of
each figure/table file, and that key is what downstream steps should branch on.
It matters because table handling differs: `docling` and `poppler` write separate
files under `tables/`, while `fast` and `math` leave tables inline in the fulltext
Markdown. Only `docling` writes a CSV alongside each table.

`examples/` holds sample output from the `poppler` engine. The directory layout
and frontmatter keys are the same for every engine; the body text is not.

## Zotero-ready OCR PDF repair

This branch handles a different success criterion from Markdown extraction: a
reference manager needs a PDF that is searchable, selectable, and logically
paged. The script is named for Zotero because that is the common case, but the
output is a plain PDF — nothing in it is Zotero-specific, and it works the same
for Mendeley, Papers, DEVONthink or a bare filesystem.

### When to use

- Scan-only PDF: `pdftotext input.pdf - | wc -w` returns fewer than ~100 words.
- The user wants to file the PDF in a reference manager and search it later.
- Copy/paste from the OCR PDF shows character spacing such as `T h e r e i s`.
- Text selection crosses a two-page spread.
- The scanned PDF contains two printed pages per PDF page.

### OCR command

The wrapper uses this OCRmyPDF pattern:

```bash
ocrmypdf -l eng --deskew --rotate-pages --rotate-pages-threshold 1 \
  --output-type pdf input.pdf output-ocr.pdf
```

The lower rotation threshold is useful when visual inspection shows that pages
share one sideways orientation but OCRmyPDF leaves low-confidence pages
unrotated.

### Copy/paste failure modes

Do not treat OCR success as only "words exist." Validate three layers:

- **Recognition:** `pdftotext output.pdf - | wc -w` should return a plausible word count.
- **Text-layer geometry:** `pdftotext -raw -f 1 -l 1 output.pdf -` should not show spaced letters or merged words.
- **Page structure:** selection should not cross facing pages; scanned spreads should normally be split.

If copied text appears as spaced characters, the OCR recognition may be fine
but the hidden text layer may be bad. Rebuild the text layer as line-level
invisible text with `split-copyfriendly-ocr-pdf.py` rather than using tightly
positioned character or word fragments.

If copied text or selection crosses facing pages, split the two-up spread. Move
left-half OCR lines onto the left page and right-half OCR lines onto a new page
with the right-half coordinates shifted to the new origin. Skip blank final
halves.

Avoid horizontally squeezing invisible text to fit OCR boxes. It can make text
extractors merge words. Prefer normal word spacing and reduce font size to fit
long invisible lines inside their source line box.

### Validation commands

```bash
pdfinfo output.pdf | sed -n '1,40p'
pdftotext output.pdf - | wc -w
pdftotext -raw -f 1 -l 1 output.pdf - | sed -n '1,80p'
pdftoppm -png -f 1 -l 1 -r 100 output.pdf previews/page
```

Visually inspect representative first, middle, and final pages, especially after
rotation or spread splitting.

## Agent workflow

1. **Run:** `./scripts/extract-pdf.sh <pdf> [output_dir]`. Auto-detection picks the engine.
2. **Verify:** Read `{paper_id}-fulltext.md`. Confirm headings parsed correctly and the engine in frontmatter matches expectations.
3. **Override if needed:** Re-run with `--engine docling|fast|math|poppler` if auto picked wrong.
4. **Enhance figures (optional):** Each `figures/*.md` has a `TODO: Describe figure` placeholder. Use Vision to view the PNG and fill it in if the workflow needs it.
5. **Hand off:** Report the fulltext path, the engine used, and the figure/table counts. If a downstream reading or review workflow expects the fulltext in its own directory, move `{paper_id}-fulltext.md` there — the extraction step does not assume one.

### Agent workflow for Zotero PDFs

1. **Run:** `./scripts/ocr-pdf-for-zotero.sh <pdf> [output_pdf]`.
2. **Split spreads when needed:** Add `--split-spreads` for two-up scanned book chapters.
3. **Verify copy text:** Check the sample lines printed by the wrapper and run `pdftotext -raw` on pages where the user saw bad copy/paste.
4. **Verify visuals:** Inspect preview PNGs for first and final pages; render middle pages if crop/gutter risk remains.
5. **Hand off:** Give the final PDF path, page count, and extractable word count. Prefer the split version for Zotero when spreads were present.

## Licence notes

- The skill code itself is permissive; engines have their own terms.
- **Docling** (MIT) — safe to embed.
- **pymupdf4llm** (AGPL-3.0) — fine for local use; networked redistribution triggers source-disclosure.
- **MinerU** (Apache-2.0 + thresholds) — commercial licence required above 100 M MAU or USD 20 M monthly revenue; attribution required for online services.
- **Poppler** (GPL) — invoked as a separate binary, not linked.

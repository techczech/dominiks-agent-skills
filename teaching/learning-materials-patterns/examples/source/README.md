
---
title: Learning materials pattern examples
---

Run `python3 examples/source/build.py` from the skill folder after editing this source. Pages are checked in and can be opened directly. Media files are local to the site. The portable handout also embeds its clip.

Each demo Markdown file has JSON-compatible YAML frontmatter with its title, introduction and the hands-on instructions for each card. The body contains the demo interface markup. Shared presentation and behaviour live in CSS and JavaScript. The quoted decisions, status and coverage order come directly from the skill’s `references/patterns.json`. `coverage.md` records scope limits and findings. `make-media.py` rebuilds the invented media with eSpeak NG, FFmpeg and Pillow; ordinary use of the site needs none of these.

All invented lesson text, artwork and generated recordings in the examples are dedicated to the public domain under CC0 1.0. The public repositories linked from the pages supply reference implementations.

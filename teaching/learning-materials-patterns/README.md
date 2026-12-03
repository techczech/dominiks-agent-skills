# Learning materials patterns

The [pattern gallery](assets/gallery/index.html) collects decisions about how learners read, listen and practise online. Open the HTML file in a browser and filter by use case, family or status. Each card describes the problem, the data it needs and the chosen behaviour. Where a decision was recorded in the author’s words, the card gives the quotation and date. Dates attached to approvals and requests record when the author, Dominik Lukeš, approved or requested a behaviour.

The reading and listening family includes glossed text, bilingual passages and playback controls. Above the Line provides a worked example with editable word glosses, grammar notes and line translations. The Online Reader Framework provides the publication reader for longer works. [Above the Line source](https://github.com/techczech/Above-the-Line) · [Online Reader Framework source](https://github.com/techczech/onlinereaderframework)

Advent here means the Advent calendar engine and the two day-by-day countdowns built with it for 2026. The Advent families cover the calendar grid, song and video lessons, what to do with a finished edition, and how this project kept a daily schedule. The engine demo contains a glossed song, a short article and a captioned video. [Czech song calendar](https://advent.czechly.com/2026) · [AI explainer calendar](https://advent.semanticmachines.fyi/2026) · [Advent engine demo](https://github.com/techczech/advent-calendar-engine/tree/5ce2106027b4e7f6b3f736e6d761b4b0c8cdc68b/content/demo-2026)

Use the [skill instructions](SKILL.md) to choose and adapt a pattern. Edit the cards in [patterns.json](references/patterns.json) and run `python3 scripts/build_gallery.py` to refresh the offline gallery.

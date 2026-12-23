# Agent skills developed or adapted by Dominik Lukeš for public sharing

Website: <https://techczech.github.io/dominiks-agent-skills/>

Curated, sanitised copies of the skills [Dominik Lukeš](https://github.com/techczech)
uses with coding agents — Claude Code, Codex, and other tools that read the
Agent Skills format. Each one is maintained in a private monorepo and published
here through a sanitising pipeline, so this repository holds the public version
of a skill rather than its working copy: paths and personal references are made
generic, and anything tied to a private setup is removed before publication.

**Note:** some of these skills may depend on particular agent and machine
configurations that are not shared here.

## Layout

One folder per category, one folder per skill inside it:

```
<category>/<skill-name>/
```

Every skill is self-contained. `SKILL.md` carries the instructions the agent
reads; anything else the skill needs — scripts, templates, reference notes —
sits beside it in the same folder.

<!-- skill-index:start -->
## Skills

### [dev](dev/)

Building and checking software, designs and documents.

- [app-design-elements](https://github.com/techczech/app-design-elements): The shared elements every desktop app carries: commands, keyboard, menus, settings, agent access, layout, wording and a UI smells checklist. (separate repository)
- [cognitive-walkthrough](dev/cognitive-walkthrough/): Runs a cognitive walkthrough on a mockup, screenshot or live page to check how easily a new user can learn it, and writes a learnability report.
- [design-first-dev](dev/design-first-dev/): Takes an app or feature from user journeys and drawn designs to a locked mockup before any code is written.
- [dev-traffic-control](dev/dev-traffic-control/): Lets agents file test requests and reviews in Dev Traffic Control, a desktop review app, and collect the answers.
- [hill-climb](dev/hill-climb/): Improve work in scored rounds (rubric judges and programmatic checks) or score options with independent judges, and render an HTML report of rubric, per-criterion scores, implementer responses and cost.
- [image-to-design](dev/image-to-design/): Takes a design from a written brief through generated mockups to HTML/CSS, keeping every prompt, image and revision on disk.
- [model-council](dev/model-council/): Get approved independent model opinions through T3 delegates, subscription CLIs or local routes, retaining evidence and disagreements.
- [project-changelog](dev/project-changelog/): Keeps a structured changelog folder in a repository alongside its git history.
- [single-html-document](dev/single-html-document/): Builds self-contained single-file HTML documents (reports, explainers, slide decks, feedback forms) that work offline.
- [skill-explorer](https://github.com/techczech/skill-explorer): Turns a SKILL.md file into an interactive web page showing its structure, code and connections. (separate repository)
- [ux-journeys](dev/ux-journeys/): Pins down who the user is, what they are trying to do and what they see at each step, before visual design starts.
- [web-design-elements](https://github.com/techczech/web-design-elements): The shared elements every website carries: page shell, theme, search, keyboard map, dialogs, focus and safe rendering, with a copy-in kit. (separate repository)

### [estate](estate/)

Running a setup with several agents, tools and repositories.

- [agent-roles-review](estate/agent-roles-review/): Set up, or periodically review, which models plan, build, fix, review and test your work, from how you work and what it costs; with one operator's roles as a worked example.
- [agents-md-streamline](estate/agents-md-streamline/): Writes and tightens AGENTS.md and CLAUDE.md files so they tell an agent what to do, not the project's history.
- [ai-working-style-builder](estate/ai-working-style-builder/): Helps you describe how you work so AI tools fit your communication, attention and record-keeping habits.
- [coordination-hub](estate/coordination-hub/): Sets up a hub repo where every agent session starts, holding a registry of your projects, a backlog, handoff notes and a lessons log, with a routine check for uncommitted or unpushed work.
- [global-agent-instructions](estate/global-agent-instructions/): Keeps one global instruction file and installs it into Codex, Claude Code, Gemini CLI, OpenCode and pi.
- [learn-from-dominiks-setup](estate/learn-from-dominiks-setup/): Looks at your own agent setup, compares it with Dominik's practices and points you to the few skills worth trying; you start by pasting one line into your agent, with nothing to install first.

### [media](media/)

Images, audio and video: generation, transcription, speech and analysis.

- [animated-talk-video](media/animated-talk-video/): Turns a talk outline, slides or a paper into an animated explainer video with captions and a self-study companion page, using HyperFrames, local voice and word timings.
- [animating-a-song](media/animating-a-song/): Animate a finished song with code: time the words, plan the story, make characters stand, reach and hold properly, render, and answer notes. Includes a working example.
- [codex-images-workflow](media/codex-images-workflow/): Treats generated images as reproducible files: a written brief first, the image beside it, both versioned.
- [speech-to-text-skill](https://github.com/techczech/speech-to-text-skill): Transcribes audio locally on Apple Silicon (Qwen3-ASR, Parakeet, Whisper) into time-coded transcripts, with optional speaker labels. (separate repository)
- [text-to-image-skill](https://github.com/techczech/text-to-image-skill): Generates and edits images locally on Apple Silicon with open models such as FLUX.2 Klein and Qwen-Image. (separate repository)
- [text-to-speech-skill](https://github.com/techczech/text-to-speech-skill): Generates speech locally on Apple Silicon with several open voice models, including voice cloning and Czech. (separate repository)
- [video-analysis](media/video-analysis/): Describes, summarises or answers questions about a video on your own machine with a local model.
- [writing-songs-to-explain-ideas](media/writing-songs-to-explain-ideas/): Write a song that explains an idea: find a situation people know, write and revise the words, and describe the sound to a music generator.

### [philosophy-for-agents](philosophy-for-agents/)

Instruction files distilled from Dominik's dictated thinking on language, meaning, metaphor and writing.

- [expository-writing](philosophy-for-agents/expository-writing/): Keeps an agent's prose literal and specific: every sentence says something checkable.
- [judgement-vs-code](philosophy-for-agents/judgement-vs-code/): Helps an agent decide when a task needs reading and judgement rather than string matching.
- [metaphor](philosophy-for-agents/metaphor/): Helps an agent use and examine metaphors without over-extending them.
- [text-as-graph](philosophy-for-agents/text-as-graph/): Treats documents and courses as connected parts so they can be reused and recombined without copies drifting.
- [writing-modes](philosophy-for-agents/writing-modes/): Makes an agent decide who a text is for and in whose name it speaks before it writes, and load only that register's rules.

### [research](research/)

Research workflows: papers, sources, translation, corpus linguistics and model benchmarks.

- [academic-pdf-to-mkd](research/academic-pdf-to-mkd/): Converts academic PDFs, including scans, into Markdown with figures, tables and page images as separate files.
- [ai-model-benchmarks](research/ai-model-benchmarks/): Builds offline comparison charts and tables of AI models from Artificial Analysis, Arena and OpenRouter data.
- [annotate-text](research/annotate-text/): Chunk and code text with agents, compare independent annotations, and return human feedback through an offline checker.
- [archive-scout](research/archive-scout/): Searches, quotes and counts words in your own writing and reading highlights with the local scout tool, and writes cited reports with a JSON evidence file.
- [cesky-narodni-korpus-skill](https://github.com/techczech/cesky-narodni-korpus-skill): Queries the Czech National Corpus (KonText) for concordances, frequencies and collocations from inside an agent. (separate repository)
- [claim-fact-checker](research/claim-fact-checker/): Checks every factual claim in a report against its sources, one isolated checker per claim, and writes findings and a fix plan.
- [corpus-tools-skill](https://github.com/techczech/corpus-tools-skill): Sets up a local corpus-linguistics toolchain on a Mac (NLTK, spaCy, Stanza, Corpus Workbench, OPUS) with a parallel-concordance tool. Draft. (separate repository)
- [paper-reviewer-skill](research/paper-reviewer-skill/): Imports a paper from Zotero, extracts its text, figures and tables, and writes structured reviews.
- [research-reproducibility](research/research-reproducibility/): Records research actions, sources, model and analysis runs and decisions so the work stays reconstructable and can be handed over or rerun.
- [research-snack](research/research-snack/): Check a public claim against primary data with an AI agent and publish a reproducible Research Snack with sources, charts and measured research usage.
- [research-translation](research/research-translation/): Runs auditable translation and back-translation of participant-facing research documents such as consent forms.
- [sketchengine-skill](https://github.com/techczech/sketchengine-skill): Connects an agent to Sketch Engine to run word sketches, word lists and keyword analyses on its corpora. (separate repository)
- [synoptic-text](research/synoptic-text/): Put related answers, versions, translations, definitions or audio together in one reading and comparison view.
- [zotero-wrangler](research/zotero-wrangler/): Manages Zotero imports, linked notes, evidence-backed tags and scoped native full-text discovery.

### [teaching](teaching/)

Presentations and teaching content.

- [agent-interview-survey](teaching/agent-interview-survey/): Interview someone from a survey file and save their approved answers as an offline HTML attachment.
- [designing-visuals-for-learning](teaching/designing-visuals-for-learning/): Design slides, graphics, diagrams and interactive explanations that manage cognitive load, direct attention and support understanding.
- [learning-materials-patterns](teaching/learning-materials-patterns/): Choose, record and reuse patterns for glossed texts, listening, learning calendars, songs and video explainers.
- [talkweaver](teaching/talkweaver/): Lets agents write and revise presentation content for the TalkWeaver app, including converting PowerPoint files and processing recordings.
- [talkweaver-visuals](teaching/talkweaver-visuals/): Builds SVG figures, interactive HTML widgets and a source-linked visual gallery for presentations, with a figure-only mode for video.

### [writing](writing/)

Editing, anonymising and organising writing.

- [anonymise](writing/anonymise/): Finds and redacts personal information in text on your own machine with an open-weight model, with no cloud service.
- [doc-editorial-skill](writing/doc-editorial-skill/): Audits, reviews and fact-checks markdown documentation, proposing each change and asking before editing.
- [readability-skill](https://github.com/techczech/readability-skill): Helps write more readable text and design more readable slides. (separate repository)
- [unslop](writing/unslop/): Review prose against author intent, reader needs and evidence, with independent critic and repair records.
- [writeflex](writing/writeflex/): Lets agents read, organise and prepare Markdown content for the WriteFlex app.

<!-- skill-index:end -->

## Using a skill

Copy or symlink the skill's folder into your agent's skills directory, for
example `~/.claude/skills/<skill-name>`, or install it with `npx skills add`.
A skill folder is the whole unit; skills that need extra setup say so in their
own `SKILL.md`.

```bash
# Claude Code, globally
ln -s /path/to/dominiks-agent-skills/<category>/<skill-name> ~/.claude/skills/<skill-name>

# or for one project
mkdir -p .claude/skills
ln -s /path/to/dominiks-agent-skills/<category>/<skill-name> .claude/skills/<skill-name>
```

## What is here

Skills arrive as they are cleaned for public use, so the collection grows a
skill at a time and never mirrors everything in the private repository. Each
published skill carries a `PUBLISHED-FROM.md` recording the source it came from
and the date it was published. Edits made to a published copy are overwritten by
the next publish, so please open an issue if something is broken or unclear
rather than patching the generated files.

## Licence

MIT — see [LICENSE](LICENSE).

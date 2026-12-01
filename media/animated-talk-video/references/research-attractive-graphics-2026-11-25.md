---
title: "Making agent-built animated explainers look polished: research notes for the participant videos"
date: 2026-11-25
purpose: Concrete, adoptable techniques for the breast-cancer study explainers (flat line-art women, pastel panels, pill labels, crossfades). Feedback to fix: abrupt transitions, blocky figures, small panel text.
method: Public web only. Primary files read directly from GitHub (HyperFrames, Remotion) and from the guidance pages listed. Nothing from the study was sent anywhere.
sources:
  - https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/references/motion.md
  - https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/references/spec.md
  - https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/references/story.md
  - https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/references/review.md
  - https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/references/types/explainer.md
  - https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/references/types/character.md
  - https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/references/look.md
  - https://github.com/heygen-com/hyperframes/blob/main/.claude/skills/motion-doctrine/SKILL.md
  - https://github.com/heygen-com/hyperframes/blob/main/.claude/skills/cut-the-curve/SKILL.md
  - https://github.com/heygen-com/hyperframes/blob/main/registry/components/stop-motion-cadence/README.md
  - https://github.com/remotion-dev/skills/tree/main/skills/remotion-markup
  - https://awesomeclaude.ai/claude-motion-graphics
  - https://www.ibm.com/design/language/illustration/flat-style/usage
  - https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation
  - https://api.flutter.dev/flutter/material/Easing-class.html
  - https://kurzgesagt.org/youtube/
  - https://hsph.harvard.edu/research/health-communication/resources/creating-accessible-usable-health-videos
  - https://odphp.health.gov/healthliteracyonline/create-actionable-content/engage-people-interactive-content-and-graphics
  - https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9910310/
  - https://www.mindstudio.ai/blog/claude-code-video-editing-motion-graphics
---

# Making agent-built explainers look polished

**Short answer.** The best public material is HyperFrames' own skill set. It is written for agents, full of numbers, and it names the exact faults our feedback describes. Its main claim is that videos look generated when every element uses the same ease, every scene crossfades or fades-and-slides in, and nothing is caused by anything else. The fixes below are mostly timing and transition rules we can adopt as numbers, not new art.

Where a number is mine (an inference from a source) rather than the source's, it is marked *(inference)*.

## 1. Top 10 changes, ranked by likely visual gain for our videos

### 1. Replace crossfades and plain cuts with caused, velocity-matched transitions
- **Rule.** Each scene change is carried by an object already on screen, such as a panel or shape that grows to fill the frame and becomes the next background. Use 3–5 transition kinds per film and no more than a third hard cuts. "Worlds never crossfade into each other." [motion.md, "Transitions with a cause"]
- **Numbers for the default seam (cut-the-curve).** Partial travel of about 12% of frame (about 230 px at 1920). Exit on `power4.in` for 0.2–0.4 s, entry on `power4.out` for at least as long, so speed matches at the cut. Cut while both sides are still moving. Optional blur of 8–10 px. [cut-the-curve §3]
- **Colour flood.** The hero object stays while the ground colour changes over about 0.4 s on `power2.inOut`. Good for our pastel panels. [motion.md]
- **Caution on "abrupt".** HyperFrames notes that entrances that are too snappy read as glitches, and that slowing the whole film by about a second often fixes it. Ask which kind of abrupt Dominik meant before tuning.
- **Adopt as:** a transition component plus a per-film list of seams (a `ledger.json`, see §2).

### 2. Raise the text inside panels, and cut words instead of shrinking type
- **HyperFrames floor.** At least 28 px at 1080p (2.6% of the short side). Its linter warns below that (`text_below_floor`). The rule is "too many words: cut words, never shrink type." [spec.md; review.md]
- **Titles.** 4–9% of frame height, one or two lines; quiet lines 2.5–4%. A line holds 0.5 s plus 0.3 s a word. [motion.md]
- **Our own floor is already higher** (34 px, 40 px inside boxes; rules.md D1). The complaint means panel text still needs to go up. *(inference)* Set panel text to at least 44 px (4% of height), with at most about 10 words per panel (the explainer limit in story.md §6). Test at the 360 px phone-width frame.
- **Adopt as:** a lint rule on panel text plus a words-per-panel cap.

### 3. Give the figures life by moving parts separately, not by redrawing them
- **Character rules** [types/character.md]:
  - Offset the parts (head leads, arms follow). Never move both arms or eyes in unison.
  - A mood change goes through anticipation, a squash, the new face, then a settle.
  - Contact matters: feet on the ground, props in the hand, eyes on what they look at.
  - An idle breath or blink is acting here, not a "generated" tell.
- **Line boil.** Redraw outlines about 12 times a second with jitter seeded by `Math.floor(t*12)`. The line boils while the figure holds still, and every render matches. [character.md "Hand-drawn life"] This suits flat line art.
- **Stepped time.** The `stop-motion-cadence` registry component quantises time first (`floor(t*fps)/fps`, at 8, 10 or 12 fps) and feeds it to all motion.
- **Flat-style limits.** Animate position, rotation and scale rather than redrawing paths. Avoid exaggeration, bounces and smears. [IBM flat-style usage]
- **Disney principles that apply.** Slow in and out, arcs, overlapping action, secondary action. [Wikipedia summary]
- **Adopt as:** a figure rig of layered parts with pivot points and keyed states, plus a boil helper.

### 4. Ease by role, and make exits shorter than entrances
- **Arrivals** use a long tail (`expo.out`, `power4.out`). Camera moves and colour floods ease both ways (`power2.inOut`). Zooms through and exits accelerate (`power3.in`). Using `power2.out` at 0.5 s on everything "is the flat default that makes a film feel generated". [motion.md]
- **Exits** are 40–50% shorter than their entrances. The next element starts when the previous one is 30–50% done. Stagger letters a frame apart, words 60–120 ms, list items 40–80 ms.
- **Our rules.md** currently says "each move 0.45–0.6 s, ease-out" for everything and `push-left` 1.2 s `sine.inOut` as the default seam. That is the uniform pattern this guidance warns against.
- **Material** gives the same entering curve, emphasized decelerate `cubic-bezier(0.05, 0.7, 0.1, 1)`. [Flutter Easing docs; the M3 duration tokens page would not load, so I did not verify durations]
- **Remotion** shows the same family: `Easing.bezier(0.16, 1, 0.3, 1)` and `output: 'perceptual-scale'` for scale animations. [remotion-markup/timing.md]
- **Adopt as:** an easing table by role in rules.md.

### 5. Reveal each part when the voice names it
- Everything on screen in the first quarter of a scene, then frozen, "reads as a slideshow". Reveal each piece across the back half of the scene, as the narration names it. [film.md]
- Use one diagram that grows, one part per beat, never a finished diagram dropped in. [explainer.md]
- Hold 0.3–0.75 s before the payoff ("stillness before climax"). [motion-doctrine]
- Narration runs about 2.2 words a second; about 19 words per scene. [film.md]
- Idle breathing, floating or pulsing loops are banned as filler for titles and UI. If a scene finishes early, add content. [motion-doctrine]
- **Adopt as:** a per-scene reveal schedule driven by word timestamps (we already have "never ahead of speech").

### 6. Build depth: layers, one hero move per shot, simple camera
- The hero fills at least 40% of the frame. One hero move per shot. Secondary moves travel 50–70% as far and start 100–200 ms later. Something new every 2–4 s. [spec.md "Composition numbers"]
- A punch-in or push is a scale-and-translate on a wrapper, never on the media element itself. A calm section can take one slow push of 1.0 to 1.08. [motion.md; film.md]
- Paper cut-out style uses 3–6 parallax layers, a white cut edge and a small hard shadow. [awesomeclaude.ai]
- In flat style, camera moves must be "simple, decisive and applied with discretion", because broad moves quickly disorient. [IBM]
- **Adopt as:** a layered panel component (ground, mid, figure, foreground).

### 7. Stop using pill labels as the default annotation
- Labels sit on the part they name, with a leader line when needed, and appear with it. "No legends, no bullet slides." [explainer.md]
- Pill-shaped chips are on HyperFrames' banned-by-default list, but as part of a cluster: cream paper, serif display, numbered labels, mono caps and pills. [spec.md] Treat that as a warning about our whole look, not a ban on one shape.
- Use one accent-coloured word per line to carry meaning. [motion.md; story.md §7]
- **Adopt as:** a `callout` component (leader line plus plain text, no container) with the pill kept as a rare variant.

### 8. Choose a medium for the look and write it as numbers
- HyperFrames asks for the look as numbers: ground, ink, one accent, grain %, vignette %, shadow offset. [spec.md]
- It also asks for a look built from the rules of one medium, with motion that comes from the same medium (paper is cut and lifted, ink is printed). [spec.md "A look built from a medium"]
- Video facts [look.md]:
  - Full-screen linear gradients band under H.264; use a radial gradient or a solid fill.
  - An accent at 5% opacity disappears in compression; use 15–25% for atmosphere.
  - Grain, blur and vignette go through `hyperframes media-treatment`, never CSS filters.
- Kurzgesagt's page confirms only the mix (vector, pixel illustration and infographics; 2D flat animation with 3D elements where needed); it gives no numbers. [kurzgesagt.org]
- **Adopt as:** a LOOK line per video in the storyboard.

### 9. Add render-time motion blur to fast moves
- 6–12 px for text-sized elements, 15–20 px for full-frame moves, along the real path, on the move's own ease. [motion.md]
- `data-motion-blur="on"` on the composition root does this in HyperFrames. Remotion has `@remotion/motion-blur`. Cost varies and was higher than capture on two real films.
- **Adopt as:** an opt-in flag on transition scenes only.

### 10. Review the way a stranger sees it, then ban what you find
- `hyperframes check` warns on `text_below_floor`, `dead_stretch` (over 3 s with nothing changing), `line_unread` and `first_frame_empty`.
- `snapshot --review` writes sheets with a strip across every cut (−0.2 s to +0.2 s) and the beat frames at 360 px. [review.md]
- Describe each beat frame in one sentence as a stranger would; an object you would have to explain is a P0.
- Name every default the frames show, add it to the film's BANNED line, and fix it. A busy film loses a third of its motion.
- **Adopt as:** cut-strip and phone-width stills in our pre-release check, plus a BANNED line in each storyboard.

## 2. What the leading skills do that ours might not

Our reference is `animated-talk-video/references/rules.md`.

| Skill, file | Technique | Our gap |
|---|---|---|
| `heygen-com/hyperframes`, `.claude/skills/motion-doctrine/SKILL.md` and `scripts/seam-gate.mjs`, `seam-stamp.mjs` | Write a vector ledger (`ledger.json`: exit and entry direction per seam), stamp the seams from it, then verify numerically. The checks cover exit still moving at the cut, entry mid-flight, matched speed, zero overlap (no dissolve) and the Z scale-sign rule. One film uses one dominant direction ("the current"). | We pick a style per scene, not a ledger. |
| `hyperframes/references/motion.md` | Ease by role; exits 40–50% shorter; overlap 30–50%; stagger values; transition table (zoom through a button, object becomes the world, whip, iris, dip cut, blur swap). | Uniform ease and duration. |
| `hyperframes/references/spec.md` | Words become numbers ("premium" is satin paper at 2% grain); a BANNED-by-default list; hero at least 40% of frame. | No banned list; no composition numbers. |
| `hyperframes/references/review.md` | `snapshot --review` strips across cuts and a phone-width sheet; P0/P1/P2 notes in a fixed line format; fresh-eyes sub-agent given only the storyboard and sheets. | Our pre-release check does not look at cuts or phone width. |
| `hyperframes/references/types/character.md`, `registry/components/stop-motion-cadence` | Keyed-state rig, line boil, stepped-time driver. | Figures are static art moved as one block. |
| `remotion-dev/skills`, `remotion-markup/transitions.md`, `light-leaks.md`, `motion-blur.md` | `TransitionSeries.Overlay` plays an effect over the cut without shortening the timeline; light leak overlay; blur sampled at fractional frames. Mostly mechanics, little craft guidance. | Only worth borrowing if we move to Remotion. |
| `awesomeclaude.ai` "Flat vector explainer" | Stagger 2–4 frames; transition carried by a shape that grows to fill the frame; four to five flat colours; no outlines thinner than 3 px at 1080p. | Useful starting numbers, but see the conflict below. |

**Conflicts to resolve.** awesomeclaude suggests overshoot easing `cubic-bezier(0.34, 1.56, 0.64, 1)` settling in 12 frames. HyperFrames' doctrine bans `bounce.out` and `elastic.out` but allows `back.out(1.4–1.7)`. IBM says avoid bounces. HyperFrames' spring guide says damping 0.7–0.85 reads premium and below 0.3 is a cartoon. For a clinical study with participants, keep to damping 0.7–0.85 or a small `back.out`. *(inference)*

## 3. Source notes

**Read directly (primary).**
- **HyperFrames repo** (`heygen-com/hyperframes`, main, fetched 25 Nov 2026). Skills under `skills/hyperframes/references/`; seam skills under `.claude/skills/` (marked internal in their metadata). The repo ships presets, a registry of components and a `check`/`snapshot` CLI. Best single file for us: `motion.md`.
- **Remotion** (`remotion-dev/skills`). Official skill pack. It forbids CSS animations (frame-driven `interpolate`/`spring` only).
- **IBM flat illustration usage** gives the animation limits quoted above.
- **Wikipedia, twelve principles** is a secondary summary of Thomas and Johnston.
- **Flutter Easing docs** list Material's named curves; I confirmed the emphasized-decelerate control points from a search snippet, not the page body.

**Health-specific guidance.**
- **Harvard Chan** recommends short chunks with clear headings, edited captions and transcripts, and audio description of important visuals.
- **ODPHP health literacy guidance** warns that "busy, bright, or animated graphics can be distracting and are often mistaken for advertisements", and says visuals should support the text, not decorate it. This pulls against heavy motion, so keep the ambition modest.
- **O'Hare et al. systematic review** (38 controlled trials, 29 of them cartoon animation) found knowledge gains in 19 of the 30 studies that measured it, with weaker evidence on attitudes. It raises a concern about surface-level learning. It says nothing on motion style.

**Searched but not read, or unhelpful.**
- **Moritz Kremb:** no posts found.
- **MindStudio** (20 Apr 2026) describes "Hyperframes" as a hosted API platform needing an account and API key. That does not match the open-source, locally rendered, Apache-2.0 project in the repo. I would not rely on it.
- **LottieFiles/motion-design-skill, iart-ai/motion-skills, rohitg00/motion-graphics:** seen only as search listings; not verified.
- **School of Motion:** no explainer-specific article found. Adobe, Superside and similar principle lists were seen as snippets only.
- **NHS or Cancer Research UK animation standards:** none found.
- **Kurzgesagt:** no public numeric style guide found.

# Visual critic: brief for the subagent

Dominik's request (5 Dec 2026): "spin up a critic subagent that will always look at each [visual] and ask itself ... is it doing the things that my principles say these things should be doing." The critic runs twice per video: on `review/shot-list.md` before the build, and on the rendered stills (every 2-3 s, with `words.tsv`) before he sees a draft. It is a different model family from the builder. It writes `review/visual-critic-<stage>.md` and never edits the video.

## Read first

1. the `designing-visuals-for-learning` skill, `references/principles.md` (six design tasks, "What Animation Is For").
2. the `designing-instructional-videos` skill (review gate).
3. `animated-talk-video` `SKILL.md`, "His repeated comments", and rule N82 in `references/rules.md`.
4. The script, and his comments for this video if any (`review/framejam-*.md`).

## For every shot, answer in one row

| field | question |
|---|---|
| words | What is the voice saying here (quote)? |
| job | What is this visual's job at these words: direct attention to the thing named, show a relationship, show a process step by step, give evidence, or make a personal connection? If none, say "no job". |
| learns | What can the viewer learn from the picture that the voice alone does not give? (His test: the picture tells a parallel story that magnifies the words.) |
| attention | Does the change since the last shot point at what the voice is naming? Can the viewer track what changed (same scene growing or highlighted), or is it a cut that throws away their place? Any competing focal points? |
| pace | Is the story unfolding at the speed of the explanation? Does it hold long enough to read and inspect (key words, section cards 1.5-2 s, diagrams), and does it avoid freezing while the voice moves on? |
| fit | Does the picture show exactly what is said, when it is said (not earlier, not after, not a near-miss)? Is it repeated from elsewhere without reason? |
| legible and aligned | Rules D30-D32: is every word readable at phone size at its rendered size (including text inside pictures and widgets)? Do pictures and groups share an axis, do arrows reach their targets, is there unexplained empty space? Every hand-drawn SVG picture checked at full size: recognisable at once, deliberate-looking, not crude? If not, name the fallback (real image, house-style generated illustration, redrawn SVG). Does each picture have character (an illustration for a scene, not a bare icon standing in for one)? Did a fix restyle a picture he had not complained about? Any drawn book that should be a real cover? Any bold sentence (names and short labels only)? |
| verdict | keep / fix: the concrete fix (what to show, at which word, what stays on screen). |

## Then, for the whole video

- The three worst stretches for attention, with times.
- Sections whose pictures repeat or drift away from the words.
- Section changes: is there a section card and a 1.5-2 s pause at each?
- Anything on his repeated-comments list.

Be strict: "no job" and "cut that loses the viewer" are failures, not style notes. Report in the first lines how many shots are fixes and the worst three.

# Visual critic: brief for the subagent

Dominik's request (5 Dec 2026): "spin up a critic subagent that will always look at each [visual] and ask itself ... is it doing the things that my principles say these things should be doing." The critic runs twice per video: on `review/shot-list.md` before the build, and on the rendered stills (every 2-3 s, with `words.tsv`) before he sees a draft. It is a different model family from the builder: Gemini 4 Neon (T3 provider `antigravity`, `gemini-4-neon`), also for script critique and fact-check passes; never Sol (Dominik, 10 Dec 2026: "stop using sol for reviews - let's use neon instead it's a really good video script judge model"). It writes `review/visual-critic-<stage>.md` and never edits the video.

## Read first

1. the `designing-visuals-for-learning` skill, `references/principles.md` (six design tasks, "What Animation Is For").
2. the `designing-instructional-videos` skill (review gate).
3. `animated-talk-video` `SKILL.md`, "His repeated comments", and rule N82 in `references/rules.md`.
4. The script, and his comments for this video if any (`review/framejam-*.md`).
5. Rules D33-D46 in `references/rules.md` (the measured numbers below come from them).

## Scope and viewing (11 Dec 2026, after Day 12 v2: the critics passed what he then called "tiny text" and asked for more "Illustration" credits)

- **Every scene, every round.** The 9 Dec principle "never restyle the pictures he did not complain about" limits what the builder changes for taste. It does not limit what you report: measure and report every scene each round, changed or not.
- **Delivery size, one still at a time.** Open each still at delivery size (1280x720 or larger) on its own, and once more at 640 px wide for phone. Never judge legibility, fill or padding from a contact sheet or thumbnails.
- **His history.** Before writing, grep `~/.framalade/reviews/rev_*.json` for this series (`title`) and list each of his past comments that the draft repeats, with day, date and his words. A repeat is a blocker.

## For every shot, answer in one row

| field | question |
|---|---|
| words | What is the voice saying here (quote)? |
| job | What is this visual's job at these words: direct attention to the thing named, show a relationship, show a process step by step, give evidence, or make a personal connection? If none, say "no job". |
| learns | What can the viewer learn from the picture that the voice alone does not give? (His test: the picture tells a parallel story that magnifies the words.) |
| attention | Does the change since the last shot point at what the voice is naming? Can the viewer track what changed (same scene growing or highlighted), or is it a cut that throws away their place? Any competing focal points? |
| pace | Is the story unfolding at the speed of the explanation? Does it hold long enough to read and inspect (dwell formula in D41; section cards per D39), and does it avoid freezing while the voice moves on? |
| fit | Does the picture show exactly what is said, when it is said (not earlier, not after, not a near-miss)? Is it repeated from elsewhere without reason? |
| legible and aligned | Rules D30-D34, D36-D38, D42: is every word readable at phone size at its rendered size (including text inside pictures and widgets)? Do pictures and groups share an axis, do arrows reach their targets, is there unexplained empty space? Every hand-drawn SVG picture checked at full size: recognisable at once, deliberate-looking, not crude? If not, name the fallback (real image, house-style generated illustration, redrawn SVG). Does each picture have character (an illustration for a scene, not a bare icon standing in for one)? Did a fix restyle a picture he had not complained about? Any drawn book that should be a real cover? Any bold sentence (names and short labels only)? |
| measured | Delivered px, not authored px: largest and smallest text; content fill % of the safe area (x 120-1800, y 70-990); credits present (text, position, already named by the voice or an earlier screen?); arrow stroke px; hold after the last arrival against the dwell formula (1.0 s + 0.3 s per new word + 0.5 s per new node; 4 s for a screenshot or chart); for a section card, picture yes/no. |
| larger, emptier | "Could this text be 1.5x larger without crowding?" If yes, it is a fix, whatever the floor says. "What is the biggest empty area, and does it have a job?" If it has none, it is a fix (D34). |
| verdict | keep / fix: the concrete fix (what to show, at which word, what stays on screen). |

## Then, for the whole video

- The three worst stretches for attention, with times.
- Sections whose pictures repeat or drift away from the words.
- Cards and transitions: every section card has a picture (40% of the frame or more), a centred title and a hold of max(2.5 s, 1.2 s + 0.3 s per word), with a 1.5-2 s voice pause; every scene change and every state change that keeps shared elements animates them rather than cutting (D39, D40).
- Anything on his repeated-comments list.
- Sound and captions (D45, D46): play the delivered MP4 with sound at three points (about 1:30, the middle, the last minute) and check the picture changes at the words that name it; check no caption text is drawn in the picture when the player has its own captions. Any drift or burned caption is a blocker.

## Banned findings

- Never recommend adding a credit, a source line or a caption, and never use a credit as a layout reference ("81 px clear above Illustration").
- Any "Illustration", "schematic", "context:", "motif", "teaching example", "Day N" or other production wording on screen, any caption saying what a picture is or means, and any credit outside the bottom-right slot or after the voice has named the source is a blocker (D38).

Be strict: "no job" and "cut that loses the viewer" are failures, not style notes. Report in the first lines how many shots are fixes and the worst three.

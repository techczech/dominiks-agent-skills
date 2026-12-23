---
name: animating-a-song
description: Use when making an animated film of a finished song or other recording with code (canvas, SVG, Blender or similar): timing the words, planning the staging and jokes, moving characters so that they stand, reach and hold properly, adding sung lyrics, rendering, and answering notes on a cut.
---

# Animating a song

Make a film that a stranger can follow with the sound off, and that gives them a reason to watch it again. You write a program that draws any moment of the recording, and a renderer turns the moments into pictures.

The method comes from the films at [The Thinking Sands](https://thinkingsands.fyi), which are drawn by AI models and directed by a person. [One song filmed four ways](https://thinkingsands.fyi/evolution/) shows what changed between attempts. For the words and the recording itself, use [writing-songs-to-explain-ideas](https://github.com/techczech/dominiks-agent-skills/tree/main/media/writing-songs-to-explain-ideas).

## 1. Time the recording

1. Find the exact recording that will be released and work against that file. Titles and file names mislead, so compare the audio.
2. Get a start time for every sung word. A speech recogniser with word times is a good first draft. Then correct it against the written words and by ear. Recognisers invent words in instrumental passages and after the last line.
3. Save the lines as in `assets/words.json`: when the line ends, the words, and when each word starts, in seconds.
4. Write down who sings each line, along with answers, overlaps, pauses, solos and the tail. Go by the recording, not the lyric sheet, which only shows what was asked for. Mark anything you could not settle by ear and tell the person.

If you cannot listen to audio, say so. Use separated voices, loudness and the word times as evidence, and ask the person to confirm who sings what.

## 2. Plan the story

- **Give the song a physical problem.** In a song about how a language model decides which words matter to one another, the words stand on a pair of scales and tip it. In a love song for two chatbots who remember only what is written down, he has one pocket and two cards. Someone who has never heard of the subject should be able to follow what is going wrong.
- **When a line says somebody does something, show them doing it**, and show what it causes.
- **Change the picture when a line repeats.** Bring the earlier image back with something altered. If a couple sit in a window for the first refrain, leave one side of the window empty for the last.
- **Add a second story in the background.** Look for a phrase that could mean two things, someone who takes the singer literally, or a person at the back with a problem of their own. Set it up early, change it midway, and bring it back later.
- **Match the scale of each scene to the music.** A chorus can fill a theatre, while a quiet duet can stay close on one character checking the back of a card. Save the busiest action for instrumental passages, and do not fill a silence.

Write a list of shots: the time, what happens, who reacts, where the camera is and why. Each shot changes one thing. Leave each reaction on screen long enough to be seen.

Cast it from characters who already exist in the series, if there is one. Ask before inventing a new one.

## 3. Try the hard part first

Before building everything, make two or three moving excerpts of 10 to 15 seconds: one with physical contact, one quiet reaction and one busy passage. Show them and settle the look and the rhythm. Then make a complete rough cut, however plain. You can only spot pacing problems once you watch the whole film.

`assets/stage.html` is a working example with two singers, a card that changes hands and sung words. Copy it, `assets/words.json` and `scripts/render.mjs` into the film's own folder and replace the contents:

```sh
npm i playwright && npx playwright install chromium     # ffmpeg is needed too
node render.mjs stage.html song.mp3 words.json draft-1 --stills 1,2.8,5 --size 960x540
node render.mjs stage.html song.mp3 words.json draft-1 --check 1,2.8,5
node render.mjs stage.html song.mp3 words.json draft-1 --size 960x540
```

The example lasts six seconds. To try it as it is, use any sound file at least that long.

**Every picture is worked out from the time alone.** Do not add to a position from one picture to the next, and do not use unseeded random numbers or the clock. Then any moment can be drawn by itself, checked and drawn again. `--check` catches most pictures that depend on what came before, at the times you give it.

For rooms the camera can move through, read [Built rooms](references/built-rooms.md).

## 4. Make them act

Read [Standing, reaching and holding](references/standing-reaching-holding.md) before drawing people. Most notes on these films have been about feet that slide, arms that stretch, hands that do not hold and faces that look the wrong way.

Three habits prevent most of it:

- Limbs have a fixed length. If a hand cannot reach, the person leans or steps.
- Everything rests on something that belongs in the room, or is held.
- Listeners look at the singer, or at what has just happened, with their mouths closed.

## 5. Words on the screen

Make two editions from the same timing. One has the sung words in the picture, for silent viewing on social media. The other is clean, with captions in a separate file (`--no-words`; the renderer writes `captions.vtt`).

- Put the words under the picture, not over faces or jokes.
- Do not show a punchline before it is sung. Split the line there.
- Signs and labels in the scene stay in both editions. If the picture already tells the joke, remove the label.
- Check the smallest text on a phone.

## 6. Check before showing

Watch the complete film, or go through it at two-second intervals and then more closely around every contact, turn and cut. If you can look only at stills, say so.

1. With the sound off, can you follow the story and tell who is singing?
2. Do mouths move only for the person singing, on their words?
3. Are feet planted, limbs the right length and objects supported at the start, middle and end of each contact?
4. Look at the pictures on both sides of every cut. Does anyone jump, or change what they are holding?
5. Does the sound match the original recording at the start, in the middle and at the end?
6. Is the last syllable there, and are the closing credits on screen long enough to read?

Fix any faults you find first, so the reviewer can focus on the jokes and the story.

## 7. Answer notes

- Show the film in a player that ties each note to a moment. [Framalade](https://github.com/techczech/framalade) does this and passes the notes to an agent.
- Look at the marked picture before deciding what a note means. Then look for the same fault everywhere else in the film.
- Give every version a new folder and keep the old ones. Do not change scenes that were praised.
- With a new version, list each note, what changed and the time to look at. Say plainly which notes you did not answer and why.
- When a film is approved, record which file it is. An approval of the film is not permission to publish it.

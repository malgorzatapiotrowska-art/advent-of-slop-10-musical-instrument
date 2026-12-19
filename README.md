# Keystreak: learn piano one tiny lesson at a time

Day 10 of [Advent of AI Slop](https://advent-of-slop.quesma.com), "Musical instrument".

**Play it:** https://malgorzatapiotrowska-art.github.io/advent-of-slop-10-musical-instrument/

A bite-sized piano course with a mascot called Quaver (an eighth note with opinions). Pick a song, then learn it
a phrase at a time:

- **Find the note**: a note on a treble staff. Tap the matching key.
- **Listen, then play it back**: Quaver plays the phrase and lights up the keys, then you follow the glowing key.
- **Now from memory**: no glow. The bubbles keep only the note colours, which match the dots on the keys.
- **Which one did you hear?**: listen to a phrase and pick it from three look-alikes.
- **Full song**: the last lesson in each unit. Follow along once, then play the whole thing from memory.

You get 5 hearts per lesson, and a wrong note in a memory exercise costs one. Questions you miss come back at
the end. You earn XP, keep a daily streak, and unlock lessons along a winding path. Progress is saved in your
browser. There is also a free-play mode.

Songs: Mary Had a Little Lamb, Twinkle Twinkle Little Star, Jingle Bells, Ode to Joy, Silent Night and the
opening of Für Elise. All are public domain and transcribed by hand into `src/melodies.ts`.

Play with mouse, touch or the computer keyboard: `A`–`'` for the white keys (C4 to F5), and `W E T Y U O P` for
the black keys.

Or plug in a real MIDI keyboard and press **Connect a MIDI keyboard** (on the front page or in free play). The
browser asks for permission once. Web MIDI works in Chrome and Edge and other Chromium browsers; Safari and Firefox
do not support it.

## Sources

- Font: [Nunito](https://fonts.google.com/specimen/Nunito) (SIL Open Font License), via
  [@fontsource-variable/nunito](https://www.npmjs.com/package/@fontsource-variable/nunito).
- Sound: synthesized in the browser with the Web Audio API. No samples.
- Melodies: traditional and public-domain tunes, written out by hand.
- Mascot, staff and everything else: hand-written SVG and CSS.

## How it was made

Built by Claude Opus 5.5 (`claude-opus-5-5`), working as an agent in the Claude app, from a one-line brief: "a
piano learning experience, kinda like Duolingo, with a few melodies to pick from". The agent also tested it with
headless Chromium playthroughs on desktop and phone sizes. It used roughly 200k tokens; this is an estimate, not a
metered count.

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build
```

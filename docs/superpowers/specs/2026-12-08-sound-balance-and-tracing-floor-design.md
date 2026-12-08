# Sound balance, instruments in the Song School, and the Tracing Floor

Decided with Stephen on 2026-12-08 through two rounds of live mockups (`.superpowers/brainstorm/…/sound-v2.html`).

## Why

- The sound controls confuse: closing the turntable lid switches *all* sound off, because the lid and the
  global on/off are the same switch. Visitors need master, music and click notes to be separate.
- The click-note level is a plain range input, far below the rest of the site. It should be a control worth
  touching, in the spirit of the "worst volume slider" threads, but still good UI.
- The Music Room splits one idea across two buildings. The instrument choice belongs on the turntable; the
  playable keyboard isn't pulling its weight.
- The portfolio is a "living city" of product decisions. A building that tells how the site itself was made
  shows that thinking directly to the people it is for.

## Goals

1. **The balance.** The sound dropdown becomes a seesaw: music on one end, click notes on the other, the pivot's
   height is master. The lid sets music only.
2. **Instruments in the Song School.** Piano, harp, organ, chosen with a minimal "drawn in" switch beside
   "on the platter". The Music Room goes.
3. **The Tracing Floor.** A new building, in the Music Room's place on the plan, telling how this site was
   designed and built.
4. **A now-playing marker** in the top bar, leading to the Song School.

## Non-goals

- No playable keyboard (removed with the Music Room; may come back later).
- No choir instrument.
- No new records, no song requests.

## Anti-goals

- A seesaw you can't set precisely, or that hides what each level is. It must read at a glance and work by
  keyboard and screen reader.
- Music and clicks that can't both be loud: the balance must reach every pair of levels.
- The lid silencing click notes, ever.

## Approaches considered

**Sound control.** Round 1: organ stops, a handbell, a music-box comb. Stephen found them generic. Round 2, from
the "worst volume slider" threads (seesaw, pull cord, loudness not in percent): A, a score with hairpins and
*ppp…fff*; **B, the balance (chosen)**; C, bell ropes. Stephen chose B as the coolest, "a bit clunky, we just
have to polish it".

**Instrument picker.** Line symbols, card-model 3D wireframes, a tiny glyph switch. Stephen chose the glyph
switch for its minimalism but said it lacked identity. Round 2: **3a "drawn in" (chosen)**, 3b organ stop tabs.

## Design

### 1. The balance

**Levels (`src/ui/sound.ts`).** Store two absolute levels, `music` and `clicks`, each 0–1. Master is not stored;
it *is* `max(music, clicks)`. The seesaw is a view of those two numbers:

- pivot height = `max(music, clicks)`
- tilt toward the louder side; the quieter side's level is `louder × (1 − |tilt|)`, so a level beam means both
  are equal, and a beam tipped all the way silences the high end.
- Dragging the pivot scales both levels together, keeping their ratio. Dragging an end tilts the beam.
- Every pair of levels can be reached (an anti-goal above).

**Lid.** `lid.set(v)` sets `music` only; the seesaw re-tilts to match. Closing the lid is music 0: clicks keep
playing and the sound chip stays on. Lifting the lid while the sound is off still switches sound on, because
that's a gesture to hear the music.

**On/off chip.** Stays as the mute for everything (`pf.sound`), independent of the levels.

**Migration.** The existing `pf.lid` becomes `music`; `pf.clicks` keeps its value. Defaults stay as now
(music 0.7, clicks 0.3).

**The drawing (in the caret dropdown, widened to ~300px).** A beam on a pivot, drawn in the site's ink hairlines.
The music end carries a small record (it turns while one is playing); the clicks end a small note head. A ball
rolls along the beam to the low end with damped physics, as the mockup did; it is decoration and never sets a
level. Each end is labelled with its level, the pivot with master. Under the music end, a link: **Song School →**,
so music leads visitors to the turntable; when music is at 0, the label reads "music · off, lift the lid in the
Song School".

**Polish over the mockup ("clunky").** Larger hit areas (each end and the pivot about 44px). Dragging an end
moves it with the pointer along the beam's arc, rather than by distance. Levels snap to 5%. The click note plays
when you let go of the clicks end, at its new level. With reduced motion, the beam moves without the rolling ball.

**Accessibility.** Three `role="slider"` controls in the drawing: master (the pivot), music (left end), clicks
(right end), each with arrows/Page/Home/End and an `aria-valuetext` ("music 70%"). Keyboard changes behave like
the drags.

### 2. Instruments in the Song School

- `INSTRUMENTS` and the record's band drop `choir`: piano, harp, organ. A stored `choir` falls back to piano.
- Beside "on the platter" (`SongSchool.tsx`): a three-way switch, each a 22px line glyph plus its name. On
  choosing, the glyph sketches itself in with the pen (stroke-dashoffset), and an overshooting pen underline
  slides under it (as in mockup 3a). Unchosen ones sit in faded ink. The chosen glyph nudges with each melody
  note (`piano.onNote`). Arrow keys move between them (a radio group).
- Remove the Music Room: `src/musicroom/`, `src/app/music-room/`, `src/ui/hands.ts` (only the keyboard used it),
  its e2e test, sitemap and command palette entries. Redirect `/music-room` → `/song-school` (permanent), as was
  done for `/work`.

### 3. The Tracing Floor

In a cathedral, the tracing floor is the plaster floor where the masons drew the plans at full size (York Minster
still has one). Here it is the room where the site's own plans are laid out.

- Takes the Music Room's slot on the plan (`plan.ts`: index 07, same rect beside the Song School), route
  `/tracing-floor`, in the sitemap, the command palette and the smoke test.
- A story page in the existing template: numbered steps, each with its own sketch figure, and outcome numbers in
  vermilion. The steps tell the product decisions behind the site: a portfolio as a building you walk rather than
  a list; the floor plan as navigation; a sound toggle that became a record player; a volume slider that became a
  balance. Then a short "how it's built" note: Next.js, three.js, Web Audio synthesis with no audio files,
  LilyPond scores.
- **Copy is drafted by Claude from the specs and git history, and Stephen edits it.** Numbers will be real counts
  from the repo (e.g. 0 audio files, 20 scores), never invented.

### 4. Now-playing marker

In the top bar, left of the sound chip, when sound is on, music is above 0 and a record is playing: a small
turning record glyph and the record's title, linking to `/song-school`. Title hidden on narrow screens; marker
hidden on the Song School page itself. Reduced motion: the record doesn't turn.

## Left to the builder

- The exact drawing of the beam, record and note head, and the physics constants, within the mockup's look.
- The glyph drawings (the mockup's are a starting point).
- The Tracing Floor's figures, one per step, depicting their own sentence (as the other story pages do).
- Test updates: unit tests for the level maths (every pair reachable, lid only touches music, migration), and
  the e2e smoke routes. Test browsers must never play sound aloud.

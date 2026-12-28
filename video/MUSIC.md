# The tour film's sound

## Music

**"Reunited"** by **Kevin MacLeod** (incompetech.com), ISRC USUAN1200068.
<https://incompetech.com/music/royalty-free/mp3-royaltyfree/Reunited.mp3>

Licence: Creative Commons Attribution 4.0 (CC BY 4.0), <https://creativecommons.org/licenses/by/4.0/>.
It may be used anywhere, including commercially and on social media, with credit. The credit is shown on the
film's end card and under the player on the site; put it in the post too when sharing the film:

> Music: "Reunited" by Kevin MacLeod, incompetech.com (CC BY 4.0)

Why this track: piano and strings at exactly 120 bpm from its first sample, so a beat is half a second and every cut
lands on one (`src/edit.ts`). It is quiet from 20 s, opens up at 38 s, where the run of projects starts, and comes to
its own ending at about 56 s, under the end card.

## Sound effects

Made from arithmetic by `audio/make.ts` (`pnpm sfx`), as the site makes its own music; nothing is sampled, so nothing
needs a licence. `src/sound.ts` says where each one goes. Two rules: a sound is only put to something the viewer can
see happen, and the tuned ones are in C, the music's key.

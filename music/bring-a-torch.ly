% score from Wikipedia, "Bring a Torch, Jeanette, Isabella", https://en.wikipedia.org/wiki/Bring_a_Torch%2C_Jeanette%2C_Isabella
% (the score markup is CC BY-SA 4.0; the music itself is out of copyright)
%raw
\header { tagline = ##f }
\layout { indent = 0 \context { \Score \remove "Bar_number_engraver" } }

global = { \key g \major \time 3/8 }

chordNames = \chordmode { \global \set ChordNames.midiInstrument = #"acoustic guitar (nylon)"
  g,4.\p | e,:min | a,:min | d,:7 |
  g, | e,:min | a,4:min d,8:7 | g,4 s8 |
  g,4. | g, | g, | d,:4 |
  c, | g, | a,:min7 | d,:7 | e,4:min s8 | d,4 s8 |
  g,4. | d, | d,:7 | e,4:min6 s8 | c,4 s8 |
  g,4. | d,:7 | \set chordChanges = ##t g,~ | g,8 s4 \bar "|."
}

soprano = \relative c'' { \global \autoBeamOff \set Staff.midiPanPosition = -1 \set midiInstrument = "violin"
  d4 g,8 | g [(fis)] g | a b c | b4 a8 |
  d4 g,8 | g [(fis)] g | a b a | g4 r8 |
  d'4 d8 | d c b | b a g | \slurDotted g4 (fis8) |
  e fis g | d4 d8 | c'4 c8 | b4 a8 | g4 r8 | a4 r8 |
  b c b | a4 d8 | b4 a8 | g4 r8 | a4 r8 |
  b c b | a4 d8 | g,4.~ | g8 r4 \bar "|."
}

alto = \relative c'' { \global \set Staff.midiPanPosition = -0.5 \set midiInstrument = "viola"
  g4 d8 | e4 e8 | g g e | fis4 fis8 |
  g4 d8 | e4 e8 | g fis fis | d4 r8 |
  g4 g8 | g8 g g | d d cis | d4 d8 |
  d (d) d | c4 b8 | c4 e8 fis4 fis8 | g4 r8 | g4 r8 |
  g g g | g fis fis | fis4 fis8 | e4 r8 | g4 r8 |
  g g g | g fis fis | d4.~ | d8 r4 \bar "|."
}

tenor = \relative c' { \global \set Staff.midiPanPosition = 0.5 \set midiInstrument = "cello"
  b4 b8 | b4 b8 | e8 d c | d4 d8 |
  d4 d8 | b4 b8 | e d c | b4 r8 |
  d4 e8 | d d d | g, a a | a4 a8 |
  g (g) g | g (fis) g | e (a) c | c4 d8 | d4 r8 | e4 r8 |
  d e d | c4 c8 | b4 b8 | b4 r8 | cis4 r8 |
  d8 e d | c4 c8 | b4.~ | b8 r4 \bar "|."
}

bass = \relative c' { \global \set Staff.midiPanPosition = 1 \set midiInstrument = "contrabass"
  g4 fis8 | e4 d8 | c b a | d4 c8 |
  d4 d8 | e4 d8 | c d d | g4 r8 |
  b4 c8 | b a g | g fis e | d4 d8 |
  c (c) b | a4 g8 a4 a8 | d4 c8 | b4 r8 | c4 r8 |
  d d d | d4 d8 | dis4 dis8 | e4 r8 | a,4 r8 |
  d d d | d4 d8 | g4.~ | g8 r4 \bar "|."
}

verseOne = \lyricmode {
  Un flam -- beau, Jean -- nette, I -- sa -- bel -- le,
  un flam -- beau, cou -- rons au ber -- ceau!
  C'est Jé -- sus, bon -- nes gens du ha -- meau,__
  le Christ est né, Ma -- rie ap -- pel -- le:
  Ah! Ah! Ah! Que la mère est bel -- le,
  Ah! Ah! Ah! Que l'en -- fant est beau.
}

verseTwo = \lyricmode {
  Bring a torch, Jean -- ette, I -- sa -- bel -- la,
  bring a torch,_to the crad --__ le run!
  It is Je -- sus, good folk of the village,
  "" Christ is born and Mar -- ry's cal -- ling:
  Ah! Ah! Beau -- ti -- ful is the Mo -- ther!
  Ah! Ah! Beau -- ti -- ful is Her Son!
}

\score {
  \new ChoirStaff <<
    \new ChordNames \chordNames
    \new Staff \with { \consists "Merge_rests_engraver" }
    <<
      \new Voice = "soprano" { \voiceOne \soprano }
      \new Voice = "alto" { \voiceTwo \alto }
    >>
    \new Lyrics \lyricsto "soprano" \verseOne
    \new Lyrics \lyricsto "soprano" \verseTwo
    \new Staff \with { \consists "Merge_rests_engraver" }
    <<
      \clef bass
      \new Voice = "tenor" { \voiceOne \tenor }
      \new Voice = "bass" { \voiceTwo \bass }
    >>
  >>
  \layout { }
  \midi {
    \tempo 4. = 66
    \context { \Score midiChannelMapping = #'instrument }
    \context { \Staff \remove "Staff_performer" }
    \context { \Voice \consists "Staff_performer" }
  }
}

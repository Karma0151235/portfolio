% score from Wikipedia, "Praise to the Lord, the Almighty", https://en.wikipedia.org/wiki/Praise_to_the_Lord%2C_the_Almighty
% (the score markup is CC BY-SA 4.0; the music itself is out of copyright)
%raw
\header { tagline = ##f }
\layout { indent = 0
  \context { \Score \remove "Bar_number_engraver" }
  \context { \Voice \remove "Dynamic_engraver" }
}
global = { \key g \major \time 3/4 }

soprano = \relative c'' {
  \global \autoBeamOff \set Staff.midiInstrument = "church organ"
  \repeat volta 2 { g4 g d' | b4. a8 g4 | fis e d | e fis g | a2. | g2.\fermata | }
  d'4 d d |e2.\fermata |
  b4. c8 d4 | d4. c8 b4 | a2.\fermata |
  d,4 e fis | g a b | a2. | g2.\fermata \bar "|."
}

alto = \relative c' {
  \global
  \repeat volta 2 { d4\mf e d | g fis e | d c b | c c e | g (fis8 e fis4) | g2. | }
  g4 fis g | g2. |
  g4. g8 fis4 | g4. e8 g4 | fis2. |
  d4 c c | b d d | d2. | b2. \bar "|."
}

tenor = \relative c' {
  \global
  \repeat volta 2 { b4\mf b a | d4. c8 b4 | b g g | g d' d | d2. b2. | }
  b4 a b | c2. |
  d4. c8 a4 | b4. c8 d4 | a2. |
  g4 g a | g fis g | g ( fis8 e fis4) | g2. \bar "|."
}

bass = \relative c {
  \global
  \repeat volta 2 { g'4\mf e fis | g d e | b c g | e' d g, | d'2. | g2. | }
  g4 d g, | c2. |
  g'4. e8 d4 | g,4. a8 b4 | d2. |
  b4 c a | e' d g, | d'2. | g,2. \bar "|."
}

verse = \lyricmode {
  Lo -- be den Her -- ren, den mäch -- ti -- gen Kö -- nig der Eh -- ren,
  Kom -- met zu -- hauf,
  Psal -- ter und Har -- fe, wacht auf,
  las -- set den Lob -- ge -- sang hö -- ren!
}
verseR = \lyricmode { mei -- ne ge -- lie -- be -- te See -- le, das ist mein Be -- geh -- ren. }

\score {
  \new ChoirStaff <<
    \new Staff \with { midiInstrument = "choir aahs" }
    <<
      \new Voice = "soprano" { \voiceOne \soprano }
      \addlyrics \verse
      \addlyrics \verseR
      \new Voice = "alto" { \voiceTwo \alto }
    >>
    \new Staff \with {
      midiInstrument = "choir aahs"
    } <<
      \clef bass
      \new Voice = "tenor" { \voiceOne \tenor }
      \new Voice = "bass" { \voiceTwo \bass }
    >>
  >>
  \layout { }
}
\score { \unfoldRepeats { << \soprano \\ \alto \\ \tenor \\ \bass >> }
  \midi {
    \tempo 4=108
  }
}

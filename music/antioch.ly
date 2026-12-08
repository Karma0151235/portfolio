% score from Wikipedia, "Joy to the World", https://en.wikipedia.org/wiki/Joy_to_the_World
% (the score markup is CC BY-SA 4.0; the music itself is out of copyright)
%raw
% Source: Lowell Mason, "The Modern Psalmist" (1839), No. 144
%   https://archive.org/details/modernpsalmistco00maso/page/143/mode/1up
% Also: http://cantorion.org/music/3710/Joy-to-the-World-Voice-SATB
\header { tagline = ##f }
\layout { indent = 0
  \context { \Score \remove "Bar_number_engraver" }
  \context { \Voice \remove "Dynamic_engraver" }
}
global = { \key d \major \numericTimeSignature \time 2/4 \autoBeamOff}

soprano = \relative c'' { \global
  d4 cis8. b16 | a4. g8 | fis4 e | d4.
  a'8 | b4. b8 | cis4. cis8 | d2~ | d4. \bar "" \break
  \repeat unfold 2 { d8 | d [cis] b [a] | a8. [g16 fis8] } \bar ""
  fis8 | fis fis fis fis16 [g] | a4. \bar ""
  g16 [fis] | e8 e e e16 [fis] | g4.
  fis16 [e] | fis8\( d'4\) b8 | a8. [g16] fis8 g | fis4 e | d2 \bar "|."
}

alto = \relative c' { \global
  fis4 a8. g16 | fis4. e8 | d4 cis | d4.
  a'8 g4. g8 | e4. e8 | fis2~ | fis4.
  \repeat unfold 2 { fis8 | fis [a] g [fis] | fis8. [e16 d8] }
  d8 | d d d d16 [e] | fis4.
  e16 [d] | cis8 cis cis cis16 [d] | e4.
  d16 [cis] | d8 \(fis4\) g8 | fis8. [e16] d8 e | d4 cis | d2 \bar "|."
}

tenor = \relative c' { \global
  d4 d8. d16 | d4. b8 | a4. g8 | d4.
  d'8 | d4. d8 | a4. a8 | a2~ | a4.
  r8 | R2*4 | r4
  r8 a8-. | a-. a-. a-. a-. | a2~ | a2~ | a4.
  d8\ppp | d4. b8 | a4 a8 [g] | fis2 \bar "|."
}

bass = \relative c {
  \global
  d4 d8. d16 | d4. g,8 | a4 a | d4.
  fis8 | g4. g8 | a4. a8 | d,2~ | d4.
  r8 | d,4 r | d r | d r | d r |
  r r8 d'8-. | d-. d-. d-. d-. | a'4.
  a,8-. | a-. a-. a-. a-. | d4.
  d8 | d4. g,8 | a4 a | d2 \bar "|."
}

verse = \lyricmode {
  Joy to the world, the Lord is come!
  Let earth re -- ceive her King;
  Let ev' -- ry heart pre -- pare Him room,
  \repeat unfold 2 { And heav'n and na -- ture sing, }
  and hea -- ven, and hea -- ven and na -- ture sing.
}

\score {
  \new ChoirStaff <<
    \new Staff \with { midiInstrument = "trumpet" }
    <<
      \new Voice = "soprano" { \voiceOne \soprano }
      \new Voice = "alto" { \voiceTwo \alto }
    >>
    \new Lyrics \with { \override VerticalAxisGroup #'staff-affinity = #CENTER }
      \lyricsto "soprano" \verse
    \new Staff \with { midiInstrument = "trombone" \consists "Merge_rests_engraver" }
    <<
      \clef bass
      \new Voice = "tenor" { \voiceOne \tenor }
      \new Voice = "bass" { \voiceTwo \bass }
    >>
  >>
  \layout { }
  \midi { \tempo 4=102 }
}

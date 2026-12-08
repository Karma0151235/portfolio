% score from Wikipedia, "When I Survey the Wondrous Cross", https://en.wikipedia.org/wiki/When_I_Survey_the_Wondrous_Cross
% (the score markup is CC BY-SA 4.0; the music itself is out of copyright)
<< <<
\new Staff { \clef treble \time 3/2 \partial 2 \key d \major \set Staff.midiInstrument = "flute" 
             \omit Staff.TimeSignature \set Score.tempoHideNote = ##t \override Score.BarNumber #'transparent = ##t
  \relative c'
  << { d2 | fis( g) e | d1 fis2 | a1 b2 | a1 a2 | d1 cis2 | \break
  b1 a2 | a( g) fis | fis( e) \breathe \bar"||" e | a1 b2 | cis1 a2 |
  d( fis,) gis | a1 d,2 | g1 fis2 | e1 d2 | d4( e fis2) e | d1 \bar"|." } \\
  { d2 | d1 cis2 | d1 d2 | d1 d2 | d4( e fis2) e | d( g2.) fis4 |
  fis2( e) fis | cis1 d2 | d( cis) cis4( b) | a2( e') e4( d) | cis( e a g!) fis( e) |
  d1 d2 | cis1 d4( cis) | b2.( cis4) d2 | b1 b2 | a( d) cis | d1 } >>
}
\new Staff { \clef bass \key d \major \set Staff.midiInstrument = "flute" \omit Staff.TimeSignature
  \relative c
  << { fis2 | a( b) a4( g) | fis1 a2 | a1 g2 | a( fis4 g) a2 | a( g) a |
  b( cis) d | a1 a2 | a1 e4( d) | cis( e a2) gis | a1 a4( g) |
  fis2( b) b | a2.( g4) fis2 | g( b) a | g2.( fis4) e2 | fis4( g a2) a4( g) | fis1 } \\
  { d2 | d( g,) a | d1 d2 | fis1 g2 | fis( d) cis | b1 a2 |
  g( g') fis | e1 d2 | a1 a2 | a( cis) e | a1 a,2 |
  b1 e2 | a,1 b2 | <e e,>1 fis,2 | g1 gis2 | a1 a2 | d1 } >>
}
>> >>
\layout { indent = #0 }
\midi { \tempo 2 = 68 }

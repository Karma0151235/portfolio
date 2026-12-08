% score from Wikipedia, "Holy, Holy, Holy! Lord God Almighty", https://en.wikipedia.org/wiki/Holy%2C_Holy%2C_Holy%21_Lord_God_Almighty
% (the score markup is CC BY-SA 4.0; the music itself is out of copyright)
<< <<
\new Staff { \clef treble \time 4/2 \key d \major \set Staff.midiInstrument = "church organ" \omit Staff.TimeSignature \set Score.tempoHideNote = ##t \override Score.BarNumber  #'transparent = ##t
  \relative c'
  << { d2 d fis fis | a1 a | b1 b2 b | a1 fis \bar"||"
  a2. a4 a2 a2 | d1 cis2 a | e a b2. a4 | a\breve \bar"||"
  d,2 d fis fis | a1 a | b2. b4 b2 b | a1 a | \bar"||" 
  d1 a2 a | b1 fis | g2 e e2. d4 | d\breve \bar"|." } \\
  { a2 a d d | cis( e) d( cis) | b( cis) d e | fis1 d |
  e2 e fis e | d( e) e fis | e cis d2. cis4 | cis\breve |
  a2 a d d | cis( e) d( cis) | b( cis) d e | fis1 d |
  d1 d2 d | d1 d2( c) | b b cis2. d4 | d\breve } >>
}
\new Lyrics \lyricmode { 
}  
\new Staff { \clef bass \key d \major \set Staff.midiInstrument = "church organ" \omit Staff.TimeSignature
  \relative c
  << { fis2 fis d d | e( g) fis( a) | g( a) b cis | d( a) a1 |
  a2 a a a | fis( gis) a a | cis a gis2. a4 | a1( g!) |
  fis2 fis d d | e( g) fis( a) | g a b cis | d( a) fis1 |
  fis2( g) a c | b1 a | g2 g g2. fis4 | fis\breve } \\ 
  { d2 d b b | a1 d | g, g'2 g | d1 d |
  cis2 cis d cis | b1 cis2 d | e e e2. a,4 | a\breve |
  d2 d b b | a1 d | g,2. g4 g'2 g | d1 d |
  b fis2 fis | g1 d' | g,2 g a2. d4 | d\breve } >>
}
>> >>
\layout { indent = #0 }
\midi { \tempo 2 = 90 }

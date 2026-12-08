% score from Wikipedia, "Nun bitten wir den Heiligen Geist", https://en.wikipedia.org/wiki/Nun_bitten_wir_den_Heiligen_Geist
% (the score markup is CC BY-SA 4.0; the music itself is out of copyright)
<< <<
\new Staff { \clef treble \time 2/2 \key f \major \set Staff.midiInstrument = "church organ" \set Score.tempoHideNote = ##t \override Score.BarNumber  #'transparent = ##t
  \relative c'
  << { \cadenzaOn f1 g2 g f1 d2 c d e f1 \bar"|"
  a2 c d c a f d e f1 \bar"|"
  a2 a a g a1 f2 f g g a1 f \bar"|"
  g2 g a1 f d g f2 e d1 c \bar"|" 
  d4. d8 e2 f\breve \bar"|." } \\
  { c2. d4 es2 es d a bes c bes1 a
  f'2 f f f f c d c c1
  f2 f f e f1 d2 c d e f1 d
  d2 e f1 d bes d c2 c1 b2 c1
  f,4. f8 c'2 a\breve } >>
}
\new Lyrics \lyricmode {
Nun1 bit2 -- ten wir1 den2 hei -- li -- gen Geist1
um2 den rech -- ten Glau -- ben al -- ler -- meist,1
daß2 er uns be -- hü1 -- te2 an un -- serm En1 -- de,
wenn2 wir heim1 -- fahrn aus die -- sem2 E -- len1 -- de.
Ky4. -- ri8 -- e2 -- leis!1
}
\new Staff { \clef bass \key f \major \set Staff.midiInstrument = "church organ"
  \relative c'
  << { a1 c2 c a f1 f2 f g c,1
  c'2 a bes a c a g g f1
  c'2 c c c c1 bes2 f4.( a8) g2 c c1 bes 
  b2 c c1 bes f bes a2 g g1 g 
  bes4. a8 g2 f\breve } \\
  { f1 c2 c d1 bes2 a bes g f1
  f'2 f bes, f' f, a bes c f,1 
  f'2 f f c f1 bes,2 a b c f,1 bes
  g2 c f,1 bes bes g a4. bes8 c2 g1 c
  bes4. bes8 c2 f,\breve } >>
}
>> >>
\layout { indent = #0 }
\midi { \tempo 2 = 120 }

% score from Wikipedia, "In dulci jubilo", https://en.wikipedia.org/wiki/In_dulci_jubilo
% (the score markup is CC BY-SA 4.0; the music itself is out of copyright)
%raw
% from https://www.bach-chorales.com/BWV0368.htm
\header { tagline = ##f arranger = "J. S. Bach (BWV 368)" }
%\paper { paper-width = 260\mm }
\layout { indent = 0 \set Score.tempoHideNote = ##t
  \context { \Score \remove "Bar_number_engraver" }
  \context { \Voice \remove "Dynamic_engraver" }
}

global = { \key f \major \time 3/4 \partial 4 }

soprano = \relative c' { \global \set midiInstrument = "flute"
  f4\ff | \repeat unfold 2 { f2 f4 | a2 bes4 | c2 (d4 | c2.) | }
  \repeat unfold 2 { c2 d4 | c2 bes4 | a4. (bes8 a g) | f2
  f4 | g2 g4 | a2 g4 | f2 (g4 | a2.) | }
  d,2 d4 | e2 e4 | f8 (e f g a bes | c2.) |
  a2 a4 | g2 g4 | f2.~ | f2 \bar "|."
}

alto = \relative c' { \global \set midiInstrument = "flute"
  c4 | d2 d4 | e2 e4 | f2.~ | f2. |
  f4 (e) d | c2 d4 | c (e g | e2.) |
  f2 f4 | e (f) g | cis, (d e) | d2
  f4~ | f e8 (d) e4 | f2 e4 | f4. (g8 f e f2.) |
  f2 f4 | g (f) g | g (f e) | d2
  f4~ | f e8 (d) e4 | f2 (e4~ | e a,) d | cis2. |
  d2 d4~ | d c8 (d) e4~ | e d2 | c2. |
  c4 (f8 e) f4 | f2 e4 | f8 (es \tempo 4. = 90 d c d bes | c2) \bar "|."
}

tenor = \relative c' { \global \set midiInstrument = "french horn"
  a4 | a2 bes4 | c2 bes4 | a2 (bes4) | a2. |
  a2 bes4 | a (g) f | g (c b | g2.) |
  a2 bes!4 | c (d) e | a, (b cis) | a2
  c!4 | d (bes!) c | c2.~( | c4 a) c | c2. |
  a2 bes4 | g2 e'4 | e (d cis) | a2
  c!4 | d (bes) c | c2 c4 | a2 (bes4 | e,2.) |
  r8 f( g [a]) (bes a) | g4 (a8 [bes]) c (bes) | a4. (g8 f4 | g2.) |
  a4 (bes) c | d (bes) c~ | c bes8 (a bes g | a2) \bar "|."
}

bass = \relative c { \global \set midiInstrument = "trombone"
  f4\pp | d (c) bes | a bes8 a g a | f (f' es d c bes | f'2.) |
  d4 (c) bes | f' (e!)d | e (c g | c2.) |
  f2 bes4 | bes (a) g | g (f e) | d2
  a4 | bes (g) c4 | f,8 ([g a bes]) c (bes) | a4 (f c | f2.) |
  f'4 (e) d | e (d) c | f8 (g a4 a,) | d2
  a4 | bes (g) c | f,8 ([g a bes]) c (a) | d4 (c bes | a2.) |
  bes4 (a) g | c (bes) a | d8 (c d e f d | e2.) |
  f,4 (g) a | bes (g) c | a (bes2 | f2) \bar "|."
}

verse = \lyricmode {
  In dul -- ci ju -- bi -- lo, __
  sing -- et und seid froh, __
  un -- sers Her -- zens Won -- ne
  liegt in prae -- se -- pi -- o, __
  leuch -- tet als die Son -- ne
  mat -- ris in pre -- mi -- o. __
  Al -- pha es et O! __ Al -- pha es et O! __
}

\score {
  \new ChoirStaff <<
    \new Staff
    <<
      \new Voice = "soprano" { \voiceOne \soprano }
      \new Voice = "alto" { \voiceTwo \alto }
    >>
    \new Lyrics \lyricsto "soprano" \verse
    \new Staff
    <<
      \clef bass
      \new Voice = "tenor" { \voiceOne \tenor }
      \new Voice = "bass" { \voiceTwo \bass }
    >>
  >>
  \layout { }
}
\score { { << \soprano \\ \alto \\ \tenor \\ \bass >> }
  \midi {
    \tempo 4. = 108
    \context { \Score midiChannelMapping = #'instrument }
    \context { \Staff \remove "Staff_performer" }
    \context { \Voice \consists "Staff_performer" }
  }
}

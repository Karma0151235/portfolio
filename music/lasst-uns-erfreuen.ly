% score from Wikipedia, "Lasst uns erfreuen", https://en.wikipedia.org/wiki/Lasst_uns_erfreuen
% (the score markup is CC BY-SA 4.0; the music itself is out of copyright)
%raw
\header { tagline = ##f }
\score {
 \relative
{\key c \major
 \time 3/4
 \partial 4
 \set Score.tempoHideNote = ##t
 \tempo 4=96 \set Staff.midiInstrument = #"clarinet"
 \override Score.BarNumber #'transparent = ##t
  c'4(^"Revised sequence (1625)" c8[ d] e[ c] e[ f] g2) c,4( c8[ d] e[ c] e[ f] g2) c8([ b] a4 g) c8([ b] a4
       \set Score.tempoHideNote = ##t \tempo 4=48 g\fermata) \set Score.tempoHideNote = ##t \tempo 4=96
 \override Score.TimeSignature #'transparent = ##t
 \bar "" \break \time 3/4 c( c8[ g] g[ f] e[ f] g2) c4( c8[ g] g[ f] e[ f] g2) f8([ e] d4 c) f8([ e] d4 c)
 \bar "" \break \time 3/4 c'8([ b] a4 g) c8([ b] a4 g) f8([ e] d2. c2) \bar "|."
}
 \addlyrics
{ v -- -- -- -- -- -- --   v -- -- -- -- -- -- --   R -- -- --  R -- -- -- 
  V -- -- -- -- -- -- --   V -- -- -- -- -- -- --   r -- -- --  r -- -- -- 
  R -- -- --  R -- -- --   r -- -- -- 
}
\layout { indent = #0 line-width = 150\mm ragged-last = ##t }
\midi {}
}

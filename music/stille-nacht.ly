% score from Wikipedia, "Silent Night", https://en.wikipedia.org/wiki/Silent_Night
% (the score markup is CC BY-SA 4.0; the music itself is out of copyright)
\transpose c d \relative c'' {
  \key c \major \set Staff.midiInstrument = #"acoustic guitar (nylon)"
  \time 6/8 \set Score.tempoHideNote = ##t \tempo 4 = 60 \autoBeamOff
  g8.^"Contemporary" [(a16)] g8 e4. | g8. [a16] g8 e4. | d'4 d8 b4. | c4 c8 g4. | a4 a8 c8. [b16] a8 | g8. [a16] g8 e4. |
  a4 a8 c8. [b16] a8 | g8. [a16] g8 e4. | d'4 d8 f8.-> [d16] b8 | c4. (e4) r8 | c8. [(g16)] e8 g8. [f16] d8 | c4.~ c4 r8 \bar "|."
}

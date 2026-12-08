% score from Wikipedia, "O Come, O Come, Emmanuel", https://en.wikipedia.org/wiki/O_Come%2C_O_Come%2C_Emmanuel
% (the score markup is CC BY-SA 4.0; the music itself is out of copyright)
%raw
divisio = {
  \override BreathingSign.Y-offset = #0
  \override BreathingSign.minimum-X-extent = #'(-1.0 . 0.0)
  \override BreathingSign.minimum-Y-extent = #'(-2.5 . 2.5)
  }
maxima = {
  \divisio
  %\once \override BreathingSign.stencil = #ly:breathing-sign::divisio-maxima
  \breathe
}
finalis = {
  \divisio
  %\once \override BreathingSign.stencil = #ly:breathing-sign::finalis
  \breathe
}
\header { tagline = ##f }
\score {
  <<
    \language "english"
    \new Staff \with {
        \remove "Time_signature_engraver"
        \remove "Bar_engraver"
        midiInstrument = "church organ"
        \consists "Merge_rests_engraver"
        }
      <<
        \key g \major
        \new Voice = "melody" {
          \voiceOne
          \relative c' {
            e2 \mark \markup { \italic "In free rhythm" \smallCaps Unison } g b b b a( c b) a g \maxima
            a b g e g a( fs e) d e1.\fermata \finalis
            a2 a e e fs g1( fs2) e d1. \maxima
            g2 a b b b a( c b) a g1.\fermata \finalis \break
            d'2 \mark \markup { \smallCaps Refrain } d1 r2 b2 b1 r2 \maxima
            b2 a( c b) a g a b g e g a( fs e) d e1. \fermata \finalis
            }
          }
          \addlyrics {
            O come, O come Im -- ma -- nu -- el,
            And ran -- som cap -- tive Is -- ra -- el
            That mourns in lone -- ly ex -- ile here
            Un -- til the Son of God ap -- pear.
            Re --joice! Re -- joice! Im -- ma -- nu -- el
            Shall come to thee, O Is -- ra -- el.
          }
        \new Voice {
          \voiceTwo
          \relative c' {
            e2 e <<d fs>> <<d g>> <<d g>> <<c,1 e1>> <<d2 g2(>> <<d fs)>> d( \maxima
            <<d fs)>> <<g d(>> d) c d <<c e>> d b s b1. \finalis
            e2 c e b d d e d cs s1. \maxima
            <<b2 e2>> <<d fs>> <<d fs>> <<d g>> <<e g>> <<c,1 e1>> <<d2( g2>> <<d) fs>> d1. \finalis
            <<g2 b2>> <<fs1 a1>> r2 <<e2 g2>> <<d1 fs1>> r2 \maxima
            <<e2 g2>> <<c,1 e1>> <<d2 g2>> <<d fs>> d <<d fs>> <<d( g>> <<d) g>> <<c, e>> d <<c e>> d b1 b1. \finalis
            }
          }
        >>

    \new Staff \with {
        \remove "Time_signature_engraver"
        \remove "Bar_engraver"
        midiInstrument = "church organ"
        \consists "Merge_rests_engraver"
        }
      <<
        \clef bass
        \key g \major
        \new Voice {
          \voiceThree
          \relative c' {
             <<g2 b2>> <<g b>> s s s s s s s b \maxima
             s s s g1 a g2 fs g1. \finalis
             a1 g a2 b1 a1 a1. \maxima
             s2 <<fs a2(>> <<fs b)>> s s a1 g2 a b1. \finalis
             <<b2 d2>> <<a1 d1>> r2 <<g,2 b2>> <<fs1 b1>> r2 \maxima
             <<g2 b2>> a1 s2 s b s g\breve a1 g2 fs g1. \finalis
             }
          }
        \new Voice {
          \voiceFour
          \relative c {
             e2 e d b g c a b d g \maxima
             d g, b c b a d e b e1.\fermata \finalis
             c2 a c e d g e fs a <<d,1. fs1.>> \maxima
             e2 d b g e' a,1 b2 d g1.\fermata \finalis
             g2 d1 r2 e2 b1 r2 \maxima
             e2 a,1 b2 d g d g, b c b a d e b <<e,1.\fermata e'1.>> \finalis
             }
          }
        >>
    >>
  \layout {
    indent = 0 \context { \Score \remove "Bar_number_engraver" }
    }
  \midi {
    \tempo 2=90
    }
}

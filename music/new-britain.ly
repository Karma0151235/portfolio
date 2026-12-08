% score from Wikipedia, "Amazing Grace", https://en.wikipedia.org/wiki/Amazing_Grace
% (the score markup is CC BY-SA 4.0; the music itself is out of copyright)
% Adding least one space before each line is recommended
 { \language "english"                % Songs have the format <score>{lots of stuff}
 \new PianoStaff << \new Staff \relative c''
   {     \set Staff.midiInstrument = #"violin" \clef treble \key g \major \tempo 8 = 126 \time 3/4
 % --------------------Start "violin" part
 r4 r4 d,4  % 1
 g2 b8( g8) % 2
 b2 a4      % 3
 g2 e4      % 4
 d2 d4      % 5
 g2 b8( g8) % 6
 b2 a4      % 7
 d2 b4      % 8
 d4.( b8) d8( b8) % 9
 g2 d4       % 10
 e4.( g8 ) g8( e8)% 11
 d2 d4 % 12
 g2 b8( g8) % 13
 b2 a4 % 14
 g2. \bar ":|." % 15
  } % -------------------end "violin" part
\addlyrics
{A -- ma -- zing grace! How sweet the sound, that saved a wretch like me!
I once was lost, but now am found.  Was blind, but now I see.  A -- men.}
 \new Staff \relative c  {
  \set Staff.midiInstrument = #"violin" \clef bass \key g \major \time 3/4
 r4 r4 <g g' b> % 1 A
 <g d' b'>2 <g g' d'>8 <b g' d'>8 % 2 mazing
 <d g d'>2 <d fs c'>4    % 3 grace h ow
 <e g b>2 <c g c'>4    % 4 sweet the
 <g g' b>2 <g g' b>4    % 5 sound that
 <g d' b'>2  <g g' d'>8 <b g' d'>8 % 6 saved a
 <d g d'>2 <c fs d'>4    % 7 wretch like
 <b g' d'>2 <g g' d'>4   % 8 me I
 <g' b d>2  <g d'>4  % 9 once was
 <b, g' d'>2 <b g'>4  % 10 lost but
 <c g' c>2 <c e c'>8 <c g' c>8 % 11 now am
 <g g' b>2 <b g'>4 % 12 found, was
 <e g b>2 <d g d'>4 % 13 blind, but
 <d g d'>2 <d fs c'>4 % 14 now I
 <g, g' b>2. % 15 see
 } >> }

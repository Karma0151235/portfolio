import { ROOMS } from '@/home/plan'
import { HYMNS } from '@/ui/hymns'
import { INSTRUMENTS } from '@/ui/instruments'
import type { Outcome, Step } from './types'

/** The Tracing Floor: how this site was designed, told like the other stories. Numbers are counted, not typed. */
export const tracing: { lede: { text: string; highlight: string }; steps: [Step, Step, Step]; outcomes: Outcome[]; built: [string, string][] } = {
  lede: {
    text: 'Most of this site began as a generic part of a website: a list of links, a sound switch, a volume slider. Each was turned into something worth touching, and still easy to use.',
    highlight: 'Here is the thinking behind three of them.',
  },
  steps: [
    {
      heading: 'A portfolio is usually a list.',
      body: 'Most portfolios are a page of links, skimmed in under a minute. This one is **a building you walk through**: the home page is a card model of a cathedral floor plan, each room is a section, and clicking a room takes you down into it. The plan is the navigation, so there is ==no menu to learn==.',
      figure: {
        builder: 'floorplan', params: {}, caption: 'The links, laid out as rooms',
        labels: [
          { anchor: 'list', value: 'A list', caption: 'WHAT IT REPLACED', side: 'left', dy: 30 },
          { anchor: 'room', value: 'One room', caption: 'CLICK, AND YOU ARE IN', side: 'right', dy: -30, red: true },
        ],
        brief: 'Claim: the list of links became a floor plan you walk into. Drawing: a stack of flat link bars, then the same links as rooms, a vermilion path from the door into one room, which rises.',
      },
    },
    {
      heading: 'A sound switch became a room.',
      body: `Sites with sound have an on/off switch, and nobody touches it. Here the switch grew into the Song School: a turntable, a crate of ==${HYMNS.length} public-domain records==, and a dust cover you lift to set the volume. Nothing is recorded: each record is a published score, played live on an instrument synthesised in your browser.`,
      figure: {
        builder: 'turntable', params: {}, caption: 'From a switch to a turntable',
        labels: [
          { anchor: 'toggle', value: 'On / off', caption: 'WHERE IT STARTED', side: 'left', dy: 30 },
          { anchor: 'record', value: `${HYMNS.length} records`, caption: 'SCORES, NOT RECORDINGS', side: 'right', dy: -30, red: true },
        ],
        brief: 'Claim: the sound switch grew into a room with a turntable and a crate of records. Drawing: a small switch flips on, and a turntable, tonearm and crate rise beside it; the vermilion record turns.',
      },
    },
    {
      heading: 'And a volume slider became a balance.',
      body: 'Three sliders for master, music and sound effects would be correct and forgettable. So the sound menu is a seesaw: the music on one end, the sound effects on the other. **The low end is the louder**, and the height of the pivot is the master. Every mix is still ==one drag away==, and each end works from the keyboard.',
      figure: {
        builder: 'seesaw', params: {}, caption: 'The levels, weighed against each other',
        labels: [
          { anchor: 'slider', value: 'A slider', caption: 'THE USUAL WAY', side: 'left', dy: 30 },
          { anchor: 'music', value: 'The balance', caption: 'TILT IT TO MIX', side: 'right', dy: -40, red: true },
        ],
        brief: 'Claim: the volume slider became a seesaw with music and sound effects on its ends. Drawing: a plain slider, then a beam on a pivot with a record on one end and a note on the other; a vermilion ball rolls to the low end.',
      },
    },
  ],
  outcomes: [
    { value: 0, caption: 'audio files: every note is synthesised as it plays' },
    { value: HYMNS.length, caption: 'records, each read from a LilyPond score' },
    { value: INSTRUMENTS.length, caption: `instruments to play them on: ${INSTRUMENTS.map((i) => i.name.toLowerCase()).join(', ')}` },
    { value: ROOMS.length, caption: 'rooms on the plan, this one included' },
  ],
  built: [
    ['Next.js and React', 'the pages, rendered ahead of time'],
    ['three.js', 'the card models and the pen lines that draw themselves'],
    ['Web Audio', 'every sound, synthesised in the browser'],
    ['LilyPond', 'the scores the records are read from'],
    ['Vercel', 'hosting; every change deploys from GitHub'],
  ],
}

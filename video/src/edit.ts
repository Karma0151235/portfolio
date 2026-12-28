/**
 * The film's edit: one list of shots, cut to the music. The track runs at exactly 120 bpm from its first sample, so a
 * beat is half a second (30 frames) and every shot starts on one. The capture and the film both read this list.
 *
 * Every word and number is taken from the site (src/content); nothing here is a new claim.
 */
export const FPS = 60
export const BEAT = 30
/** the site is filmed as a 1280×720 window at double density, so its type is large in the frame and stays sharp up close */
export const VIEW = { w: 1280, h: 720 }

/** a camera position: the point of the page to look at, how close, and the frame of the shot it gets there */
export type CameraKey = { f: number; x: number; y: number; z: number }
export type Stat = { value: number | string; prefix?: string; suffix?: string; caption: string }
export type Copy = { eyebrow?: string; title?: string; stat?: Stat; note?: string }
export type ShotDef = {
  id: string
  beats: number
  /** a drawing from a story, filmed alone: the page, and which step */
  figure?: { path: string; step: number; from?: number; to?: number; over?: number }
  copy?: Copy
  /** a caption over a shot of the site itself */
  caption?: { text: string; from: number; to: number; x: number; y: number }
  camera?: CameraKey[]
}

const MID = { x: 640, y: 360 }

export const SHOTS: ShotDef[] = [
  // the promise, in one sentence, kept by one project: the problem, the product and the number are all FinIntel's.
  // (never mix stories here: three shots under one sentence read as cause and effect)
  { id: 'problem', beats: 8, figure: { path: '/projects/finintel', step: 0, from: 0.3, over: 170 },
    copy: { eyebrow: 'Stephen Tee · Kuala Lumpur', title: 'I turn a business problem', note: 'Before FinIntel, analysts spent days gathering' } },
  { id: 'product', beats: 8, figure: { path: '/projects/finintel', step: 1, from: 0.2, over: 170 },
    copy: { title: 'into a working product,', note: 'FinIntel: AI agents that share out the analysis' } },
  { id: 'measure', beats: 8, figure: { path: '/projects/finintel', step: 2, from: 0.3, over: 150 },
    copy: { title: 'and measure what it changed.', stat: { value: 60, suffix: '%', caption: 'of manual analysis automated by FinIntel' } } },

  // the site: a building you can turn, and walk into
  // (one take, so the model never jumps: it is turned, then the camera goes down into Experience)
  { id: 'home', beats: 20, camera: [
    { f: 0, x: 850, y: 330, z: 1.55 }, { f: 90, x: 820, y: 335, z: 1.4 }, { f: 190, ...MID, z: 1 }, { f: 372, ...MID, z: 1 },
    { f: 450, ...MID, z: 1 }, { f: 560, x: 620, y: 415, z: 1.32 }, { f: 600, x: 620, y: 415, z: 1.34 },
  ] },
  // the three roles, each with its own result, in the order they happened
  { id: 'junzo', beats: 4, figure: { path: '/experience/junzo', step: 2, from: 0.35, over: 85 },
    copy: { eyebrow: 'Junzo · Digital Transformation', stat: { value: 95, suffix: '%', caption: 'platform adoption' } } },
  { id: 'ambank', beats: 4, figure: { path: '/experience/ambank', step: 2, from: 0.35, over: 85 },
    copy: { eyebrow: 'AmBank Group · Strategic Transformation', stat: { value: 60, prefix: '~', suffix: '%', caption: 'faster phase-gate compliance (est.)' } } },
  { id: 'axium', beats: 4, figure: { path: '/experience/axium', step: 2, from: 0.35, over: 85 },
    copy: { eyebrow: 'Axium · AI Forward Deployed Engineer', stat: { value: 10, prefix: 'USD ', suffix: 'M+', caption: 'enterprise pipeline supported' } } },

  // ask it something
  { id: 'ask', beats: 16, caption: { text: 'Ask about the work in plain words.', from: 50, to: 425, x: 1250, y: 400 },
    camera: [{ f: 0, ...MID, z: 1 }, { f: 75, x: 330, y: 500, z: 1.6 }, { f: 415, x: 330, y: 500, z: 1.64 }, { f: 480, x: 420, y: 440, z: 1.3 }] },
  { id: 'projects', beats: 4, camera: [{ f: 0, x: 640, y: 372, z: 1 }, { f: 120, x: 640, y: 372, z: 1.06 }] },

  // the music opens up: a project a bar
  { id: 'aegis', beats: 4, figure: { path: '/projects/aegis', step: 2, from: 0.35, over: 85 },
    copy: { eyebrow: 'AI copilot for 999 ambulance dispatch', title: 'Aegis', stat: { value: 100, suffix: '%', caption: 'of calls confirmed by a human' } } },
  { id: 'terang', beats: 4, figure: { path: '/projects/terang', step: 2, from: 0.35, over: 85 },
    copy: { eyebrow: 'Public-works transparency portal', title: 'Terang', stat: { value: 100, suffix: '%', caption: 'of figures cited to a public source' } } },
  { id: 'minto', beats: 4, figure: { path: '/projects/minto', step: 2, from: 0.35, over: 85 },
    copy: { eyebrow: 'Decision copilot for retail operations', title: 'Minto', stat: { value: 'Live', caption: 'working demo, end to end' } } },
  { id: 'maustudy', beats: 4, figure: { path: '/projects/maustudy', step: 1, from: 0.35, over: 85 },
    copy: { eyebrow: 'SPM revision game', title: 'MauStudy', stat: { value: 'Live', caption: 'multiplayer rooms' } } },
  { id: 'mst', beats: 4, figure: { path: '/projects/mst', step: 2, from: 0.35, over: 85 },
    copy: { eyebrow: 'MST Golf Arena', title: 'MST Onboarding', stat: { value: 'Top 3', caption: 'Figma Make-a-thon KL' } } },

  // lights out: the switch, the ink, and where to go next
  { id: 'night', beats: 18, camera: [{ f: 0, x: 1130, y: 80, z: 3.2 }, { f: 85, x: 1150, y: 70, z: 3.7 }, { f: 190, ...MID, z: 1 }, { f: 540, ...MID, z: 1.05 }] },
]

/** the end card comes in this many frames into the last shot */
export const END_AT = 240
export const END = {
  name: 'Stephen Tee', title: 'Click any room to begin.', url: 'stephen-tee.vercel.app',
  credit: 'Music: “Reunited” by Kevin MacLeod, incompetech.com (CC BY 4.0)',
}

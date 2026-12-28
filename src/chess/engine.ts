/**
 * The opponent: Stockfish, compiled to run in the visitor's own browser (public/chess, GPL-3.0). It is asked for the
 * several best moves in a position rather than one, and its level decides how carefully it picks between them.
 */
export type Line = { rank: number; depth: number; /** centipawns for the side to move; a mate counts as 10,000 less its distance */ score: number; mate: number | null; nodes: number; pv: string[] }

export const LEVELS = [
  { id: 'novice', name: 'Novice', note: 'Often picks a move it knows is worse.', loose: 160, lines: 8, ms: 500, depth: 5 },
  { id: 'monk', name: 'Monk', note: 'Slips now and then.', loose: 60, lines: 6, ms: 700, depth: 9 },
  { id: 'prior', name: 'Prior', note: 'Rarely gives anything away.', loose: 18, lines: 4, ms: 900, depth: 14 },
  { id: 'abbot', name: 'Abbot', note: 'Always plays the best move it finds.', loose: 0, lines: 3, ms: 1400, depth: 40 },
] as const
export type Level = (typeof LEVELS)[number]
export type LevelId = Level['id']

export function parseInfo(s: string): Line | null {
  const m = /^info .*?\bdepth (\d+).*?\bscore (cp|mate) (-?\d+)(?! (?:lower|upper)bound)/.exec(s), pv = / pv (.+)$/.exec(s)
  if (!m || !pv) return null
  const n = Number(m[3]), mate = m[2] === 'mate' ? n : null
  return {
    rank: Number(/\bmultipv (\d+)/.exec(s)?.[1] ?? 1), depth: Number(m[1]), nodes: Number(/\bnodes (\d+)/.exec(s)?.[1] ?? 0), mate,
    score: mate === null ? n : n > 0 ? 10_000 - n : -10_000 - n, pv: pv[1].trim().split(' '),
  }
}

/**
 * The lines in order, each move once. As a search deepens a move can climb past another, and until the lower lines are
 * sent again it is listed at both its old place and its new one: the deeper look at it is the one to keep.
 */
export function distinct(lines: Line[]): Line[] {
  const best = new Map<string, Line>()
  for (const l of lines) { const b = best.get(l.pv[0]); if (!b || l.depth > b.depth || (l.depth === b.depth && l.rank < b.rank)) best.set(l.pv[0], l) }
  return [...best.values()].sort((a, b) => a.rank - b.rank)
}

/** how likely each line is to be played: even odds when they are equal, falling away as they lose more. `loose` 0: only the best */
export function odds(lines: Line[], loose: number): number[] {
  if (!lines.length) return []
  const best = Math.max(...lines.map((l) => l.score))
  if (!loose) { const i = lines.findIndex((l) => l.score === best); return lines.map((_, k) => (k === i ? 1 : 0)) }
  const w = lines.map((l) => Math.exp((l.score - best) / loose)), sum = w.reduce((a, b) => a + b, 0)
  return w.map((x) => x / sum)
}
export function choose(lines: Line[], loose: number, roll: number): number {
  const p = odds(lines, loose)
  let at = 0
  for (let i = 0; i < p.length; i++) { at += p[i]; if (roll < at) return i }
  return Math.max(0, p.indexOf(Math.max(...p)))
}

type Job = { fen: string; lines: number; ms: number; depth: number; see?: (l: Line[]) => void; done: (l: Line[]) => void; fail: (e: Error) => void }

export class Engine {
  private worker: Worker
  private ready = false
  private dead: Error | null = null
  private now: Job | null = null
  private next: Job | null = null
  private found = new Map<number, Line>()

  constructor() {
    this.worker = new Worker('/chess/stockfish-19-lite-single.js')
    this.worker.onmessage = (e: MessageEvent) => { if (typeof e.data === 'string') this.hear(e.data) }
    this.worker.onerror = () => {
      this.dead = new Error('The engine could not start')
      this.now?.fail(this.dead); this.next?.fail(this.dead); this.now = this.next = null
    }
    this.say('uci')
  }
  private say(s: string) { this.worker.postMessage(s) }
  private hear(s: string) {
    if (s === 'uciok') { this.say('setoption name Hash value 16'); this.say('isready') }
    else if (s === 'readyok') { this.ready = true; this.start() }
    else if (s.startsWith('info ')) {
      const l = parseInfo(s)
      if (l && this.now) { this.found.set(l.rank, l); this.now.see?.(this.lines()) }
    } else if (s.startsWith('bestmove')) {
      const j = this.now; this.now = null
      j?.done(this.lines()); this.start()
    }
  }
  private lines() { return distinct([...this.found.values()]) }
  private start() {
    if (!this.ready || this.now || !this.next) return
    const j = (this.now = this.next); this.next = null; this.found.clear()
    this.say(`setoption name MultiPV value ${j.lines}`); this.say(`position fen ${j.fen}`); this.say(`go movetime ${j.ms} depth ${j.depth}`)
  }
  /** look at a position. A new request stops the last one, which then answers with what it had. */
  look(fen: string, o: { lines: number; ms: number; depth: number; see?: (l: Line[]) => void }): Promise<Line[]> {
    if (this.dead) return Promise.reject(this.dead)
    return new Promise((done, fail) => {
      this.next?.done([]); this.next = { fen, ...o, done, fail }
      if (this.now) this.say('stop'); else this.start()
    })
  }
  quit() { this.worker.terminate(); this.now = this.next = null }
}

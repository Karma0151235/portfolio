import { choose, distinct, LEVELS, odds, parseInfo, type Line } from './engine'
import { reach, replay, scored, written } from './game'

const L = (score: number, mv = 'e2e4'): Line => ({ rank: 1, depth: 9, score, mate: null, nodes: 1, pv: [mv] })

describe('hearing the engine', () => {
  it('reads a line of its thinking', () => {
    expect(parseInfo('info depth 12 seldepth 18 multipv 2 score cp -34 nodes 5123 nps 900000 time 5 pv g1f3 d7d5')).toEqual({ rank: 2, depth: 12, score: -34, mate: null, nodes: 5123, pv: ['g1f3', 'd7d5'] })
  })
  it('puts a nearer mate ahead of a further one, and both ahead of any score', () => {
    const m = (n: number) => parseInfo(`info depth 5 multipv 1 score mate ${n} nodes 9 pv a1a8`)!.score
    expect(m(1)).toBeGreaterThan(m(3)); expect(m(3)).toBeGreaterThan(5000); expect(m(-2)).toBeLessThan(-5000)
  })
  it('lists a move once while the search is still settling its order', () => {
    const at = (rank: number, depth: number, mv: string) => ({ ...L(0, mv), rank, depth })
    const l = distinct([at(1, 9, 'b1c3'), at(2, 8, 'b1c3'), at(3, 8, 'e2e4')])
    expect(l.map((x) => [x.pv[0], x.depth])).toEqual([['b1c3', 9], ['e2e4', 8]])
  })
  it('passes over what is not a line', () => {
    expect(parseInfo('info string NNUE evaluation')).toBeNull()
    expect(parseInfo('info depth 9 currmove e2e4 currmovenumber 1')).toBeNull()
  })
})

describe('the levels', () => {
  const lines = [L(50), L(20), L(-200)]
  it('the Abbot always plays the best', () => {
    for (const r of [0, 0.5, 0.999]) expect(choose(lines, 0, r)).toBe(0)
  })
  it('the odds add up, and the lower the level the more it gives away', () => {
    const best = LEVELS.map((l) => odds(lines, l.loose)[0])
    for (const l of LEVELS) expect(odds(lines, l.loose).reduce((a, b) => a + b)).toBeCloseTo(1)
    expect([...best].sort((a, b) => a - b)).toEqual(best)
  })
  it('even the Novice does not walk past a mate in one', () => {
    expect(odds([L(9999), L(300)], LEVELS[0].loose)[0]).toBeGreaterThan(0.99)
  })
})

describe('the game', () => {
  it('slides the rook too when castling, and keeps every piece its id', () => {
    const p = replay(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1']).at(-1)!
    expect(p.men.find((m) => m.id === 'h1')!.sq).toBe('f1')
    expect(p.men.find((m) => m.id === 'e1')!.sq).toBe('g1')
  })
  it('takes the right pawn en passant', () => {
    const p = replay(['e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6']).at(-1)!
    expect(p.men.some((m) => m.id === 'd7')).toBe(false)
    expect(p.men).toHaveLength(31)
  })
  it('knows checkmate, stops at a move that is not legal, and asks about promotion', () => {
    expect(replay(['f2f3', 'e7e5', 'g2g4', 'd8h4']).at(-1)!.over).toEqual({ by: 'checkmate', winner: 'b' })
    expect(replay(['e2e4', 'e2e4'])).toHaveLength(2)
    expect(reach('8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7').get('a8')).toBe(true)
  })
  it('writes moves and scores the way players do', () => {
    expect(written(replay([])[0].fen, 'g1f3')).toBe('Nf3')
    expect([scored(42), scored(-120), scored(9997)]).toEqual(['+0.4', '−1.2', 'mate in 3'])
  })
})

'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { sound } from '@/ui/sound'
import { Board, type Arrow } from './Board'
import { choose, Engine, LEVELS, odds, type LevelId, type Line } from './engine'
import { replay, scored, written, type End, type Position } from './game'
import styles from './chess.module.css'

type Side = 'w' | 'b'
type Game = { moves: string[]; side: Side; level: LevelId; evals: (number | null)[] }
const FRESH: Game = { moves: [], side: 'w', level: 'novice', evals: [] }

type Thought = { ply: number; fen: string; lines: Line[]; odds: number[]; played: number | null }
const DRAWN: Record<Exclude<End['by'], 'checkmate'>, string> = {
  stalemate: 'Stalemate. There’s no legal move left, so it’s a draw.', repetition: 'A draw. The same position came up three times.',
  material: 'A draw. Neither side has enough left to win.', fifty: 'A draw. Fifty moves without a capture or a pawn move.',
}
const said = (over: End, side: Side) => (over.by !== 'checkmate' ? DRAWN[over.by] : over.winner === side ? 'Checkmate. You won.' : 'Checkmate. You lost this one.')

/** a move's score from White's side, and the height it gives the hill (0 to 1) */
const white = (l: Line, turn: Side) => (turn === 'w' ? l.score : -l.score)
const height = (cp: number) => 0.5 + Math.tanh(cp / 450) / 2

export function Parlour() {
  const [g, setG] = useState<Game>(FRESH) // every visit starts a new game
  const [view, setView] = useState<number | null>(null)
  const [thought, setThought] = useState<Thought | null>(null)
  const [hint, setHint] = useState<{ fen: string; uci: string | null } | null>(null)
  const [show, setShow] = useState(true)
  const [broken, setBroken] = useState(false)
  const engine = useRef<Engine | null>(null)

  const game = useMemo(() => replay(g.moves), [g.moves])
  const live = game[game.length - 1], ply = Math.min(view ?? game.length - 1, game.length - 1), pos: Position = game[ply]
  const level = LEVELS.find((l) => l.id === g.level)!, yours = live.turn === g.side && !live.over
  const theirs = !live.over && !yours

  useEffect(() => () => { engine.current?.quit(); engine.current = null }, [])
  const ask = useCallback((): Engine => (engine.current ??= new Engine()), [])

  const rate = useCallback((at: number, cp: number) => setG((s) => { const e = [...s.evals]; e[at] = cp; return { ...s, evals: e } }), [])
  const play = useCallback((uci: string, at: number) => {
    sound.note(uci.charCodeAt(2) - 97 + Number(uci[3]))
    setView(null); setHint(null)
    setG((s) => (s.moves.length === at ? { ...s, moves: [...s.moves, uci] } : s))
  }, [])

  // its turn: look, show what it is looking at, then pick
  const at = game.length - 1, fen = live.fen, turn = live.turn
  useEffect(() => {
    if (!theirs || broken) return
    let on = true, shown = 0
    const t0 = performance.now()
    const put = (lines: Line[], played: number | null) => setThought({ ply: at, fen, lines, odds: odds(lines, level.loose), played })
    ask().look(fen, { lines: level.lines, ms: level.ms, depth: level.depth, see: (l) => { const t = performance.now(); if (on && t - shown > 90) { shown = t; put(l, null) } } }).then(async (lines) => {
      // a beat to see what it considered, however quickly it was done
      await new Promise((r) => setTimeout(r, Math.max(0, 750 - (performance.now() - t0))))
      if (!on || !lines.length) return
      const i = choose(lines, level.loose, Math.random())
      put(lines, i); rate(at, white(lines[0], turn)); play(lines[i].pv[0], at)
    }).catch(() => { if (on) setBroken(true) })
    return () => { on = false }
  }, [theirs, broken, at, fen, turn, level, ask, play, rate])

  // your turn: a quick look, only to draw the hill
  useEffect(() => {
    if (!yours || broken || !at) return
    let on = true
    ask().look(fen, { lines: 1, ms: 250, depth: 14 }).then((l) => { if (on && l.length) rate(at, white(l[0], turn)) }).catch(() => { if (on) setBroken(true) })
    return () => { on = false }
  }, [yours, broken, at, fen, turn, ask, rate])

  const wantHint = () => {
    setView(null); setHint({ fen, uci: null })
    ask().look(fen, { lines: 1, ms: 700, depth: 20 }).then((l) => { if (l[0]) { setHint((h) => (h?.fen === fen ? { fen, uci: l[0].pv[0] } : h)); sound.note(3, 'load') } }).catch(() => setBroken(true))
  }
  const restart = (p: Partial<Game> = {}) => { setView(null); setHint(null); setThought(null); setG((s) => ({ ...s, ...p, moves: [], evals: [] })); sound.note(0) }
  // take back to your last turn: your move, and its answer if it had one
  const undo = () => {
    const n = yours || (live.over && live.turn === g.side) ? 2 : 1
    setView(null); setHint(null); setThought(null); sound.note(0, 'back')
    setG((s) => ({ ...s, moves: s.moves.slice(0, -n), evals: s.evals.slice(0, Math.max(0, s.moves.length - n) + 1) }))
  }
  const canUndo = g.side === 'w' ? game.length > 1 : game.length > 2

  const thinking = !!thought && thought.played === null && theirs
  const arrows: Arrow[] = hint?.fen === pos.fen && hint.uci ? [{ uci: hint.uci, weight: 0.8, tone: 'red' }]
    : show && thinking && pos.fen === thought.fen ? thought.lines.map((l, i) => ({ uci: l.pv[0], weight: thought.odds[i], tone: 'ink' as const })) : []
  const considered = thought && thought.ply < game.length ? thought : null
  const status = broken ? 'The opponent couldn’t load in this browser.' : live.over ? said(live.over, g.side)
    : yours ? (live.check ? 'You’re in check.' : at ? 'Your move.' : 'You’re white. Make the first move.') : 'Thinking…'

  const evals = game.map((p, i) => (p.over?.by === 'checkmate' ? (p.over.winner === 'w' ? 10_000 : -10_000) : p.over ? 0 : i === 0 ? 20 : g.evals[i] ?? null))
  const hill = evals.flatMap((e, i) => (e === null ? [] : [[i, height(e)] as const])), span = Math.max(20, game.length - 1), W = 320, H = 64
  const top = hill.map(([i, h]) => `${((i / span) * W).toFixed(1)} ${(H - h * H).toFixed(1)}`)
  const now = evals[ply]

  return (
    <div className={styles.room}>
      <div>
        <Board key={g.side} pos={pos} flip={g.side === 'b'} mine={yours && ply === at && !broken ? g.side : null} arrows={arrows} onMove={(u) => play(u, at)} />
        <div className={styles.under}>
          <p className={styles.status} role="status" data-over={live.over ? '' : undefined}>{status}</p>
          <div className={styles.acts}>
            <button type="button" onClick={wantHint} disabled={!yours || broken || hint?.fen === fen}>Hint</button>
            <button type="button" onClick={undo} disabled={!canUndo}>Undo</button>
            <button type="button" onClick={() => restart({ side: g.side === 'w' ? 'b' : 'w' })}>Play {g.side === 'w' ? 'black' : 'white'}</button>
            <button type="button" data-main={live.over ? '' : undefined} onClick={() => restart()}>New game</button>
          </div>
        </div>
      </div>

      <div className={styles.side}>
        <section aria-labelledby="chess-level">
          <h2 id="chess-level" className={styles.k}>Opponent</h2>
          <div className={styles.levels} role="group" aria-labelledby="chess-level">
            {LEVELS.map((l, i) => <button key={l.id} type="button" aria-pressed={l.id === g.level} onClick={() => { sound.note(i); setG((s) => ({ ...s, level: l.id })) }}>{l.name}</button>)}
          </div>
          <p className={styles.small}>{level.note} You can switch mid-game.</p>
        </section>

        <section aria-labelledby="chess-mind">
          <div className={styles.row}>
            <h2 id="chess-mind" className={styles.k}>What it’s thinking</h2>
            <button type="button" className={styles.toggle} aria-pressed={show} onClick={() => setShow((v) => !v)}>{show ? 'Hide' : 'Show'} on the board</button>
          </div>
          {considered ? (
            <>
              <ol className={styles.lines}>
                {considered.lines.slice(0, 5).map((l, i) => (
                  <li key={l.pv[0]} data-played={considered.played === i ? '' : undefined}>
                    <b>{written(considered.fen, l.pv[0])}</b>
                    <span className={styles.bar}><i style={{ transform: `scaleX(${considered.odds[i]})` }} /></span>
                    <span>{Math.round(considered.odds[i] * 100)}%</span>
                    <span>{scored(white(l, considered.fen.split(' ')[1] as Side))}</span>
                  </li>
                ))}
              </ol>
              <p className={styles.small}>{(considered.lines[0]?.nodes ?? 0).toLocaleString('en-GB')} positions looked at, {considered.lines[0]?.depth ?? 0} half-moves ahead. The bar is how likely it was to play each one.</p>
            </>
          ) : <p className={styles.small}>On its turn, the moves it’s weighing up appear here and as arrows on the board.</p>}
        </section>

        <section aria-labelledby="chess-hill">
          <div className={styles.row}><h2 id="chess-hill" className={styles.k}>Who’s ahead</h2><span className={styles.small}>{now === null || now === undefined || pos.over ? '' : Math.abs(now) < 40 ? 'about even' : `${now > 0 ? 'white' : 'black'}, ${scored(Math.abs(now)).replace('+', '')}`}</span></div>
          <svg className={styles.hill} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            {top.length > 1 && <path data-fill="" d={`M0 ${H}L${top.join('L')}L${((hill[hill.length - 1][0] / span) * W).toFixed(1)} ${H}Z`} />}
            <path data-mid="" d={`M0 ${H / 2}H${W}`} />
            {top.length > 1 && <path d={`M${top.join('L')}`} />}
            <path data-now="" d={`M${(ply / span) * W} 0V${H}`} />
          </svg>
          {game.length > 1 && (
            <ol className={styles.moves} aria-label="Moves">
              {game.slice(1).map((p, i) => <li key={i} data-n={i % 2 ? undefined : `${i / 2 + 1}.`}><button type="button" aria-current={ply === i + 1 || undefined} onClick={() => setView(i + 1 === at ? null : i + 1)}>{p.last!.san}</button></li>)}
            </ol>
          )}
          {ply !== at && <button type="button" className={styles.back} onClick={() => setView(null)}>Back to the game →</button>}
        </section>
      </div>
    </div>
  )
}

import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js'

/** a piece keeps its id (the square it started on) all game, so the board can slide it from place to place */
export type Man = { id: string; sq: Square; type: PieceSymbol; color: Color }
export type Position = { fen: string; men: Man[]; turn: Color; check: Square | null; last: { from: Square; to: Square; san: string; took: boolean } | null; over: End | null }
export type End = { by: 'checkmate' | 'stalemate' | 'repetition' | 'material' | 'fifty'; winner: Color | null }

function ending(c: Chess): End | null {
  if (c.isCheckmate()) return { by: 'checkmate', winner: c.turn() === 'w' ? 'b' : 'w' }
  if (c.isStalemate()) return { by: 'stalemate', winner: null }
  if (c.isInsufficientMaterial()) return { by: 'material', winner: null }
  if (c.isThreefoldRepetition()) return { by: 'repetition', winner: null }
  return c.isDraw() ? { by: 'fifty', winner: null } : null
}

/** every position of a game, from its moves as from-to squares ("e2e4", "e7e8q"). A move that isn't legal ends the replay. */
export function replay(moves: string[]): Position[] {
  const c = new Chess(), at = new Map<Square, string>()
  for (const row of c.board()) for (const p of row) if (p) at.set(p.square, p.square)
  const snap = (last: Position['last']): Position => {
    const men = c.board().flat().filter((p) => p !== null).map((p) => ({ id: at.get(p.square)!, sq: p.square, type: p.type, color: p.color }))
    const turn = c.turn()
    return { fen: c.fen(), men, turn, last, over: ending(c), check: c.isCheck() ? men.find((m) => m.type === 'k' && m.color === turn)!.sq : null }
  }
  const out = [snap(null)]
  for (const m of moves) {
    let v
    try { v = c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }) } catch { break }
    const id = at.get(v.from)!, rank = v.from[1]
    if (v.isEnPassant()) at.delete(`${v.to[0]}${rank}` as Square)
    at.delete(v.from); at.set(v.to, id)
    if (v.isKingsideCastle() || v.isQueensideCastle()) {
      const [a, b] = (v.isKingsideCastle() ? ['h', 'f'] : ['a', 'd']).map((f) => `${f}${rank}` as Square)
      at.set(b, at.get(a)!); at.delete(a)
    }
    out.push(snap({ from: v.from, to: v.to, san: v.san, took: v.isCapture() || v.isEnPassant() }))
  }
  return out
}

/** where a piece may go, and whether going there promotes it */
export function reach(fen: string, from: Square): Map<Square, boolean> {
  return new Map(new Chess(fen).moves({ square: from, verbose: true }).map((m) => [m.to, m.isPromotion()]))
}
/** "e2e4" → "e4", as it is written down */
export function written(fen: string, uci: string): string {
  try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san } catch { return uci }
}
export const NAMES: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }
/** a score as chess players write it, from White's side: +0.4, −1.2, or mate in n */
export const scored = (cp: number) => (Math.abs(cp) > 9000 ? `${cp < 0 ? '−' : ''}mate in ${10_000 - Math.abs(cp)}` : `${cp < 0 ? '−' : '+'}${(Math.abs(cp) / 100).toFixed(1)}`)

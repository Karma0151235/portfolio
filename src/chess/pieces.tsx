import type { Color, PieceSymbol } from 'chess.js'
import styles from './chess.module.css'

const FOOT = 'M25 87H75L70 77H30Z'
/** the set, drawn for this room: the rook is a tower, the king a gabled church, the bishop its mitre. [solids, details] */
const SHAPES: Record<PieceSymbol, [string[], string]> = {
  p: [['M50 28a11 11 0 1 1-.01 0Z', 'M40 50H60L65 77H35Z', FOOT], ''],
  r: [['M36 42H64L68 77H32Z', 'M30 42V22H40V29H45V22H55V29H60V22H70V42Z', FOOT], 'M50 77V64a5 5 0 0 0-10 0V77M55 53h5'],
  n: [['M33 77C33 61 46 58 47 48C41 53 34 55 28 51L25 43C31 36 34 28 43 23L45 13L53 20C69 25 73 45 67 77Z', FOOT], 'M43 33h.1M54 30C61 36 62 46 60 56'],
  b: [['M44 53H56L64 77H36Z', 'M50 13C65 26 67 42 57 53H43C33 42 35 26 50 13Z', FOOT], 'M50 26V43M43 33H57'],
  q: [['M40 48H60L67 77H33Z', 'M28 25L40 48H60L72 25L60 35L50 17L40 35Z', FOOT], 'M38 57H62'],
  k: [['M37 49H63L68 77H32Z', 'M34 49V35L50 23L66 35V49Z', 'M48 23V18H43V14H48V8H52V14H57V18H52V23Z', FOOT], 'M50 77V65a5 5 0 0 0-10 0V77M50 40h.1'],
}
export function Piece({ type, color }: { type: PieceSymbol; color: Color }) {
  const [solid, detail] = SHAPES[type]
  return (
    <svg viewBox="0 0 100 100" className={styles.piece} data-color={color} aria-hidden="true">
      {solid.map((d, i) => <path key={i} d={d} />)}{detail && <path className={styles.detail} d={detail} />}
    </svg>
  )
}

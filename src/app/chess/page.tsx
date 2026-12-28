import type { Metadata } from 'next'
import { Table } from '@/chess/Table'
import { RoomHeader } from '@/rooms/RoomHeader'
import { pageMeta } from '@/seo/meta'
import { TopBar } from '@/ui/TopBar'
import room from '@/rooms/room.module.css'
import styles from '@/chess/chess.module.css'

export const metadata: Metadata = pageMeta({ path: '/chess', title: 'Chess Parlour', description: 'Play chess against Stockfish in your browser, and watch what it is thinking before it moves.' })

export default function ChessParlour() {
  return (
    <>
      <TopBar room="Chess Parlour" />
      <main id="main" className={room.main}>
        <RoomHeader index="the parlour" title="Chess Parlour"
          lede="A monastery’s parlour was the one room where talking was allowed. This one has a chessboard in it, and an opponent that shows you what it’s thinking before it moves." />
        <Table />
        <section className={styles.notes} aria-label="How it works">
          <div><h2>It runs on your device</h2><p>The opponent is <a href="https://stockfishchess.org">Stockfish</a>, one of the strongest chess engines there is, in a version small enough to run in a browser tab. No server plays your game, and it’s saved only in this browser.</p></div>
          <div><h2>How the levels work</h2><p>Every level asks Stockfish for its best few moves. The Abbot always plays the top one. The others pick between them by chance, and the lower the level, the more often they settle for a worse move.</p></div>
          <div><h2>What’s mine and what isn’t</h2><p>I made the board, the pieces, the levels and the drawing of its thinking. The chess itself is Stockfish’s, shared under the <a href="/chess/COPYING.txt">GPL</a>: <a href="https://github.com/nmrugg/stockfish.js">this build’s source</a>. The rules come from <a href="https://github.com/jhlywa/chess.js">chess.js</a>.</p></div>
        </section>
      </main>
    </>
  )
}

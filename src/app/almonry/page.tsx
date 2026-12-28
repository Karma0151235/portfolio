import type { Metadata } from 'next'
import { Bench } from '@/almonry/Bench'
import { RoomHeader } from '@/rooms/RoomHeader'
import { pageMeta } from '@/seo/meta'
import { TopBar } from '@/ui/TopBar'
import room from '@/rooms/room.module.css'
import notes from '@/chess/chess.module.css'

export const metadata: Metadata = pageMeta({ path: '/almonry', title: 'Almonry', description: 'A free PDF editor: change text, sign, fill in forms, merge and split. Your files never leave your browser.' })

export default function AlmonryRoom() {
  return (
    <>
      <TopBar room="Almonry" />
      <main id="main" className={room.main}>
        <RoomHeader index="the almonry" title="Almonry"
          lede="The almonry is where a cathedral gave things away to whoever needed them. I always need a PDF editor and never know where to get one without paying for Adobe, so I made one, and you can use it too." />
        <Bench />
        <section className={notes.notes} aria-label="Good to know">
          <div><h2>Your files stay with you</h2><p>The editor runs in this page. Nothing you open is uploaded, there’s no account, and closing the tab clears the desk. Save before you go.</p></div>
          <div><h2>Covering isn’t deleting</h2><p>Cover and Change text hide what was there, but it’s still inside the file, and someone could dig it out. Don’t rely on them for passwords or ID numbers.</p></div>
          <div><h2>What it’s built on</h2><p><a href="https://mozilla.github.io/pdf.js/">PDF.js</a> draws the pages and <a href="https://github.com/cantoo-scribe/pdf-lib">pdf-lib</a> writes the file. Changed text is set in Helvetica, Times or Courier, so it may not match an unusual font exactly.</p></div>
        </section>
      </main>
    </>
  )
}

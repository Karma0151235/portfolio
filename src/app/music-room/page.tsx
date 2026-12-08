import type { Metadata } from 'next'
import { MusicRoom } from '@/musicroom/MusicRoom'
import { RoomHeader } from '@/rooms/RoomHeader'
import { TopBar } from '@/ui/TopBar'
import styles from '@/rooms/room.module.css'

export const metadata: Metadata = { title: 'Music Room', description: 'Four synthesised instruments: choose which one plays the record, or play them yourself.' }

export default function MusicRoomPage() {
  return (
    <>
      <TopBar room="Music Room" />
      <main id="main" className={styles.main}>
        <RoomHeader index="07 · the music room" title="Music Room"
          lede="Next door to the Song School. Four instruments, every one built from code, with no recordings: hand the record to any of them, or play one yourself." />
        <MusicRoom />
      </main>
    </>
  )
}

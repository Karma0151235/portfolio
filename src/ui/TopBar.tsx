import Link from 'next/link'
import { NowPlaying } from './NowPlaying'
import { SoundToggle } from './SoundToggle'
import styles from './topbar.module.css'

export function TopBar({ room }: { room?: string }) {
  return (
    <header className={styles.bar}>
      <Link href={room ? `/?from=${room.toLowerCase().replace(/[^a-z]/g, "")}` : '/'} className={styles.home}>← plan</Link>
      <span className={styles.name}><span className={styles.who}>Stephen Tee</span>{room ? <span className={styles.room}><span className={styles.who}> / </span>{room}</span> : null}</span>
      <div className={styles.end}>
        {room !== 'Song School' && <NowPlaying />}
        <SoundToggle />
      </div>
    </header>
  )
}

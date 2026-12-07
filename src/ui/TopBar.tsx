import Link from 'next/link'
import { SoundToggle } from './SoundToggle'
import styles from './topbar.module.css'

export function TopBar({ room }: { room?: string }) {
  return (
    <header className={styles.bar}>
      <Link href={room ? `/?from=${room.toLowerCase()}` : '/'} className={styles.home}>← plan</Link>
      <span className={styles.name}>Stephen Tee{room ? <span className={styles.room}> / {room}</span> : null}</span>
      <SoundToggle />
    </header>
  )
}

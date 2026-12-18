import { PlanLink } from '@/home/PlanLink'
import { NowPlaying } from './NowPlaying'
import { SoundToggle } from './SoundToggle'
import { ThemeToggle } from './ThemeToggle'
import { UpLink } from './UpLink'
import styles from './topbar.module.css'

/**
 * The bar on every page. The back link goes up one level (a story to its room, a room to the plan), and the crumbs
 * are links to each level: Stephen Tee (the plan) / the room / the page.
 */
export function TopBar({ room, page, roomHref }: { room?: string; page?: string; roomHref?: string }) {
  const id = room?.toLowerCase().replace(/[^a-z]/g, '')
  const story = !!(page && roomHref)
  return (
    <header className={styles.bar}>
      {story
        ? <UpLink href={roomHref!} className={styles.home}>← {room}</UpLink>
        : <PlanLink room={id} className={styles.home}>← plan</PlanLink>}
      <nav className={styles.name} aria-label="Breadcrumb">
        <PlanLink room={id} className={`${styles.who} ${styles.crumb}`}>Stephen Tee</PlanLink>
        {room && <span className={styles.room}><span className={styles.who}> / </span>
          {story ? <UpLink href={roomHref!} className={styles.crumb}>{room}</UpLink> : <span aria-current="page">{room}</span>}
        </span>}
        {story && <span className={styles.room}><span className={styles.who}> / </span><span className={styles.page} aria-current="page">{page}</span></span>}
      </nav>
      <div className={styles.end}>
        {room !== 'Song School' && <NowPlaying />}
        <SoundToggle />
        <ThemeToggle />
      </div>
    </header>
  )
}

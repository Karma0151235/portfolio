import styles from './room.module.css'

export function RoomHeader({ index, title, lede }: { index: string; title: string; lede: string }) {
  return (
    <header className={styles.head}>
      <div className="eyebrow">Room {index}</div>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.lede}>{lede}</p>
    </header>
  )
}

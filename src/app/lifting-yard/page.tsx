import type { Metadata } from 'next'
import { AS_OF, BESTS, MEET, NOVICE_CUP, VOLUNTEERED } from '@/content/lifting'
import { Experiments } from '@/lifting/Experiments'
import { Lifts } from '@/lifting/Lifts'
import { day, LOG } from '@/lifting/log'
import { Wall } from '@/lifting/Wall'
import { RoomHeader } from '@/rooms/RoomHeader'
import { pageMeta } from '@/seo/meta'
import { Logo } from '@/ui/Logo'
import { Outcomes } from '@/ui/Outcomes'
import { TopBar } from '@/ui/TopBar'
import room from '@/rooms/room.module.css'
import styles from '@/lifting/lifting.module.css'

export const metadata: Metadata = pageMeta({ path: '/lifting-yard', title: 'Lifting Yard', description: 'Powerlifting, kept as a log: every session since May 2023, what my coach and I have tried, and what it did.' })

/** kilograms → how far along the meet's scale */
const along = (kg: number) => `${((kg - 60) / 170) * 100}%`

export default function LiftingYard() {
  return (
    <>
      <TopBar room="Lifting Yard" />
      <main id="main" className={room.main}>
        <RoomHeader index="the lifting yard" title="Lifting Yard"
          lede="Medieval builders raised stone with a treadwheel crane: someone walked inside the wheel, and the block went up. This yard is for my own lifting. My coach writes the programme, and I do the work and write it all down." />
        <Outcomes items={BESTS} />

        <section className={styles.section} aria-labelledby="wall">
          <h2 id="wall">Every session is a stone</h2>
          <p>All {LOG.sessions} sessions I’d logged as of {day(AS_OF)}, the oldest at the bottom. From May 2024 each row is one training block. A wider stone had more working sets, and the red ones are records. Press any of them to read that day.</p>
          <Wall />
        </section>

        <section className={styles.section} aria-labelledby="tried">
          <h2 id="tried">Things I’ve tried</h2>
          <Experiments />
        </section>

        <section className={styles.section} aria-labelledby="lifts">
          <h2 id="lifts">The lifts</h2>
          <p>My main barbell and dumbbell lifts, with the best set on each. Machines are left out, because the same number feels different on every gym’s machine. Press a lift for its history; the top three have clips.</p>
          <Lifts />
        </section>

        <section className={styles.section} aria-labelledby="meets">
          <h2 id="meets">Competing</h2>
          <p>I’ve done one meet, the <a href={NOVICE_CUP}>Strength Academy Novice Cup</a> on 19 January 2024, eight months after I started keeping a log. It’s for beginners, run the day before the main event. I squatted 150, benched 85 and pulled 172.5 conventional, for a total of 407.5 kg.</p>
          <dl className={styles.meet}>
            {MEET.map(([name, then, now]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>
                  <i style={{ left: along(then), right: `calc(100% - ${along(now)})` }} />
                  <b style={{ left: along(then) }}><span className="sr-only">at the meet, </span>{then}</b>
                  <b style={{ left: along(now) }} data-now=""><span className="sr-only">best since, </span>{now}</b>
                </dd>
              </div>
            ))}
          </dl>
          <p className={styles.key}>Hollow is the meet, in kilograms, and red is my best since. Those are training lifts, and I pull sumo now.</p>
          <div className={styles.volunteer}>
            <div>
              <p>I’ve also loaded plates and spotted at three Malaysian Association for Powerlifting meets.</p>
              <ul>{VOLUNTEERED.map((v) => <li key={v.name}><a href={v.href}>{v.name}</a><span>{v.where}</span></li>)}</ul>
            </div>
            <div className={styles.crest}><Logo id="map" draw="scroll" /></div>
          </div>
        </section>
      </main>
    </>
  )
}

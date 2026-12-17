import type { Architecture as Arch, FigureSpec } from '@/content/types'
import { Figure } from '@/sketch/Figure'
import styles from './viewer.module.css'

/** "How it's built": the product's real system drawn as a site, with a key naming every component's technology. */
export function Architecture({ arch, slug }: { arch: Arch; slug: string }) {
  const spec: FigureSpec = {
    builder: 'system',
    params: arch,
    caption: arch.caption,
    frustum: 11,
    brief: 'Claim: how the product is actually built. Drawing: each real component as a building on one site, read left to right as data flows, arrows on the conduits, a vermilion packet on the request path, every building named and numbered as in the key.',
    labels: arch.nodes.map((n, i) => ({ anchor: n.id, value: n.label, caption: String(i + 1).padStart(2, '0'), side: 'left', tag: true, showAt: 0.55 })),
  }
  const seed = slug.split('').reduce((a, c) => a + c.charCodeAt(0), 7)
  return (
    <section className={styles.system} aria-labelledby={`${slug}-arch`}>
      <h2 id={`${slug}-arch`} className="eyebrow">How it&apos;s built</h2>
      <Figure spec={spec} seed={seed} n={4} className={styles.archFig} />
      <ol className={styles.key} aria-label="Components">
        {arch.nodes.map((n) => (
          <li key={n.id} data-kind={n.kind}><b>{n.label}</b><i className={styles.sep}>: </i><span>{n.tech}</span></li>
        ))}
      </ol>
    </section>
  )
}

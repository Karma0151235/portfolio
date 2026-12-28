'use client'
import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, type ReactNode, type Ref } from 'react'
import { grow } from '@/pop/pop'
import { sound } from '@/ui/sound'
import treasury from '@/treasury/treasury.module.css'
import styles from './lifting.module.css'

export type PanelHandle = { close: () => void }

/**
 * A card that grows out of whatever was pressed and shrinks back into it, as the Treasury's do. A native dialog, so
 * the page behind it is inert and Escape closes it. `from` may change while it is open (stepping along the wall): it
 * then closes into the new one. `film` fits the card to the film in it, and may open over another card.
 */
export function Panel({ from, onClose, eyebrow, actions, title, children, film, ref }: {
  from: () => Element | null; onClose: () => void; eyebrow: ReactNode; actions?: ReactNode; title: string; children: ReactNode; film?: boolean; ref?: Ref<PanelHandle>
}) {
  const id = useId(), dialog = useRef<HTMLDialogElement>(null), closing = useRef(false), source = useRef(from), done = useRef(onClose)
  useLayoutEffect(() => { source.current = from; done.current = onClose })

  useLayoutEffect(() => {
    const el = dialog.current!, at = source.current()
    if (!el.open) el.showModal()
    if (at) void grow(el, at, { ms: 460 })
    return () => el.close()
  }, [])
  useEffect(() => {
    const was = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = was }
  }, [])

  const close = useCallback(() => {
    const el = dialog.current, at = source.current()
    if (!el || closing.current) return
    closing.current = true; el.dataset.closing = ''; sound.note(0, 'back')
    el.querySelectorAll('video').forEach((v) => v.pause())
    void (at ? grow(el, at, { reverse: true, ms: 420 }) : Promise.resolve()).then(() => done.current())
  }, [])
  useImperativeHandle(ref, () => ({ close }), [close])

  return (
    <dialog ref={dialog} className={`${styles.panel} ${film ? styles.filmPanel : ''}`} aria-labelledby={id}
      onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); close() }} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className={styles.inner}>
        <div className={styles.panelHead}>
          <span className="eyebrow">{eyebrow}</span>
          <div>{actions}<button type="button" className={treasury.close} onClick={close}>Close ✕</button></div>
        </div>
        <h3 id={id} className={styles.panelTitle}>{title}</h3>
        {children}
      </div>
    </dialog>
  )
}

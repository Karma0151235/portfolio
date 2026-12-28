import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'

/**
 * The pill that slides under the chosen chip. It takes the chip's own row and height, so when the chips wrap onto two
 * lines (phones) it sits on its chip instead of stretching over every row.
 */
export function usePill(bar: RefObject<HTMLElement | null>, index: number): CSSProperties | null {
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  useLayoutEffect(() => {
    const measure = () => {
      const b = bar.current?.querySelectorAll<HTMLButtonElement>('button')[index]
      if (b) setPill({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight })
    }
    measure()
    window.addEventListener('resize', measure)
    // a bar inside a card that is still opening has no size yet: measured again once it does
    const ro = typeof ResizeObserver === 'undefined' || !bar.current ? null : new ResizeObserver(measure)
    if (bar.current) ro?.observe(bar.current)
    return () => { window.removeEventListener('resize', measure); ro?.disconnect() }
  }, [bar, index])
  return pill && { transform: `translate(${pill.x}px, ${pill.y}px)`, width: pill.w, height: pill.h }
}

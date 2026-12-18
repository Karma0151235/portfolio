export type Theme = 'light' | 'dark'

const KEY = 'pf.theme'
const listeners = new Set<(t: Theme) => void>()

/**
 * Light or dark, kept on <html data-theme>: every colour on the site follows it (CSS variables, and the 3D scenes
 * through subscribe). The visitor's choice is remembered; a first visit follows the device's own setting.
 */
export const theme = {
  get(): Theme {
    return typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
  },
  /** the theme `el` is showing: the page's, unless the ink has already given its part of the page the other one */
  at(el: Element | null | undefined): Theme {
    const owner = el?.closest<HTMLElement>('[data-theme]')
    return owner ? (owner.dataset.theme === 'dark' ? 'dark' : 'light') : theme.get()
  },
  set(t: Theme) {
    const html = document.documentElement
    // every colour lands at once: a colour easing across (the plan's sky takes 2.4s) would show half-switched
    html.classList.add('theme-snap')
    html.dataset.theme = t
    html.style.colorScheme = t
    void getComputedStyle(html).color // apply the new colours now, with transitions still held
    requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('theme-snap')))
    try { localStorage.setItem(KEY, t) } catch {}
    listeners.forEach((l) => l(t))
  },
  subscribe(l: (t: Theme) => void) { listeners.add(l); return () => { listeners.delete(l) } },
}

/**
 * Runs in <head> before anything is painted, so a dark visitor never sees a light page first. Self-contained: it
 * is inlined as text, so it can use nothing from this module.
 */
export const THEME_BOOT = `(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem(${JSON.stringify(KEY)})}catch(e){}
if(t!=="dark"&&t!=="light"){t="light";try{if(matchMedia("(prefers-color-scheme: dark)").matches)t="dark"}catch(e){}}
d.dataset.theme=t;d.style.colorScheme=t})()`

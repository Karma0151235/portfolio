import { render } from '@testing-library/react'
import { ThemeIcon } from './ThemeIcon'

describe('ThemeIcon', () => {
  afterEach(() => { delete document.documentElement.dataset.theme; document.head.innerHTML = '' })
  it('keeps the dark icon when a page change puts the site\'s own icons back in the head', async () => {
    document.documentElement.dataset.theme = 'dark'
    document.head.innerHTML = '<link rel="icon" href="/icon.svg" type="image/svg+xml">'
    render(<ThemeIcon />)
    const fresh = document.createElement('link'); fresh.rel = 'icon'; fresh.type = 'image/x-icon'; fresh.href = '/favicon.ico'
    document.head.appendChild(fresh) // as the next page's metadata does
    await new Promise((r) => setTimeout(r, 0))
    for (const l of document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')) expect(decodeURIComponent(l.href)).toContain('#0C0E13')
  })
})

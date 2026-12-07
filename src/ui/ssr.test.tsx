import { renderToString } from 'react-dom/server'
import { Outcomes } from './Outcomes'
import { Figure } from '@/sketch/Figure'

describe('server HTML', () => {
  it('shows real outcome values, not the count-up start', () => {
    const html = renderToString(<Outcomes items={[{ value: 60, prefix: '~', suffix: '%', caption: 'faster' }]} />)
    expect(html).toContain('~60%')
  })
  it('carries figure callouts as text before hydration', () => {
    const html = renderToString(<Figure n={1} seed={1} spec={{ builder: 'city', params: {}, caption: 'x', labels: [{ anchor: 'corner', value: '~50', caption: 'INITIATIVES A YEAR', side: 'left' }] }} />)
    expect(html).toContain('INITIATIVES A YEAR')
  })
})

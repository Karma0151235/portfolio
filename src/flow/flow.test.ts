import { layoutFlow, SLOT } from './layout'

const items = [
  { id: 'a', label: 'A', category: 'X', outcome: 'P' },
  { id: 'b', label: 'B', category: 'X', outcome: 'Q' },
  { id: 'c', label: 'C', category: 'Y', outcome: 'P' },
]

describe('layoutFlow', () => {
  const L = layoutFlow(items, ['X', 'Y'], ['P', 'Q'], { w: 900, h: 300 })

  it('gives every item one edge in and one edge out', () => {
    for (const it of items) expect(L.edges.filter((e) => e.item === it.id)).toHaveLength(2)
  })
  it('sizes category nodes by how many items flow through them', () => {
    expect(L.categories.find((n) => n.id === 'X')!.h).toBe(2 * SLOT)
    expect(L.categories.find((n) => n.id === 'Y')!.h).toBe(1 * SLOT)
  })
  it('never overlaps item nodes', () => {
    const ys = [...L.items].sort((a, b) => a.y - b.y)
    for (let i = 1; i < ys.length; i++) expect(ys[i].y).toBeGreaterThanOrEqual(ys[i - 1].y + ys[i - 1].h)
  })
  it('drops categories and outcomes nothing flows through', () => {
    const L2 = layoutFlow(items, ['X', 'Y', 'Z'], ['P', 'Q', 'R'], { w: 900, h: 300 })
    expect(L2.categories.map((n) => n.id)).toEqual(['X', 'Y'])
    expect(L2.outcomes.map((n) => n.id)).toEqual(['P', 'Q'])
  })
})

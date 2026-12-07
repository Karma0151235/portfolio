export const SLOT = 13

export type FlowItem = { id: string; label: string; category: string; outcome: string; status?: string }
export type FlowNode = { id: string; label: string; x: number; y: number; h: number }
export type FlowEdge = { item: string; d: string }
export type FlowLayout = { categories: FlowNode[]; items: FlowNode[]; outcomes: FlowNode[]; edges: FlowEdge[]; w: number; h: number; xs: [number, number, number] }

const ITEM_H = 26

function column(labels: string[], x: number, heights: number[], h: number): FlowNode[] {
  const total = heights.reduce((a, b) => a + b, 0)
  const gap = labels.length > 1 ? (h - 40 - total) / (labels.length - 1) : 0
  let y = labels.length > 1 ? 20 : (h - total) / 2
  return labels.map((label, i) => { const n = { id: label, label, x, y, h: heights[i] }; y += heights[i] + Math.max(gap, 8); return n })
}

const bez = (x1: number, y1: number, x2: number, y2: number) => {
  const mx = (x1 + x2) / 2
  return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`
}

/** Three-column flow: category → item → outcome, edges stacked in SLOT-high lanes. */
export function layoutFlow(items: FlowItem[], categories: string[], outcomes: string[], size: { w: number; h: number }): FlowLayout {
  const cats = categories.filter((c) => items.some((i) => i.category === c))
  const outs = outcomes.filter((o) => items.some((i) => i.outcome === o))
  const xs: [number, number, number] = [size.w * 0.14, size.w * 0.48, size.w * 0.84]
  const catN = column(cats, xs[0], cats.map((c) => items.filter((i) => i.category === c).length * SLOT), size.h)
  const outN = column(outs, xs[2], outs.map((o) => items.filter((i) => i.outcome === o).length * SLOT), size.h)
  const itemN = column(items.map((i) => i.label), xs[1], items.map(() => ITEM_H), size.h).map((n, k) => ({ ...n, id: items[k].id }))
  const usedC = new Map<string, number>(), usedO = new Map<string, number>()
  const edges: FlowEdge[] = []
  items.forEach((it, k) => {
    const c = catN.find((n) => n.id === it.category)!, o = outN.find((n) => n.id === it.outcome)!, n = itemN[k]
    const uc = usedC.get(c.id) ?? 0, uo = usedO.get(o.id) ?? 0
    usedC.set(c.id, uc + 1); usedO.set(o.id, uo + 1)
    const yc = c.y + uc * SLOT + SLOT / 2, yo = o.y + uo * SLOT + SLOT / 2, yi = n.y + n.h / 2
    edges.push({ item: it.id, d: bez(xs[0] + 3, yc, xs[1] - 74, yi) }, { item: it.id, d: bez(xs[1] + 74, yi, xs[2] - 3, yo) })
  })
  return { categories: catN, items: itemN, outcomes: outN, edges, w: size.w, h: size.h, xs }
}

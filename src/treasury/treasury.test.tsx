import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { AwardPlan } from './AwardPlan'
import { recognition } from '@/content'

describe('AwardPlan', () => {
  it('draws one bay per award, each with its logos', () => {
    render(<AwardPlan awards={recognition} />)
    const bays = screen.getAllByRole('button', { name: /details/i })
    expect(bays).toHaveLength(6)
    const hack = screen.getByRole('button', { name: /HackLab/ })
    for (const n of ['AmBank', 'Huawei', 'Microsoft']) expect(within(hack).getByRole('img', { name: n })).toBeInTheDocument()
  })

  it('expands a bay into its detail, linking the related story, and closes on Escape', () => {
    render(<AwardPlan awards={recognition} />)
    act(() => { fireEvent.click(screen.getByRole('button', { name: /HackLab/ })) })
    const panel = screen.getByRole('dialog', { name: /HackLab/ })
    expect(within(panel).getByRole('link', { name: /FinIntel|story/i })).toHaveAttribute('href', '/work/finintel')
    expect(within(panel).getByRole('button', { name: /close/i })).toHaveFocus()
    act(() => { fireEvent.keyDown(panel, { key: 'Escape' }) })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: /HackLab/ })).toHaveFocus()
  })
})

describe('AwardPlan escape', () => {
  it('closes on Escape even before focus has moved into the panel', () => {
    render(<AwardPlan awards={recognition} />)
    act(() => { fireEvent.click(screen.getByRole('button', { name: /HackLab/ })) })
    ;(document.activeElement as HTMLElement | null)?.blur()
    act(() => { fireEvent.keyDown(document.body, { key: 'Escape' }) })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

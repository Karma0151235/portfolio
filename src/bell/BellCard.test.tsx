import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BellCard } from './BellCard'

describe('the bell card', () => {
  it('says the phone buzzed only when it did', () => {
    const { rerender } = render(<BellCard status="sent" onClose={() => {}} onNote={async () => 'sent'} />)
    expect(screen.getByText("Rung. Stephen's phone just buzzed.")).toBeInTheDocument()
    rerender(<BellCard status="limited" onClose={() => {}} onNote={async () => 'sent'} />)
    expect(screen.getByText('Rung.')).toBeInTheDocument()
    rerender(<BellCard status="unavailable" onClose={() => {}} onNote={async () => 'sent'} />)
    expect(screen.getByText("Rung, but the message couldn't be sent.")).toBeInTheDocument()
  })

  it('renders nothing while closed', () => {
    const { container } = render(<BellCard status={null} onClose={() => {}} onNote={async () => 'sent'} />)
    expect(container.textContent).toBe('')
  })

  it('sends a note, says so, and closes itself', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const onNote = vi.fn(async () => 'sent' as const), onClose = vi.fn()
    render(<BellCard status="sent" onClose={onClose} onNote={onNote} />)
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const send = screen.getByRole('button', { name: 'Send note' })
    expect(send).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: 'Add a note' }), '  Free for a chat? a@b.co  {Enter}')
    expect(onNote).toHaveBeenCalledWith('Free for a chat? a@b.co', false)
    expect(await screen.findByText('Sent.')).toBeInTheDocument()
    await act(async () => { vi.advanceTimersByTime(1700) })
    expect(onClose).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('puts the cursor in the note field with a mouse, but not on touch (no keyboard popping up)', () => {
    const fine = (m: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('fine') && m, media: q, addEventListener() {}, removeEventListener() {} }))
    fine(true)
    const a = render(<BellCard status="sent" onClose={() => {}} onNote={async () => 'sent'} />)
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Add a note' }))
    a.unmount(); fine(false)
    render(<BellCard status="sent" onClose={() => {}} onNote={async () => 'sent'} />)
    expect(document.activeElement).not.toBe(screen.getByRole('textbox', { name: 'Add a note' }))
    vi.unstubAllGlobals()
  })

  it('closes with Escape or the ×', async () => {
    const onClose = vi.fn()
    render(<BellCard status="sent" onClose={onClose} onNote={async () => 'sent'} />)
    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
  it('asks before a note goes in the visitors\' book: unticked unless the visitor ticks it', async () => {
    const onNote = vi.fn(async () => 'sent' as const)
    render(<BellCard status="sent" onClose={() => {}} onNote={onNote} />)
    const box = screen.getByRole('checkbox', { name: /sign the visitors' book/i })
    expect(box).not.toBeChecked()
    await userEvent.click(box)
    await userEvent.type(screen.getByRole('textbox', { name: 'Add a note' }), 'Lovely plan{Enter}')
    expect(onNote).toHaveBeenCalledWith('Lovely plan', true)
  })
})

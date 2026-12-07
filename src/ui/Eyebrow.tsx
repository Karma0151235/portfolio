export function Eyebrow({ children, red }: { children: React.ReactNode; red?: boolean }) {
  return <div className="eyebrow" style={red ? { color: 'var(--red)' } : undefined}>{children}</div>
}

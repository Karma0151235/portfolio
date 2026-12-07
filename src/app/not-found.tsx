import Link from 'next/link'

export default function NotFound() {
  return (
    <main id="main" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div>
        <p className="eyebrow">404 · not on the plan</p>
        <h1 style={{ font: '500 40px/1.1 var(--sans)', letterSpacing: '-.04em', marginTop: 12 }}>This room isn&apos;t on the plan.</h1>
        <p style={{ marginTop: 18 }}><Link href="/" className="eyebrow">← back to the plan</Link></p>
      </div>
    </main>
  )
}

import Link from 'next/link'

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="eyebrow" style={{ textDecoration: 'none' }}>← {children}</Link>
}

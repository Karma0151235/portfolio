import { createHash } from 'node:crypto'
import { parseLetter, saveLetter, type Letter } from '@/contact/letter'
import { site } from '@/content'
import { redis } from '@/server/redis'

export const dynamic = 'force-dynamic'

/** for the daily limit only: a salted hash of the address, never the address itself */
function visitor(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'
  return createHash('sha256').update(`${process.env.BELL_SALT ?? 'pf-bell'}:letter:${ip}`).digest('hex').slice(0, 32)
}
const text = (l: Letter) => `${l.message}\n\n${l.name || 'No name given'}\n${l.way === 'email' ? 'Email' : 'Phone'}: ${l.contact}`

/** his phone, through ntfy: the title rides in a header (ASCII only), the visitor's words in the body */
async function phone(l: Letter) {
  const topic = process.env.NTFY_TOPIC
  if (!topic) return false
  return (await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, { method: 'POST', headers: { Title: 'A letter from the site', Tags: 'dove' }, body: text(l), signal: AbortSignal.timeout(6000) })).ok
}
/** his inbox, through Resend, once RESEND_API_KEY is set; replying to it answers the visitor */
async function email(l: Letter) {
  const key = process.env.RESEND_API_KEY, to = process.env.LETTER_TO || site.email
  if (!key || !to) return false
  return (await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(6000),
    body: JSON.stringify({ from: process.env.LETTER_FROM || 'Portfolio <onboarding@resend.dev>', to: [to], subject: `A letter from ${l.name || l.contact}`, text: text(l), ...(l.way === 'email' && { reply_to: l.contact }) }),
  })).ok
}

export async function POST(req: Request) {
  const l = parseLetter(await req.json().catch(() => null))
  if (!l) return Response.json({ ok: false, reason: 'invalid' }, { status: 400 })
  const r = await saveLetter(redis(), l, visitor(req), Date.now(), [phone, email])
  return Response.json(r.body, { status: r.status })
}

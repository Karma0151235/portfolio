/**
 * The sun over Kuala Lumpur, now: where it stands in the sky, and what light that makes on the model. Architects
 * call this a sun study. By day the shadows swing round with the real sun, warm at either end of it; after dusk
 * the paper cools and there are no shadows. The day's sun path is drawn over the model, with the sun on it.
 */

const KL = { lat: 3.139, lon: 101.687 }
const rad = Math.PI / 180

/** the sun's altitude above the horizon and its azimuth clockwise from north, radians (NOAA's approximation) */
export function sunAt(date: Date, { lat, lon } = KL) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1)
  const day = Math.floor((date.getTime() - start) / 86_400_000) // 0-based day of the year
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600
  const g = ((2 * Math.PI) / 365) * (day + (hours - 12) / 24)
  const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  const solarMinutes = hours * 60 + eqtime + 4 * lon
  const ha = (solarMinutes / 4 - 180) * rad // hour angle: 0 at solar noon, positive in the afternoon
  const phi = lat * rad
  const alt = Math.asin(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(ha))
  // measured from south, westward; turned to from north, clockwise
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi)) + Math.PI
  return { alt, az: ((az % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) }
}

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export type Sky = {
  alt: number
  az: number
  /** 1 in daylight, 0 at night, easing through civil twilight (the sun 6 degrees either side of the horizon) */
  day: number
  /** 0..1, how golden the light is: strongest with the sun low */
  warm: number
  night: boolean
  /** the time in Kuala Lumpur, for the caption */
  clock: string
  /** today's sun path, every quarter hour the sun is up; `hour` is set on the whole hours (KL time, 0-23) */
  path: { alt: number; az: number; hour?: number }[]
}

/** the day's arc of the sun over Kuala Lumpur, sampled every quarter hour while it is above the horizon */
export function sunPath(date: Date): Sky['path'] {
  const kl = new Date(date.getTime() + 8 * 3_600_000)
  const midnight = Date.UTC(kl.getUTCFullYear(), kl.getUTCMonth(), kl.getUTCDate()) - 8 * 3_600_000
  const out: Sky['path'] = []
  for (let q = 0; q < 96; q++) {
    const s = sunAt(new Date(midnight + q * 900_000))
    if (s.alt > 0) out.push(q % 4 ? s : { ...s, hour: q / 4 })
  }
  return out
}

export function skyAt(date: Date): Sky {
  const { alt, az } = sunAt(date)
  const day = smooth(-6 * rad, 6 * rad, alt)
  const warm = day * (1 - smooth(4 * rad, 28 * rad, alt))
  const clock = date.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kuala_Lumpur', hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase()
  return { alt, az, day, warm, night: day < 0.5, clock, path: sunPath(date) }
}

/**
 * Today's date at a given time in Kuala Lumpur (UTC+8, no daylight saving), for previewing the sky with
 * ?sky=21:30 in the address bar.
 */
export function klTime(hhmm: string, now = new Date()): Date | null {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(hhmm)
  if (!m || +m[1] > 23 || +m[2] > 59) return null
  const kl = new Date(now.getTime() + 8 * 3_600_000) // the KL calendar date
  return new Date(Date.UTC(kl.getUTCFullYear(), kl.getUTCMonth(), kl.getUTCDate(), +m[1] - 8, +m[2]))
}

/** the rooms this browser has opened, kept locally (never sent anywhere) so the plan can stop pointing at the tour */
const KEY = 'pf.rooms'

export function roomsSeen(): string[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v : [] } catch { return [] }
}

export function noteRoom(room: string) {
  try {
    const seen = roomsSeen()
    if (!seen.includes(room)) localStorage.setItem(KEY, JSON.stringify([...seen, room]))
  } catch {}
}

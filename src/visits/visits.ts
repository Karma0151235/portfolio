import { ROOMS, type RoomId } from '@/home/plan'

/** a past visit, as the plan shows it: when it began and the rooms opened, in order. Nothing about who. */
export type Visit = { t: number; rooms: RoomId[] }

/** the few Redis commands the store needs (Upstash's client has them all) */
export type Kv = {
  get<T>(k: string): Promise<T | null>
  set(k: string, v: unknown, opts?: { ex?: number; nx?: boolean }): Promise<unknown>
  mget<T>(...ks: string[]): Promise<(T | null)[]>
  lpush(k: string, v: string): Promise<number>
  ltrim(k: string, a: number, b: number): Promise<unknown>
  lrange(k: string, a: number, b: number): Promise<string[]>
  incr(k: string): Promise<number>
  expire(k: string, s: number): Promise<unknown>
}

export const MAX_ROOMS = 12
const ROOM_IDS = new Set<string>(ROOMS.map((r) => r.id))
const BY_PATH = new Map(ROOMS.map((r) => [r.href.slice(1), r.id]))

/** the room a page belongs to (`/projects/finintel` → projects); the home page and other pages are no room */
export const roomFromPath = (path: string): RoomId | null => BY_PATH.get(path.split('/')[1] ?? '') ?? null

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|whatsapp|telegram|discord|slack/i
export const isBot = (ua: string) => BOT.test(ua)

export function appendRoom(v: Visit, r: RoomId): Visit {
  if (v.rooms[v.rooms.length - 1] === r || v.rooms.length >= MAX_ROOMS) return v
  return { ...v, rooms: [...v.rooms, r] }
}

/** a POST body, validated: an id the browser made up, and optionally the room just opened */
export function parseVisitPost(body: unknown): { id: string; room: RoomId | null } | null {
  if (!body || typeof body !== 'object') return null
  const { id, room } = body as { id?: unknown; room?: unknown }
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{16,40}$/.test(id)) return null
  if (room === undefined || room === null) return { id, room: null }
  return typeof room === 'string' && ROOM_IDS.has(room) ? { id, room: room as RoomId } : null
}

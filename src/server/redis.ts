import { Redis } from '@upstash/redis'
import type { Kv } from '@/visits/visits'

let client: Redis | null = null
/**
 * The Upstash store, or null when this deployment has none (local dev, tests, a preview without env vars):
 * callers then do nothing and say so. The Marketplace sets KV_REST_API_*; Upstash's own names also work.
 */
export function redis(): Kv | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  client ??= new Redis({ url, token })
  return client as unknown as Kv
}

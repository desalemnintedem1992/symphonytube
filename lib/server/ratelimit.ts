import { HttpError } from "./files"

// Limiteur à fenêtre glissante en mémoire (suffisant pour un serveur unique).
const buckets = new Map<string, number[]>()

export function rateLimit(key: string, max: number, windowMs: number, message = "Trop de requêtes, réessayez bientôt") {
  const now = Date.now()
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs)
  if (hits.length >= max) throw new HttpError(message, 429)
  hits.push(now)
  buckets.set(key, hits)
  if (buckets.size > 50_000) buckets.clear()
}

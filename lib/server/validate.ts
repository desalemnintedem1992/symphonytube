import { CATEGORY_IDS } from "@/lib/video-types"
import { LIMITS } from "./config"
import { HttpError } from "./files"

export interface VideoInput {
  title: string
  description: string
  category: string
  duration: number
  enableDonations: boolean
  allowDownload: boolean
  allowShare: boolean
  premium: boolean
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "")

/** Valide les champs d'une vidéo. En mode "partial" (PATCH), seuls les champs fournis sont contrôlés. */
export function parseVideoInput(body: unknown, partial = false): Partial<VideoInput> {
  if (!body || typeof body !== "object") throw new HttpError("Invalid JSON body", 400)
  const b = body as Record<string, unknown>
  const out: Partial<VideoInput> = {}

  if (!partial || b.title !== undefined) {
    const title = str(b.title)
    if (!title || title.length > LIMITS.TITLE) throw new HttpError(`Title is required (max ${LIMITS.TITLE} chars)`, 400)
    out.title = title
  }
  if (!partial || b.description !== undefined) {
    const description = str(b.description)
    if (description.length > LIMITS.DESCRIPTION) throw new HttpError("Description too long", 400)
    out.description = description
  }
  if (!partial || b.category !== undefined) {
    const category = str(b.category)
    if (!CATEGORY_IDS.includes(category)) throw new HttpError("Invalid category", 400)
    out.category = category
  }
  if (!partial || b.duration !== undefined) {
    const d = Number(b.duration)
    if (!Number.isFinite(d) || d < 0 || d > 60 * 60 * 24) throw new HttpError("Invalid duration", 400)
    out.duration = Math.round(d)
  }
  for (const key of ["enableDonations", "allowDownload", "allowShare", "premium"] as const) {
    if (b[key] !== undefined) {
      if (typeof b[key] !== "boolean") throw new HttpError(`Invalid ${key}`, 400)
      out[key] = b[key] as boolean
    } else if (!partial) {
      out[key] = key === "allowDownload" || key === "premium" ? false : true
    }
  }
  return out
}

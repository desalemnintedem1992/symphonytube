// Types et helpers partagés client/serveur pour les vidéos, commentaires et dons.

export const MAX_VIDEO_MB = 1024 // limite par défaut ; surchargeable côté serveur avec MAX_VIDEO_MB
export const MAX_THUMBNAIL_MB = 2
export const SHORT_MAX_SECONDS = 120
export const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"] as const

export const CATEGORIES = [
  { id: "louange", label: "Louange" },
  { id: "enseignement", label: "Enseignement" },
  { id: "film", label: "Film" },
  { id: "temoignage", label: "Témoignage" },
  { id: "jeunesse", label: "Jeunesse" },
  { id: "priere", label: "Prière" },
  { id: "famille", label: "Famille" },
  { id: "mission", label: "Mission" },
  { id: "autre", label: "Autre" },
] as const

export type CategoryId = (typeof CATEGORIES)[number]["id"]
export const CATEGORY_IDS: readonly string[] = CATEGORIES.map((c) => c.id)

export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id

export type VideoStatus = "uploading" | "ready"

export interface VideoDTO {
  id: string
  ownerUid: string
  ownerUsername: string
  title: string
  description: string
  category: string
  duration: number
  isShort: boolean
  enableDonations: boolean
  allowDownload: boolean
  allowShare: boolean
  premium: boolean
  status: VideoStatus
  views: number
  commentCount: number
  createdAt: string
  fileSize: number
  streamUrl: string
  thumbnailUrl: string | null
}

export interface CommentDTO {
  id: string
  videoId: string
  authorUid: string
  authorUsername: string
  content: string
  createdAt: string
}

export interface ChannelDTO {
  uid: string
  username: string | null
  videoCount: number
  totalViews: number
  createdAt: string | null
}

export interface MyStatsDTO {
  videos: number
  views: number
  donationsPi: number
  donationsCount: number
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = h > 0 ? m.toString().padStart(2, "0") : m.toString()
  return `${h > 0 ? h + ":" : ""}${mm}:${sec.toString().padStart(2, "0")}`
}

export function formatViews(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`
  return String(n)
}

export function timeAgo(iso: string, now: number = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime())
  const min = Math.floor(diff / 60_000)
  if (min < 1) return "à l'instant"
  if (min < 60) return `il y a ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `il y a ${h} h`
  const d = Math.floor(h / 24)
  if (d < 7) return `il y a ${d} jour${d > 1 ? "s" : ""}`
  const w = Math.floor(d / 7)
  if (d < 30) return `il y a ${w} semaine${w > 1 ? "s" : ""}`
  const mo = Math.floor(d / 30)
  if (mo < 12) return `il y a ${mo} mois`
  const y = Math.floor(d / 365)
  return `il y a ${y} an${y > 1 ? "s" : ""}`
}

export const PLACEHOLDER_THUMB = "/placeholder.svg?height=180&width=320"

/** Convertit une vidéo de l'API vers les props de <VideoCard />. */
export function toCardProps(v: VideoDTO) {
  return {
    id: v.id,
    title: v.title,
    thumbnail: v.thumbnailUrl ?? PLACEHOLDER_THUMB,
    duration: formatDuration(v.duration),
    channel: v.ownerUsername,
    views: formatViews(v.views),
    uploadedAt: timeAgo(v.createdAt),
    isLive: false,
  }
}

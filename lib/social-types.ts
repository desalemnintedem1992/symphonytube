// Types et constantes partagés (client/serveur) pour la couche sociale.

export const REACTIONS = [
  { id: "amen", emoji: "🙏", label: "Amen" },
  { id: "love", emoji: "❤️", label: "J'aime" },
  { id: "joy", emoji: "😊", label: "Joie" },
  { id: "praise", emoji: "🙌", label: "Louange" },
] as const

export type ReactionId = (typeof REACTIONS)[number]["id"] | "pray"
export const POST_REACTION_IDS: readonly string[] = REACTIONS.map((r) => r.id)
export const PRAY_REACTION = { id: "pray", emoji: "🙏", label: "Je prie" } as const

export type ReactionTargetType = "video" | "post"
export type PostKind = "post" | "prayer"

export const MESSAGE_TTL_OPTIONS = [
  { seconds: 0, label: "Désactivés" },
  { seconds: 3600, label: "1 heure" },
  { seconds: 86400, label: "24 heures" },
  { seconds: 604800, label: "7 jours" },
] as const

export const LIMITS_SOCIAL = {
  POST: 500,
  PRAYER: 500,
  TESTIMONY: 500,
  BIO: 160,
  MESSAGE_CIPHERTEXT_B64: 24_000, // ~16 Ko de texte chiffré
  REPORT_REASON: 300,
} as const

export interface ReactionSummary {
  counts: Record<string, number>
  mine: string | null
}

export interface UserDTO {
  uid: string
  username: string
  bio: string
  followers: number
  following: number
  videos: number
  isFollowing: boolean
  followsMe: boolean
  isBlocked: boolean
  isMe: boolean
}

export interface PostDTO {
  id: string
  kind: PostKind
  authorUid: string | null // masqué pour une prière anonyme
  authorUsername: string
  anonymous: boolean
  content: string
  createdAt: string
  commentCount: number
  reactions: ReactionSummary
  answered: boolean
  testimony: string | null
  isMine: boolean
}

export type NotificationType = "follow" | "reaction" | "comment" | "donation" | "prayer"

export interface NotificationDTO {
  id: string
  type: NotificationType
  actorUid: string | null
  actorUsername: string
  targetType: "video" | "post" | "user" | null
  targetId: string | null
  text: string
  createdAt: string
  read: boolean
}

/** Message chiffré : le serveur ne voit jamais le contenu, seulement ces champs. */
export interface MessageDTO {
  id: string
  fromUid: string
  toUid: string
  iv: string
  ct: string
  createdAt: string
  readAt: string | null
  expiresAt: string | null
}

export interface ConversationDTO {
  peer: { uid: string; username: string }
  last: MessageDTO
  unread: number
}

export interface BadgesDTO {
  notifications: number
  messages: number
}

/** Contenu clair d'un message (chiffré avant envoi, déchiffré à la réception). */
export type MessagePayload = { t: "text"; text: string } | { t: "video"; videoId: string; title: string }

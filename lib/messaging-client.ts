"use client"

import { apiFetch } from "./client-api"
import { decryptMessage, encryptMessage } from "./e2ee"
import type { MessageDTO, MessagePayload } from "./social-types"

// Cache des clés publiques des correspondants (la clé change seulement si la personne réinitialise la sienne).
const peerKeys = new Map<string, JsonWebKey>()

export async function getPeerKey(token: string, uid: string, fresh = false): Promise<JsonWebKey | null> {
  if (!fresh && peerKeys.has(uid)) return peerKeys.get(uid)!
  const res = await apiFetch<{ publicKey: JsonWebKey | null }>(`/api/users/${uid}/key`, { token })
  if (res.publicKey) peerKeys.set(uid, res.publicKey)
  return res.publicKey
}

export function rememberPeerKey(uid: string, key: JsonWebKey | null) {
  if (key) peerKeys.set(uid, key)
}

/** Chiffre sur l'appareil puis envoie : le serveur ne reçoit jamais le texte clair. */
export async function sendEncrypted(opts: {
  token: string
  myUid: string
  peerUid: string
  myPrivate: JsonWebKey
  payload: MessagePayload
  ttl?: number
}): Promise<MessageDTO> {
  const theirPublic = await getPeerKey(opts.token, opts.peerUid, true)
  if (!theirPublic) throw new Error("Ce contact n'a pas encore activé la messagerie privée.")
  const enc = await encryptMessage(opts.payload, { myPrivate: opts.myPrivate, theirPublic, fromUid: opts.myUid, toUid: opts.peerUid })
  const res = await apiFetch<{ message: MessageDTO }>(`/api/messages/${opts.peerUid}`, {
    method: "POST",
    token: opts.token,
    body: JSON.stringify({ ...enc, ttl: opts.ttl ?? 0 }),
  })
  return res.message
}

export async function decryptFor(
  msg: MessageDTO,
  myPrivate: JsonWebKey,
  myUid: string,
  peerPublic: JsonWebKey | null,
): Promise<MessagePayload | null> {
  if (!peerPublic) return null
  void myUid
  return decryptMessage<MessagePayload>(msg, { myPrivate, theirPublic: peerPublic })
}

export function previewOf(payload: MessagePayload | null): string {
  if (!payload) return "🔒 Message chiffré"
  if (payload.t === "video") return `🎬 ${payload.title}`
  return payload.text
}

import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { convKey, ensureUser, isBlocked, purgeExpiredMessages, requireUserRecord, toMessageDTO } from "@/lib/server/social"
import { newId, transaction, type MessageRecord } from "@/lib/server/store"
import { checkUid, jsonBody } from "@/lib/server/route-utils"
import { rateLimit } from "@/lib/server/ratelimit"
import { typingUntil } from "@/lib/server/typing"
import { LIMITS_SOCIAL, MESSAGE_TTL_OPTIONS } from "@/lib/social-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ uid: string }> }

// Conversation avec un correspondant : messages chiffrés + clé publique du correspondant.
export async function GET(request: Request, ctx: Ctx) {
  try {
    const peerUid = checkUid((await ctx.params).uid)
    const me = await verifyPiUser(request)

    const data = await transaction((db) => {
      const peer = requireUserRecord(db, peerUid)
      purgeExpiredMessages(db)
      const key = convKey(me.uid, peerUid)
      const messages = db.messages
        .filter((m) => m.convKey === key)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .slice(-150)
        .map(toMessageDTO)
      const mine = db.users.find((u) => u.uid === me.uid)
      return {
        peer: { uid: peer.uid, username: peer.username, publicKey: peer.publicKey },
        myKeyPublished: Boolean(mine?.publicKey),
        // On ne dit jamais qui a bloqué qui : seulement si l'envoi est possible.
        canSend: !isBlocked(db, me.uid, peerUid) && Boolean(peer.publicKey),
        peerTyping: typingUntil(peerUid, me.uid) > Date.now(),
        messages,
      }
    }, true)
    return NextResponse.json(data)
  } catch (error) {
    return errorResponse(error)
  }
}

const B64_RE = /^[A-Za-z0-9+/]+={0,2}$/

// Envoi d'un message DÉJÀ chiffré par l'expéditeur (le serveur ne reçoit jamais le texte clair).
export async function POST(request: Request, ctx: Ctx) {
  try {
    const peerUid = checkUid((await ctx.params).uid)
    const me = await verifyPiUser(request)
    if (peerUid === me.uid) throw new HttpError("You cannot message yourself", 400)

    const body = await jsonBody(request)
    const iv = typeof body.iv === "string" ? body.iv : ""
    const ct = typeof body.ct === "string" ? body.ct : ""
    if (!B64_RE.test(iv) || iv.length > 24 || !B64_RE.test(ct) || ct.length < 16 || ct.length > LIMITS_SOCIAL.MESSAGE_CIPHERTEXT_B64) {
      throw new HttpError("Invalid encrypted message", 400)
    }
    const ttl = Number(body.ttl ?? 0)
    if (!MESSAGE_TTL_OPTIONS.some((o) => o.seconds === ttl)) throw new HttpError("Invalid timer", 400)
    rateLimit(`msg:${me.uid}`, 40, 60 * 1000, "Vous envoyez trop de messages, patientez un instant")

    const message = await transaction((db) => {
      const mine = ensureUser(db, me.uid, me.username)
      const peer = requireUserRecord(db, peerUid)
      if (isBlocked(db, me.uid, peerUid)) throw new HttpError("Ce message n'a pas pu être envoyé", 403)
      if (!mine.publicKey) throw new HttpError("Activez d'abord la messagerie privée", 409)
      if (!peer.publicKey) throw new HttpError("Ce contact n'a pas encore activé la messagerie privée", 409)

      const rec: MessageRecord = {
        id: newId(),
        convKey: convKey(me.uid, peerUid),
        fromUid: me.uid,
        toUid: peerUid,
        iv,
        ct,
        createdAt: new Date().toISOString(),
        readAt: null,
        ttlSeconds: ttl,
        expiresAt: null, // le minuteur démarre à la LECTURE
      }
      db.messages.push(rec)
      return toMessageDTO(rec)
    }, true)
    return NextResponse.json({ message }, { status: 201 })
  } catch (error) {
    return errorResponse(error)
  }
}

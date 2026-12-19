import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { ensureUser, toUserDTO } from "@/lib/server/social"
import { transaction } from "@/lib/server/store"
import { adminUids, jsonBody, text } from "@/lib/server/route-utils"
import { LIMITS_SOCIAL } from "@/lib/social-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Enregistre (ou met à jour) l'utilisateur connecté et renvoie son profil.
async function me(request: Request) {
  const user = await verifyPiUser(request)
  return transaction((db) => {
    const rec = ensureUser(db, user.uid, user.username)
    return { user: toUserDTO(db, rec, user.uid), hasKey: rec.publicKey !== null, isAdmin: adminUids().includes(user.uid) }
  }, true)
}

export async function GET(request: Request) {
  try {
    return NextResponse.json(await me(request))
  } catch (error) {
    return errorResponse(error)
  }
}

export const POST = GET

export async function PATCH(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const body = await jsonBody(request)
    const bio = text(body, "bio", 0, LIMITS_SOCIAL.BIO)
    const result = await transaction((db) => {
      const rec = ensureUser(db, user.uid, user.username)
      rec.bio = bio
      return toUserDTO(db, rec, user.uid)
    }, true)
    return NextResponse.json({ user: result })
  } catch (error) {
    return errorResponse(error)
  }
}

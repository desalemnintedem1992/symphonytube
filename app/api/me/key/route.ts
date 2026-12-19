import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { ensureUser } from "@/lib/server/social"
import { transaction } from "@/lib/server/store"
import { jsonBody } from "@/lib/server/route-utils"
import { cleanPublicJwk, isValidPublicJwk } from "@/lib/e2ee"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const publicKey = await transaction((db) => db.users.find((u) => u.uid === user.uid)?.publicKey ?? null)
    return NextResponse.json({ publicKey })
  } catch (error) {
    return errorResponse(error)
  }
}

// Publie la clé PUBLIQUE de messagerie. Remplacer une clé existante exige force=true (on perd alors l'accès à l'ancien historique).
export async function PUT(request: Request) {
  try {
    const user = await verifyPiUser(request)
    const body = await jsonBody(request)
    if (!isValidPublicJwk(body.publicKey)) throw new HttpError("Invalid public key", 400)
    if ((body.publicKey as JsonWebKey).d !== undefined) throw new HttpError("Never send a private key", 400)
    const force = body.force === true

    await transaction((db) => {
      const rec = ensureUser(db, user.uid, user.username)
      if (rec.publicKey && !force) throw new HttpError("A key already exists. Restore it or explicitly replace it.", 409)
      rec.publicKey = cleanPublicJwk(body.publicKey as JsonWebKey)
      rec.keyUpdatedAt = new Date().toISOString()
    }, true)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return errorResponse(error)
  }
}

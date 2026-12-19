import { NextResponse } from "next/server"
import { errorResponse, verifyPiUser } from "@/lib/pi-server"
import { HttpError } from "@/lib/server/files"
import { notify, toPostDTO } from "@/lib/server/social"
import { ID_RE, transaction } from "@/lib/server/store"
import { jsonBody, text } from "@/lib/server/route-utils"
import { LIMITS_SOCIAL } from "@/lib/social-types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ id: string }> }

async function postId(ctx: Ctx) {
  const { id } = await ctx.params
  if (!ID_RE.test(id)) throw new HttpError("Post not found", 404)
  return id
}

// Prière exaucée : l'auteur la marque comme telle et peut ajouter un témoignage ; ceux qui priaient sont prévenus.
export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const id = await postId(ctx)
    const user = await verifyPiUser(request)
    const body = await jsonBody(request)

    const post = await transaction((db) => {
      const p = db.posts.find((x) => x.id === id)
      if (!p) throw new HttpError("Post not found", 404)
      if (p.authorUid !== user.uid) throw new HttpError("Forbidden", 403)
      if (p.kind !== "prayer") throw new HttpError("Only prayers can be marked as answered", 400)

      const wasAnswered = p.answered
      if (typeof body.answered === "boolean") p.answered = body.answered
      if (body.testimony !== undefined) p.testimony = text(body, "testimony", 0, LIMITS_SOCIAL.TESTIMONY) || null

      if (p.answered && !wasAnswered) {
        const prayers = db.reactions.filter((r) => r.targetType === "post" && r.targetId === p.id && r.type === "pray")
        for (const r of prayers) {
          notify(db, { uid: r.uid, type: "prayer", actorUid: p.anonymous ? null : p.authorUid, actorUsername: p.anonymous ? "Une prière à laquelle vous avez participé" : p.authorUsername, targetType: "post", targetId: p.id, text: "a été exaucée. Rendons gloire à Dieu !" })
        }
      }
      return toPostDTO(db, p, user.uid)
    }, true)
    return NextResponse.json({ post })
  } catch (error) {
    return errorResponse(error)
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  try {
    const id = await postId(ctx)
    const user = await verifyPiUser(request)
    await transaction((db) => {
      const p = db.posts.find((x) => x.id === id)
      if (!p) throw new HttpError("Post not found", 404)
      if (p.authorUid !== user.uid) throw new HttpError("Forbidden", 403)
      db.posts = db.posts.filter((x) => x.id !== id)
      db.comments = db.comments.filter((c) => c.videoId !== id)
      db.reactions = db.reactions.filter((r) => !(r.targetType === "post" && r.targetId === id))
    }, true)
    return NextResponse.json({ deleted: true })
  } catch (error) {
    return errorResponse(error)
  }
}

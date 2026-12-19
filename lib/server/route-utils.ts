import { HttpError } from "./files"

export const UID_RE = /^[A-Za-z0-9_-]{1,100}$/

export function checkUid(uid: string): string {
  if (!UID_RE.test(uid)) throw new HttpError("User not found", 404)
  return uid
}

export async function jsonBody(request: Request): Promise<Record<string, unknown>> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError("Invalid JSON body", 400)
  return body
}

export function text(body: Record<string, unknown>, field: string, min: number, max: number): string {
  const v = typeof body[field] === "string" ? (body[field] as string).trim() : ""
  if (v.length < min || v.length > max) throw new HttpError(`"${field}" must be ${min}-${max} characters`, 400)
  return v
}

export function adminUids(): string[] {
  return (process.env.ADMIN_PI_UIDS ?? "").split(",").map((s) => s.trim()).filter(Boolean)
}

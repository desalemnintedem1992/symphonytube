import { NextResponse } from "next/server"
import type { PiPaymentDTO } from "./pi-payments-shared"

const PI_API = "https://api.minepi.com/v2"

export class PiServerError extends Error {
  constructor(
    message: string,
    public status = 500,
  ) {
    super(message)
  }
}

function apiKey(): string {
  const key = process.env.PI_API_KEY
  if (!key) throw new PiServerError("PI_API_KEY is not configured on the server", 500)
  return key
}

/** Appel à l'API Pi Platform avec la clé serveur de l'application. */
async function piPlatform<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${PI_API}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Key ${apiKey()}`,
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => "")
    throw new PiServerError(`Pi API ${path} responded ${res.status}: ${detail}`.slice(0, 500), 502)
  }
  return (await res.json()) as T
}

/**
 * Vérifie le jeton d'accès Pi de l'utilisateur ("Authorization: Bearer <token>")
 * auprès de Pi et renvoie son identité. Ne fait jamais confiance au client.
 */
const USER_CACHE_TTL_MS = 60_000
const userCache = new Map<string, { user: { uid: string; username: string }; expires: number }>()

export async function verifyPiUser(request: Request): Promise<{ uid: string; username: string }> {
  const header = request.headers.get("authorization") ?? ""
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : ""
  if (!token) throw new PiServerError("Missing Pi access token", 401)

  // Petit cache mémoire (60 s) pour ne pas interroger Pi à chaque requête (upload, commentaires, etc.).
  const cached = userCache.get(token)
  if (cached && cached.expires > Date.now()) return cached.user

  const res = await fetch(`${PI_API}/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  })
  if (!res.ok) throw new PiServerError("Invalid Pi access token", 401)
  const me = (await res.json()) as { uid: string; username: string }
  const user = { uid: me.uid, username: me.username }

  if (userCache.size > 5000) userCache.clear()
  userCache.set(token, { user, expires: Date.now() + USER_CACHE_TTL_MS })
  return user
}

/** Comme verifyPiUser, mais renvoie null si aucun jeton n'est fourni (routes publiques avec accès propriétaire). */
export async function optionalPiUser(request: Request): Promise<{ uid: string; username: string } | null> {
  if (!request.headers.get("authorization")) return null
  return verifyPiUser(request)
}

export const getPayment = (paymentId: string) => piPlatform<PiPaymentDTO>(`/payments/${encodeURIComponent(paymentId)}`)

export const approvePayment = (paymentId: string) =>
  piPlatform<PiPaymentDTO>(`/payments/${encodeURIComponent(paymentId)}/approve`, { method: "POST" })

export const completePayment = (paymentId: string, txid: string) =>
  piPlatform<PiPaymentDTO>(`/payments/${encodeURIComponent(paymentId)}/complete`, {
    method: "POST",
    body: JSON.stringify({ txid }),
  })

export const cancelPayment = (paymentId: string) =>
  piPlatform<PiPaymentDTO>(`/payments/${encodeURIComponent(paymentId)}/cancel`, { method: "POST" })

export function errorResponse(error: unknown) {
  if (error instanceof PiServerError) {
    return NextResponse.json({ error: error.message }, { status: error.status })
  }
  // Toute erreur portant un statut HTTP explicite (ex. HttpError de lib/server/files)
  const status = error instanceof Error ? (error as Error & { status?: unknown }).status : undefined
  if (error instanceof Error && typeof status === "number") {
    return NextResponse.json({ error: error.message }, { status })
  }
  console.error("Unexpected server error:", error)
  const code = error instanceof Error ? (error as Error & { code?: unknown }).code : undefined
  const hint = typeof code === "string" && /^[A-Z0-9_]{2,30}$/.test(code) ? ` (${code})` : ""
  return NextResponse.json({ error: `Erreur serveur${hint}` }, { status: 500 })
}

/** Lit le corps JSON UNE seule fois (un corps de requête ne peut pas être relu). */
export async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body || typeof body !== "object") throw new PiServerError("Invalid JSON body", 400)
  return body
}

/** Extrait un champ texte court d'un corps déjà lu, ou lève une erreur 400. */
export function stringField(body: Record<string, unknown>, field: string, max = 200): string {
  const value = body[field]
  if (typeof value !== "string" || value.length === 0 || value.length > max) {
    throw new PiServerError(`Invalid "${field}"`, 400)
  }
  return value
}

/** Raccourci pour un corps qui ne contient qu'un champ utile. */
export async function readStringField(request: Request, field: string, max = 200): Promise<string> {
  return stringField(await readJsonBody(request), field, max)
}

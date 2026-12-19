import fs from "node:fs/promises"
import path from "node:path"
import { NextResponse } from "next/server"
import { DATA_DIR, STORAGE_FALLBACK } from "@/lib/server/config"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Diagnostic : ouvrez /api/health dans le navigateur pour voir si le serveur peut écrire des vidéos.
export async function GET() {
  let writable = false
  let error: string | null = null
  try {
    await fs.mkdir(DATA_DIR, { recursive: true })
    const probe = path.join(DATA_DIR, `.probe-${process.pid}`)
    await fs.writeFile(probe, "ok")
    await fs.rm(probe, { force: true })
    writable = true
  } catch (err) {
    error = err instanceof Error ? ((err as Error & { code?: string }).code ?? err.message).slice(0, 80) : "unknown"
  }

  return NextResponse.json({
    status: writable ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    paymentsConfigured: Boolean(process.env.PI_API_KEY),
    storage: {
      writable,
      // false = dossier temporaire : les vidéos peuvent disparaître au redémarrage
      persistent: writable && !STORAGE_FALLBACK && process.env.STORAGE_EPHEMERAL !== "1",
      error,
    },
  })
}

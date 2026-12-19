import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { MAX_VIDEO_MB, MAX_THUMBNAIL_MB } from "@/lib/video-types"

function writableDir(dir: string): boolean {
  try {
    fs.mkdirSync(dir, { recursive: true })
    fs.accessSync(dir, fs.constants.W_OK)
    return true
  } catch {
    return false
  }
}

const WANTED_DIR = path.resolve(process.env.DATA_DIR || "./data")

/**
 * Dossier de stockage (vidéos, miniatures, base JSON).
 * Si le dossier demandé n'est pas inscriptible (hébergement en lecture seule), on se replie sur le dossier
 * temporaire du système : l'envoi fonctionne, mais les données ne sont PAS garanties durables
 * (voir /api/health -> storage.persistent).
 */
export const STORAGE_FALLBACK = !writableDir(WANTED_DIR)
export const DATA_DIR = STORAGE_FALLBACK ? path.join(os.tmpdir(), "symphonytube-data") : WANTED_DIR

export const MAX_VIDEO_BYTES = (Number(process.env.MAX_VIDEO_MB) || MAX_VIDEO_MB) * 1024 * 1024
export const MAX_THUMBNAIL_BYTES = MAX_THUMBNAIL_MB * 1024 * 1024
/** Taille maximale d'un morceau de vidéo (l'envoi se fait par petits morceaux : passe derrière tous les proxys). */
export const MAX_CHUNK_BYTES = 4 * 1024 * 1024

export const LIMITS = {
  TITLE: 120,
  DESCRIPTION: 5000,
  COMMENT: 1000,
  MAX_PENDING_UPLOADS_PER_USER: 5,
  STALE_UPLOAD_MS: 2 * 60 * 60 * 1000,
} as const

export const VIDEOS_DIR = path.join(DATA_DIR, "videos")
export const THUMBS_DIR = path.join(DATA_DIR, "thumbs")
export const DB_FILE = path.join(DATA_DIR, "db.json")

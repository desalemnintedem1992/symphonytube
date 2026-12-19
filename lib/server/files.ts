import fs from "node:fs"
import fsp from "node:fs/promises"
import { Readable, Transform } from "node:stream"
import { pipeline } from "node:stream/promises"

export class HttpError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}

/** Détecte le type réel d'une vidéo à partir des premiers octets (on ne fait pas confiance au Content-Type). */
export function sniffVideo(head: Buffer): string | null {
  if (head.length >= 12 && head.subarray(4, 8).toString("latin1") === "ftyp") {
    return head.subarray(8, 12).toString("latin1") === "qt  " ? "video/quicktime" : "video/mp4"
  }
  // Certains MP4/MOV (enregistrés par des téléphones ou des logiciels de montage) ne commencent pas par "ftyp".
  if (head.length >= 8 && ["moov", "mdat", "free", "skip", "wide", "pnot"].includes(head.subarray(4, 8).toString("latin1"))) {
    return "video/mp4"
  }
  if (head.length >= 4 && head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) {
    return "video/webm"
  }
  return null
}

export function sniffImage(head: Buffer): string | null {
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg"
  if (head.length >= 8 && head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png"
  }
  if (head.length >= 12 && head.subarray(0, 4).toString("latin1") === "RIFF" && head.subarray(8, 12).toString("latin1") === "WEBP") {
    return "image/webp"
  }
  return null
}

class GuardTransform extends Transform {
  bytes = 0
  kind: string | null = null
  private head = Buffer.alloc(0)

  constructor(
    private readonly maxBytes: number,
    private readonly sniff: (head: Buffer) => string | null,
    private readonly sniffAt = 16,
  ) {
    super()
  }

  _transform(chunk: Buffer, _enc: BufferEncoding, cb: (err?: Error | null, data?: Buffer) => void) {
    this.bytes += chunk.length
    if (this.bytes > this.maxBytes) return cb(new HttpError("File too large", 413))

    if (this.kind === null) {
      this.head = Buffer.concat([this.head, chunk]).subarray(0, 64)
      if (this.head.length >= this.sniffAt) {
        this.kind = this.sniff(this.head)
        if (!this.kind) return cb(new HttpError("Unsupported file type", 415))
      }
    }
    cb(null, chunk)
  }

  _flush(cb: (err?: Error | null) => void) {
    if (this.kind === null) {
      this.kind = this.sniff(this.head)
      if (!this.kind) return cb(new HttpError("Unsupported file type", 415))
    }
    cb()
  }
}

/**
 * Écrit le corps de la requête sur disque en flux (jamais entièrement en mémoire), avec :
 *  - limite de taille, vérification du vrai type de fichier ;
 *  - fichier temporaire puis renommage atomique (aucun fichier partiel n'est servi).
 */
export async function saveRequestBody(
  request: Request,
  dest: string,
  opts: { maxBytes: number; sniff: (head: Buffer) => string | null },
): Promise<{ bytes: number; kind: string }> {
  const declared = Number(request.headers.get("content-length"))
  if (Number.isFinite(declared) && declared > opts.maxBytes) throw new HttpError("File too large", 413)
  if (!request.body) throw new HttpError("Empty body", 400)

  const tmp = `${dest}.${process.pid}.${Date.now()}.part`
  const guard = new GuardTransform(opts.maxBytes, opts.sniff)
  try {
    await pipeline(Readable.fromWeb(request.body as never), guard, fs.createWriteStream(tmp))
    if (guard.bytes === 0 || !guard.kind) throw new HttpError("Empty file", 400)
    await fsp.rename(tmp, dest)
    return { bytes: guard.bytes, kind: guard.kind }
  } catch (err) {
    await fsp.rm(tmp, { force: true })
    if (err instanceof HttpError) throw err
    throw new HttpError("Upload interrupted", 400)
  }
}

export type ByteRange = { start: number; end: number }

/**
 * Analyse l'en-tête HTTP Range ("bytes=0-", "bytes=100-199", "bytes=-500").
 * Renvoie null si absent/non géré (réponse complète), "invalid" si hors limites (416).
 */
export function parseRange(header: string | null, size: number): ByteRange | "invalid" | null {
  if (!header) return null
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.split(",")[0].trim())
  if (!m) return null
  const [, a, b] = m
  if (a === "" && b === "") return "invalid"

  let start: number
  let end: number
  if (a === "") {
    const suffix = Number(b)
    if (suffix === 0) return "invalid"
    start = Math.max(0, size - suffix)
    end = size - 1
  } else {
    start = Number(a)
    end = b === "" ? size - 1 : Math.min(Number(b), size - 1)
  }
  if (start >= size || start > end) return "invalid"
  return { start, end }
}

/** Réponse HTTP avec support des requêtes Range (indispensable pour le seek dans <video>). */
export async function serveFile(
  request: Request,
  file: string,
  mime: string,
  extraHeaders: Record<string, string> = {},
): Promise<Response> {
  let size: number
  try {
    size = (await fsp.stat(file)).size
  } catch {
    return Response.json({ error: "File not found" }, { status: 404 })
  }

  const range = parseRange(request.headers.get("range"), size)
  const headers: Record<string, string> = {
    "Content-Type": mime,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=300",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders,
  }

  if (range === "invalid") {
    return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } })
  }

  if (!range) {
    headers["Content-Length"] = String(size)
    const stream = Readable.toWeb(fs.createReadStream(file)) as unknown as ReadableStream
    return new Response(stream, { status: 200, headers })
  }

  headers["Content-Range"] = `bytes ${range.start}-${range.end}/${size}`
  headers["Content-Length"] = String(range.end - range.start + 1)
  const stream = Readable.toWeb(fs.createReadStream(file, { start: range.start, end: range.end })) as unknown as ReadableStream
  return new Response(stream, { status: 206, headers })
}

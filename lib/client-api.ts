"use client"

/** Appel d'API authentifié avec le jeton Pi (en-tête Authorization: Bearer ...). */
export async function apiFetch<T>(url: string, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const { token, headers, ...rest } = init
  const res = await fetch(url, {
    ...rest,
    headers: {
      ...(rest.body && typeof rest.body === "string" ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Erreur ${res.status}`)
  return data as T
}

export interface UploadHandle {
  promise: Promise<void>
  abort: () => void
}

/**
 * Envoi d'un fichier (corps brut) avec progression réelle. fetch() ne sait pas
 * suivre la progression d'un envoi, d'où XMLHttpRequest.
 */
export function uploadBlob(
  url: string,
  blob: Blob,
  token: string,
  onProgress?: (percent: number) => void,
): UploadHandle {
  const xhr = new XMLHttpRequest()
  const promise = new Promise<void>((resolve, reject) => {
    xhr.open("PUT", url)
    xhr.setRequestHeader("Authorization", `Bearer ${token}`)
    xhr.setRequestHeader("Content-Type", blob.type || "application/octet-stream")
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve()
      let message = `Erreur ${xhr.status}`
      try {
        message = (JSON.parse(xhr.responseText) as { error?: string }).error ?? message
      } catch {}
      reject(new Error(message))
    }
    xhr.onerror = () => reject(new Error("Connexion perdue pendant l'envoi"))
    xhr.onabort = () => reject(new Error("Envoi annulé"))
    xhr.send(blob)
  })
  return { promise, abort: () => xhr.abort() }
}

/** Taille d'un morceau : assez petite pour passer derrière n'importe quel proxy (limite fréquente : 1 Mo). */
export const UPLOAD_CHUNK_BYTES = 900 * 1024

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Envoi d'une vidéo par petits morceaux, avec reprise automatique : une coupure réseau ne fait pas
 * recommencer l'envoi à zéro. Le serveur indique (409 + expected) où reprendre en cas de décalage.
 */
export function uploadVideoChunked(
  videoId: string,
  file: File,
  token: string,
  onProgress?: (percent: number) => void,
): UploadHandle {
  const controller = new AbortController()
  const base = `/api/videos/${videoId}/file`

  const promise = (async () => {
    let offset = 0
    let failures = 0
    const fail = (message: string): never => {
      throw new Error(message)
    }

    while (offset < file.size) {
      if (controller.signal.aborted) fail("Envoi annulé")
      const end = Math.min(offset + UPLOAD_CHUNK_BYTES, file.size)

      let res: Response
      try {
        res = await fetch(`${base}?offset=${offset}&total=${file.size}`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/octet-stream" },
          body: file.slice(offset, end),
          signal: controller.signal,
        })
      } catch {
        if (controller.signal.aborted) return fail("Envoi annulé")
        if (++failures > 6) return fail("Connexion perdue pendant l'envoi. Vérifiez votre réseau et réessayez.")
        await sleep(Math.min(1000 * 2 ** failures, 8000))
        continue
      }

      const data = (await res.json().catch(() => ({}))) as { error?: string; expected?: number; next?: number }

      if (res.status === 409 && typeof data.expected === "number") {
        offset = Math.min(data.expected, file.size)
        onProgress?.(Math.round((offset / file.size) * 100))
        continue
      }
      if (res.status === 409) {
        // Le dernier morceau a peut-être déjà été reçu (réponse perdue) : on vérifie l'état de la vidéo.
        const check = await fetch(`/api/videos/${videoId}`, { headers: { Authorization: `Bearer ${token}` } })
          .then((r) => r.json() as Promise<{ video?: { status?: string } }>)
          .catch(() => null)
        if (check?.video?.status === "ready") {
          onProgress?.(100)
          return
        }
        return fail(data.error ?? "Erreur 409")
      }
      if (!res.ok) {
        if (res.status >= 500 && ++failures <= 6) {
          await sleep(Math.min(1000 * 2 ** failures, 8000))
          continue
        }
        return fail(data.error ?? `Erreur ${res.status}`)
      }

      failures = 0
      offset = end
      onProgress?.(Math.round((offset / file.size) * 100))
    }
  })()

  return { promise, abort: () => controller.abort() }
}

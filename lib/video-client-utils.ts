"use client"

/** Lit la durée d'un fichier vidéo et en extrait une image (JPEG) pour servir de miniature. */
export function inspectVideo(file: File): Promise<{ duration: number; thumbnail: Blob | null }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement("video")
    video.preload = "metadata"
    video.muted = true
    video.playsInline = true

    const cleanup = () => URL.revokeObjectURL(url)
    const fail = () => {
      cleanup()
      reject(new Error("Impossible de lire cette vidéo. Format non pris en charge par votre navigateur ?"))
    }

    video.onerror = fail
    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0
      // On se place à ~1 s (ou au milieu d'une vidéo très courte) pour éviter une image noire.
      video.currentTime = Math.min(1, duration / 2)
    }
    video.onseeked = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0
      try {
        const canvas = document.createElement("canvas")
        const width = 640
        const ratio = video.videoWidth && video.videoHeight ? video.videoHeight / video.videoWidth : 9 / 16
        canvas.width = width
        canvas.height = Math.round(width * ratio)
        canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height)
        canvas.toBlob(
          (blob) => {
            cleanup()
            resolve({ duration, thumbnail: blob })
          },
          "image/jpeg",
          0.8,
        )
      } catch {
        cleanup()
        resolve({ duration, thumbnail: null })
      }
    }
    video.src = url
  })
}

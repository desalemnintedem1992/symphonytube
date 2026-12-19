"use client"

import type React from "react"

import { useRef, useState } from "react"
import { Upload, Video, X, ImageIcon, CheckCircle2, Lock } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Progress } from "@/components/ui/progress"
import { useRouter } from "next/navigation"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch, uploadBlob, uploadVideoChunked, type UploadHandle } from "@/lib/client-api"
import { inspectVideo } from "@/lib/video-client-utils"
import {
  ACCEPTED_VIDEO_TYPES,
  CATEGORIES,
  MAX_THUMBNAIL_MB,
  MAX_VIDEO_MB,
  SHORT_MAX_SECONDS,
  type VideoDTO,
} from "@/lib/video-types"

type Phase = "idle" | "preparing" | "uploading" | "finishing" | "done"

export function UploadForm() {
  const { piAccessToken } = usePiAuth()
  const router = useRouter()
  const { toast } = useToast()

  const [file, setFile] = useState<File | null>(null)
  const [thumbnail, setThumbnail] = useState<File | null>(null)
  const [autoThumbnail, setAutoThumbnail] = useState<Blob | null>(null)
  const [videoDuration, setVideoDuration] = useState(0)
  const [phase, setPhase] = useState<Phase>("idle")
  const [progress, setProgress] = useState(0)
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    enableDonations: true,
    allowDownload: false,
    allowShare: true,
    premium: false,
  })

  const currentUpload = useRef<UploadHandle | null>(null)
  const draftId = useRef<string | null>(null)
  const cancelled = useRef(false)

  const busy = phase !== "idle"

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    e.target.value = ""
    if (!selected) return

    // Certains téléphones ne renseignent pas le type du fichier : on se rabat alors sur l'extension.
    const extOk = /\.(mp4|m4v|mov|webm)$/i.test(selected.name)
    const typeOk = (ACCEPTED_VIDEO_TYPES as readonly string[]).includes(selected.type)
    if (!typeOk && !(selected.type === "" && extOk)) {
      toast({ title: "Format non pris en charge", description: "Utilisez MP4, MOV ou WebM.", variant: "destructive" })
      return
    }
    if (selected.size > MAX_VIDEO_MB * 1024 * 1024) {
      toast({
        title: "Vidéo trop volumineuse",
        description: `La vidéo ne doit pas dépasser ${MAX_VIDEO_MB} Mo.`,
        variant: "destructive",
      })
      return
    }

    try {
      const info = await inspectVideo(selected)
      setFile(selected)
      setVideoDuration(info.duration)
      setAutoThumbnail(info.thumbnail)
      if (!formData.title) setFormData((f) => ({ ...f, title: selected.name.replace(/\.[^.]+$/, "") }))
    } catch (err) {
      toast({
        title: "Vidéo illisible",
        description: err instanceof Error ? err.message : "Fichier invalide.",
        variant: "destructive",
      })
    }
  }

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    e.target.value = ""
    if (!selected) return
    if (selected.size > MAX_THUMBNAIL_MB * 1024 * 1024) {
      toast({ title: "Image trop lourde", description: `Maximum ${MAX_THUMBNAIL_MB} Mo.`, variant: "destructive" })
      return
    }
    setThumbnail(selected)
  }

  const discardDraft = async () => {
    const id = draftId.current
    draftId.current = null
    if (id && piAccessToken) {
      await apiFetch(`/api/videos/${id}`, { method: "DELETE", token: piAccessToken }).catch(() => undefined)
    }
  }

  const handleCancel = async () => {
    cancelled.current = true
    currentUpload.current?.abort()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file || !piAccessToken) return

    cancelled.current = false
    setProgress(0)
    setPhase("preparing")

    try {
      // 1) fiche vidéo
      const { video } = await apiFetch<{ video: VideoDTO }>("/api/videos", {
        method: "POST",
        token: piAccessToken,
        body: JSON.stringify({ ...formData, duration: Math.floor(videoDuration) }),
      })
      draftId.current = video.id

      // 2) fichier vidéo (progression réelle)
      setPhase("uploading")
      currentUpload.current = uploadVideoChunked(video.id, file, piAccessToken, setProgress)
      await currentUpload.current.promise

      // 3) miniature (choisie par l'utilisateur, sinon image extraite de la vidéo) — non bloquante
      setPhase("finishing")
      const thumb = thumbnail ?? autoThumbnail
      if (thumb) {
        await uploadBlob(`/api/videos/${video.id}/thumbnail`, thumb, piAccessToken).promise.catch(() => undefined)
      }

      draftId.current = null
      setPhase("done")
      toast({ title: "Vidéo publiée", description: "Votre vidéo est en ligne." })
      setTimeout(() => router.push(`/watch/${video.id}`), 800)
    } catch (err) {
      await discardDraft()
      setPhase("idle")
      setProgress(0)
      if (!cancelled.current) {
        toast({
          title: "Échec de la publication",
          description: err instanceof Error ? err.message : "Une erreur est survenue.",
          variant: "destructive",
        })
      } else {
        toast({ title: "Envoi annulé" })
      }
    }
  }

  const phaseLabel: Record<Phase, string> = {
    idle: "",
    preparing: "Préparation...",
    uploading: "Téléversement en cours...",
    finishing: "Finalisation...",
    done: "Vidéo publiée avec succès ! Redirection...",
  }

  const thumbnailPreview = thumbnail ?? autoThumbnail

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label>Fichier vidéo *</Label>
        {!file ? (
          <div className="flex items-center justify-center w-full">
            <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-xl cursor-pointer bg-muted/50 hover:bg-muted transition-colors">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <Upload className="w-12 h-12 mb-3 text-muted-foreground" />
                <p className="mb-2 text-sm text-muted-foreground text-center px-4">
                  <span className="font-semibold">Cliquez pour téléverser</span> ou glissez-déposez
                </p>
                <p className="text-xs text-muted-foreground">MP4, MOV, WebM (max. {MAX_VIDEO_MB} Mo)</p>
                <p className="text-xs text-primary mt-2 font-medium">
                  Vidéos {"<"} {SHORT_MAX_SECONDS / 60} min = Short automatique
                </p>
              </div>
              <input
                type="file"
                className="hidden"
                accept={ACCEPTED_VIDEO_TYPES.join(",")}
                onChange={handleFileChange}
                disabled={busy}
              />
            </label>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-4 border rounded-xl bg-muted/50">
              <Video className="w-10 h-10 text-primary flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(file.size / (1024 * 1024)).toFixed(2)} Mo • {Math.floor(videoDuration)} s
                  {videoDuration > 0 && videoDuration < SHORT_MAX_SECONDS && " • sera publiée comme Short"}
                </p>
              </div>
              {!busy && (
                <Button type="button" variant="ghost" size="icon" onClick={() => setFile(null)}>
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>

            {busy && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{phaseLabel[phase]}</span>
                  {phase === "uploading" && <span className="font-semibold">{progress}%</span>}
                </div>
                <Progress value={phase === "uploading" ? progress : phase === "preparing" ? 0 : 100} className="h-2" />
                {phase === "uploading" && (
                  <Button type="button" variant="outline" size="sm" onClick={handleCancel}>
                    Annuler l'envoi
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">Titre *</Label>
        <Input
          id="title"
          placeholder="Ex: Message du Dimanche - La Foi en Action"
          maxLength={120}
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          required
          disabled={busy}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description *</Label>
        <Textarea
          id="description"
          placeholder="Décrivez votre vidéo pour vos spectateurs..."
          rows={5}
          maxLength={5000}
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          disabled={busy}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="category">Catégorie *</Label>
        <Select
          value={formData.category}
          onValueChange={(value) => setFormData({ ...formData, category: value })}
          disabled={busy}
        >
          <SelectTrigger id="category">
            <SelectValue placeholder="Sélectionnez une catégorie" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Miniature</Label>
        {!thumbnailPreview ? (
          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer bg-muted/50 hover:bg-muted transition-colors">
            <ImageIcon className="w-8 h-8 mb-2 text-muted-foreground" />
            <p className="text-xs text-muted-foreground text-center px-4">
              Une image sera extraite de la vidéo, ou choisissez la vôtre (PNG, JPG, WebP)
            </p>
            <input type="file" className="hidden" accept="image/png,image/jpeg,image/webp" onChange={handleThumbnailChange} disabled={busy} />
          </label>
        ) : (
          <div className="space-y-2">
            <div className="relative aspect-video rounded-xl overflow-hidden bg-muted">
              <img src={URL.createObjectURL(thumbnailPreview)} alt="Aperçu de la miniature" className="w-full h-full object-cover" />
              {thumbnail && !busy && (
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="absolute top-2 right-2"
                  onClick={() => setThumbnail(null)}
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
            {!thumbnail && !busy && (
              <label className="text-xs text-primary cursor-pointer hover:underline">
                Choisir une autre image
                <input type="file" className="hidden" accept="image/png,image/jpeg,image/webp" onChange={handleThumbnailChange} />
              </label>
            )}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-4 border rounded-xl bg-card">
          <div className="space-y-0.5">
            <Label htmlFor="donations">Activer les dons Pi</Label>
            <p className="text-xs text-muted-foreground">Permettre aux spectateurs de soutenir votre contenu</p>
          </div>
          <Switch
            id="donations"
            checked={formData.enableDonations}
            onCheckedChange={(checked) => setFormData({ ...formData, enableDonations: checked })}
            disabled={busy}
          />
        </div>

        <div className="flex items-center justify-between p-4 border rounded-xl bg-card">
          <div className="space-y-0.5">
            <Label htmlFor="download">Autoriser le téléchargement</Label>
            <p className="text-xs text-muted-foreground">Les spectateurs peuvent télécharger cette vidéo</p>
          </div>
          <Switch
            id="download"
            checked={formData.allowDownload}
            onCheckedChange={(checked) => setFormData({ ...formData, allowDownload: checked })}
            disabled={busy}
          />
        </div>

        <div className="flex items-center justify-between p-4 border rounded-xl bg-card">
          <div className="space-y-0.5">
            <Label htmlFor="share">Autoriser le partage</Label>
            <p className="text-xs text-muted-foreground">Afficher le bouton de partage du lien</p>
          </div>
          <Switch
            id="share"
            checked={formData.allowShare}
            onCheckedChange={(checked) => setFormData({ ...formData, allowShare: checked })}
            disabled={busy}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-4 border rounded-xl bg-card">
          <div className="space-y-0.5 pr-3">
            <Label htmlFor="premium" className="flex items-center gap-2">
              <Lock className="w-4 h-4" /> Réservée aux abonnés premium
            </Label>
            <p className="text-xs text-muted-foreground">
              Essai gratuit de 7 jours et prix fixés dans{" "}
              <Link href="/settings/premium" className="text-primary underline">
                Réglages &gt; Abonnement premium
              </Link>
            </p>
          </div>
          <Switch
            id="premium"
            checked={formData.premium}
            onCheckedChange={(checked) => setFormData({ ...formData, premium: checked })}
            disabled={busy}
          />
        </div>
      </div>

      <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
        <div className="flex gap-3">
          <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-medium">Publication immédiate</p>
            <p className="text-xs text-muted-foreground">
              Votre vidéo est publiée sur votre chaîne dès la fin de l'envoi. Vous pourrez la modifier ou la supprimer à
              tout moment depuis « Mes vidéos ».
            </p>
          </div>
        </div>
      </div>

      <Button
        type="submit"
        className="w-full"
        size="lg"
        disabled={busy || !file || !formData.title || !formData.description || !formData.category || !piAccessToken}
      >
        {busy ? "Publication en cours..." : "Publier"}
      </Button>
    </form>
  )
}

"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { useToast } from "@/hooks/use-toast"
import { apiFetch, uploadBlob } from "@/lib/client-api"
import { CATEGORIES, MAX_THUMBNAIL_MB, PLACEHOLDER_THUMB, type VideoDTO } from "@/lib/video-types"

export function VideoEditForm({ videoId }: { videoId: string }) {
  const { piAccessToken, piUid } = usePiAuth()
  const { toast } = useToast()
  const router = useRouter()

  const [video, setVideo] = useState<VideoDTO | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "forbidden" | "missing">("loading")
  const [saving, setSaving] = useState(false)
  const [newThumb, setNewThumb] = useState<File | null>(null)
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    enableDonations: true,
    allowDownload: false,
    allowShare: true,
    premium: false,
  })

  useEffect(() => {
    if (!piAccessToken) return
    apiFetch<{ video: VideoDTO }>(`/api/videos/${videoId}`, { token: piAccessToken })
      .then(({ video }) => {
        if (piUid && video.ownerUid !== piUid) return setState("forbidden")
        setVideo(video)
        setForm({
          title: video.title,
          description: video.description,
          category: video.category,
          enableDonations: video.enableDonations,
          allowDownload: video.allowDownload,
          allowShare: video.allowShare,
          premium: video.premium,
        })
        setState("ready")
      })
      .catch(() => setState("missing"))
  }, [videoId, piAccessToken, piUid])

  const handleThumb = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ""
    if (!f) return
    if (f.size > MAX_THUMBNAIL_MB * 1024 * 1024) {
      toast({ title: "Image trop lourde", description: `Maximum ${MAX_THUMBNAIL_MB} Mo.`, variant: "destructive" })
      return
    }
    setNewThumb(f)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!piAccessToken) return
    setSaving(true)
    try {
      await apiFetch(`/api/videos/${videoId}`, { method: "PATCH", token: piAccessToken, body: JSON.stringify(form) })
      if (newThumb) await uploadBlob(`/api/videos/${videoId}/thumbnail`, newThumb, piAccessToken).promise
      toast({ title: "Modifications enregistrées" })
      router.push("/my-videos")
    } catch (err) {
      toast({ title: "Enregistrement impossible", description: err instanceof Error ? err.message : "Erreur", variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  if (state === "loading") return <p className="text-sm text-muted-foreground">Chargement...</p>
  if (state === "forbidden") return <p className="text-sm text-destructive">Vous ne pouvez modifier que vos propres vidéos.</p>
  if (state === "missing" || !video) return <p className="text-sm text-muted-foreground">Vidéo introuvable.</p>

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="space-y-2">
        <Label>Miniature</Label>
        <div className="relative aspect-video rounded-xl overflow-hidden bg-muted max-w-sm">
          <img
            src={newThumb ? URL.createObjectURL(newThumb) : (video.thumbnailUrl ?? PLACEHOLDER_THUMB)}
            alt="Miniature"
            className="w-full h-full object-cover"
          />
        </div>
        <label className="text-xs text-primary cursor-pointer hover:underline">
          Changer la miniature
          <input type="file" className="hidden" accept="image/png,image/jpeg,image/webp" onChange={handleThumb} />
        </label>
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">Titre *</Label>
        <Input id="title" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" rows={5} maxLength={5000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="category">Catégorie *</Label>
        <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}>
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

      {(
        [
          ["enableDonations", "Activer les dons Pi", "Permettre aux spectateurs de soutenir votre contenu"],
          ["allowDownload", "Autoriser le téléchargement", "Les spectateurs peuvent télécharger cette vidéo"],
          ["allowShare", "Autoriser le partage", "Afficher le bouton de partage du lien"],
          ["premium", "Réservée aux abonnés premium", "Essai gratuit et prix : Réglages > Abonnement premium"],
        ] as const
      ).map(([key, label, hint]) => (
        <div key={key} className="flex items-center justify-between p-4 border rounded-xl bg-card">
          <div className="space-y-0.5">
            <Label htmlFor={key}>{label}</Label>
            <p className="text-xs text-muted-foreground">{hint}</p>
          </div>
          <Switch id={key} checked={form[key]} onCheckedChange={(checked) => setForm({ ...form, [key]: checked })} />
        </div>
      ))}

      <p className="text-xs text-muted-foreground">Le fichier vidéo ne peut pas être remplacé : supprimez la vidéo et téléversez-en une nouvelle.</p>

      <Button type="submit" className="w-full" size="lg" disabled={saving || !form.title || !form.category}>
        {saving ? "Enregistrement..." : "Enregistrer"}
      </Button>
    </form>
  )
}

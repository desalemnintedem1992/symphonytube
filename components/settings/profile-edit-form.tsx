"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Camera } from "lucide-react"
import { SettingsService } from "@/lib/settings-service"
import { useToast } from "@/hooks/use-toast"

export function ProfileEditForm() {
  const { toast } = useToast()
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    bio: "",
  })
  const [isSaving, setIsSaving] = useState(false)

  // Load profile data on mount
  useEffect(() => {
    const profile = SettingsService.getProfileSettings()
    setFormData({
      name: profile.name,
      username: profile.username,
      email: profile.email,
      bio: profile.bio,
    })
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    try {
      SettingsService.saveProfileSettings(formData)

      toast({
        title: "Profil enregistré",
        description: "Vos modifications ont été sauvegardées avec succès.",
      })
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer vos modifications.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Profile Photo */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-muted overflow-hidden">
            <img src="/placeholder.svg?height=96&width=96" alt="Profile" className="w-full h-full object-cover" />
          </div>
          <button
            type="button"
            className="absolute bottom-0 right-0 w-8 h-8 flex items-center justify-center bg-primary text-primary-foreground rounded-full border-2 border-background"
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1">
          <Button type="button" variant="outline" size="sm">
            Changer la photo
          </Button>
        </div>
      </div>

      {/* Banner Image */}
      <div className="space-y-2">
        <Label>Bannière de la chaîne</Label>
        <div className="relative h-32 rounded-lg bg-gradient-to-r from-primary to-accent overflow-hidden">
          <button
            type="button"
            className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/50 transition-colors"
          >
            <Camera className="w-6 h-6 text-white" />
          </button>
        </div>
      </div>

      {/* Name */}
      <div className="space-y-2">
        <Label htmlFor="name">Nom complet</Label>
        <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
      </div>

      {/* Username */}
      <div className="space-y-2">
        <Label htmlFor="username">Nom d'utilisateur</Label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
          <Input
            id="username"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            className="pl-8"
          />
        </div>
      </div>

      {/* Email */}
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        />
      </div>

      {/* Bio */}
      <div className="space-y-2">
        <Label htmlFor="bio">Biographie</Label>
        <Textarea
          id="bio"
          value={formData.bio}
          onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
          rows={4}
          maxLength={200}
        />
        <p className="text-xs text-muted-foreground text-right">{formData.bio.length}/200</p>
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={isSaving}>
        {isSaving ? "Enregistrement..." : "Enregistrer les modifications"}
      </Button>
    </form>
  )
}

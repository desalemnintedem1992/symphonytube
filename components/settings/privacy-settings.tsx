"use client"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SettingsService } from "@/lib/settings-service"
import { useToast } from "@/hooks/use-toast"

export function PrivacySettings() {
  const { toast } = useToast()
  const [settings, setSettings] = useState({
    profileVisibility: "public" as "public" | "private" | "friends",
    showEmail: false,
    showPhoneNumber: false,
    allowMessaging: "followers" as "everyone" | "followers" | "nobody",
    dataSharing: false,
  })
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const saved = SettingsService.getPrivacySettings()
    setSettings(saved)
  }, [])

  const handleSave = () => {
    setIsSaving(true)

    try {
      SettingsService.savePrivacySettings(settings)

      toast({
        title: "Paramètres enregistrés",
        description: "Vos paramètres de confidentialité ont été sauvegardés.",
      })
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer vos paramètres.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">Gérez la visibilité de votre profil et vos données</p>

      <div className="space-y-4">
        {/* Profile Visibility */}
        <div className="p-4 rounded-lg border bg-card space-y-3">
          <Label htmlFor="profileVisibility" className="text-base">
            Visibilité du profil
          </Label>
          <Select
            value={settings.profileVisibility}
            onValueChange={(value: any) => setSettings({ ...settings, profileVisibility: value })}
          >
            <SelectTrigger id="profileVisibility">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="public">Public</SelectItem>
              <SelectItem value="private">Privé</SelectItem>
              <SelectItem value="friends">Amis uniquement</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">Qui peut voir votre profil</p>
        </div>

        {/* Show Email */}
        <div className="flex items-start justify-between p-4 rounded-lg border bg-card">
          <div className="space-y-0.5 flex-1">
            <Label htmlFor="showEmail" className="text-base">
              Afficher l'email
            </Label>
            <p className="text-sm text-muted-foreground">Rendre votre email visible sur votre profil</p>
          </div>
          <Switch
            id="showEmail"
            checked={settings.showEmail}
            onCheckedChange={(checked) => setSettings({ ...settings, showEmail: checked })}
          />
        </div>

        {/* Show Phone */}
        <div className="flex items-start justify-between p-4 rounded-lg border bg-card">
          <div className="space-y-0.5 flex-1">
            <Label htmlFor="showPhoneNumber" className="text-base">
              Afficher le téléphone
            </Label>
            <p className="text-sm text-muted-foreground">Rendre votre numéro visible sur votre profil</p>
          </div>
          <Switch
            id="showPhoneNumber"
            checked={settings.showPhoneNumber}
            onCheckedChange={(checked) => setSettings({ ...settings, showPhoneNumber: checked })}
          />
        </div>

        {/* Messaging */}
        <div className="p-4 rounded-lg border bg-card space-y-3">
          <Label htmlFor="allowMessaging" className="text-base">
            Autoriser les messages
          </Label>
          <Select
            value={settings.allowMessaging}
            onValueChange={(value: any) => setSettings({ ...settings, allowMessaging: value })}
          >
            <SelectTrigger id="allowMessaging">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="everyone">Tout le monde</SelectItem>
              <SelectItem value="followers">Abonnés uniquement</SelectItem>
              <SelectItem value="nobody">Personne</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-muted-foreground">Qui peut vous envoyer des messages</p>
        </div>

        {/* Data Sharing */}
        <div className="flex items-start justify-between p-4 rounded-lg border bg-card">
          <div className="space-y-0.5 flex-1">
            <Label htmlFor="dataSharing" className="text-base">
              Partage de données
            </Label>
            <p className="text-sm text-muted-foreground">Partager des données anonymes pour améliorer l'application</p>
          </div>
          <Switch
            id="dataSharing"
            checked={settings.dataSharing}
            onCheckedChange={(checked) => setSettings({ ...settings, dataSharing: checked })}
          />
        </div>
      </div>

      <Button onClick={handleSave} className="w-full" size="lg" disabled={isSaving}>
        {isSaving ? "Enregistrement..." : "Enregistrer les paramètres"}
      </Button>
    </div>
  )
}

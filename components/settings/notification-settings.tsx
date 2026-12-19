"use client"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { SettingsService } from "@/lib/settings-service"
import { useToast } from "@/hooks/use-toast"

export function NotificationSettings() {
  const { toast } = useToast()
  const [settings, setSettings] = useState({
    comments: true,
    likes: true,
    subscribers: true,
    uploads: false,
    lives: true,
    piTransactions: true,
    donations: true,
  })
  const [isSaving, setIsSaving] = useState(false)

  // Load settings on mount
  useEffect(() => {
    const saved = SettingsService.getNotificationSettings()
    setSettings(saved)
  }, [])

  const handleSave = () => {
    setIsSaving(true)

    try {
      SettingsService.saveNotificationSettings(settings)

      toast({
        title: "Paramètres enregistrés",
        description: "Vos préférences de notifications ont été sauvegardées.",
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

  const notificationTypes = [
    {
      id: "comments",
      title: "Nouveaux commentaires",
      description: "Recevez une notification pour les nouveaux commentaires",
    },
    {
      id: "likes",
      title: "J'aime",
      description: "Notifications quand quelqu'un aime vos vidéos",
    },
    {
      id: "subscribers",
      title: "Nouveaux abonnés",
      description: "Notifications pour les nouveaux abonnés",
    },
    {
      id: "uploads",
      title: "Uploads des chaînes suivies",
      description: "Nouvelles vidéos des chaînes que vous suivez",
    },
    {
      id: "lives",
      title: "Lives",
      description: "Notifications quand une chaîne commence un live",
    },
    {
      id: "piTransactions",
      title: "Transactions Pi",
      description: "Notifications pour toutes les transactions Pi",
    },
    {
      id: "donations",
      title: "Dons reçus",
      description: "Notifications quand vous recevez un don",
    },
  ]

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">Choisissez les notifications que vous souhaitez recevoir</p>

      <div className="space-y-4">
        {notificationTypes.map((type) => (
          <div key={type.id} className="flex items-start justify-between p-4 rounded-lg border bg-card">
            <div className="space-y-0.5 flex-1">
              <Label htmlFor={type.id} className="text-base">
                {type.title}
              </Label>
              <p className="text-sm text-muted-foreground">{type.description}</p>
            </div>
            <Switch
              id={type.id}
              checked={settings[type.id as keyof typeof settings]}
              onCheckedChange={(checked) => setSettings({ ...settings, [type.id]: checked })}
            />
          </div>
        ))}
      </div>

      <Button onClick={handleSave} className="w-full" size="lg" disabled={isSaving}>
        {isSaving ? "Enregistrement..." : "Enregistrer les paramètres"}
      </Button>
    </div>
  )
}

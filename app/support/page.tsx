"use client"

import type React from "react"

import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Mail, Send, CheckCircle2 } from "lucide-react"
import { useState } from "react"

export default function SupportPage() {
  const [submitted, setSubmitted] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const body = `Nom: ${formData.name}\nEmail: ${formData.email}\n\n${formData.message}`
    window.location.href = `mailto:symphonygroup01@gmail.com?subject=${encodeURIComponent(formData.subject)}&body=${encodeURIComponent(body)}`
    setSubmitted(true)

    // Reset form after 3 seconds
    setTimeout(() => {
      setSubmitted(false)
      setFormData({ name: "", email: "", subject: "", message: "" })
    }, 3000)
  }

  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6 max-w-2xl mx-auto space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">Support</h1>
          <p className="text-muted-foreground">Besoin d'aide? Contactez notre équipe de support</p>
        </div>

        {/* Contact Info */}
        <div className="flex items-center gap-3 p-4 rounded-xl bg-card border">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Mail className="w-6 h-6 text-primary" />
          </div>
          <div>
            <p className="font-medium">Email de support</p>
            <a href="mailto:symphonygroup01@gmail.com" className="text-sm text-primary">
              symphonygroup01@gmail.com
            </a>
          </div>
        </div>

        {/* Support Form */}
        {!submitted ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nom complet</Label>
              <Input
                id="name"
                placeholder="Votre nom"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="votre@email.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="subject">Sujet</Label>
              <Input
                id="subject"
                placeholder="De quoi avez-vous besoin?"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                placeholder="Décrivez votre problème ou question..."
                rows={6}
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                required
              />
            </div>

            <Button type="submit" className="w-full" size="lg">
              <Send className="w-4 h-4 mr-2" />
              Envoyer le message
            </Button>
          </form>
        ) : (
          <div className="py-12 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-green-500/10 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold">Message envoyé!</h3>
              <p className="text-muted-foreground">Le support vous répondra dans un moment.</p>
            </div>
          </div>
        )}

        {/* FAQ or Help Section */}
        <div className="space-y-4 pt-6 border-t">
          <h2 className="font-semibold">Questions fréquentes</h2>
          <div className="space-y-3">
            <div className="p-4 rounded-lg bg-muted">
              <h3 className="font-medium mb-1">Comment téléverser une vidéo?</h3>
              <p className="text-sm text-muted-foreground">
                Cliquez sur le bouton "+" dans la barre de navigation et sélectionnez "Téléverser".
              </p>
            </div>
            <div className="p-4 rounded-lg bg-muted">
              <h3 className="font-medium mb-1">Comment faire un live?</h3>
              <p className="text-sm text-muted-foreground">
                Allez dans l'onglet "Live" et cliquez sur "Démarrer un live".
              </p>
            </div>
          </div>
        </div>
      </main>

      <MobileNav />
    </div>
  )
}

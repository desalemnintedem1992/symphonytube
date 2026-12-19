"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Send, CheckCircle2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function PartnershipForm() {
  const { toast } = useToast()
  const [submitted, setSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    domain: "",
    message: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      // In production, this would call an API route to send email
      // For now, simulate email sending
      await new Promise((resolve) => setTimeout(resolve, 1500))

      // Log to console for development
      console.log("[v0] Partnership request:", {
        to: "symphonygroup01@gmail.com",
        from: formData.email,
        subject: "Demande de Partenariat",
        body: `
          Nom: ${formData.name}
          Email: ${formData.email}
          Domaine: ${formData.domain}
          Message: ${formData.message}
        `,
      })

      setSubmitted(true)
      setFormData({ name: "", email: "", domain: "", message: "" })

      toast({
        title: "Demande envoyée",
        description: "Nous avons bien reçu votre demande de partenariat.",
      })

      // Reset after 5 seconds
      setTimeout(() => {
        setSubmitted(false)
      }, 5000)
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer votre demande. Réessayez plus tard.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="py-12 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-full bg-green-500/10 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8 text-green-500" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold">Demande envoyée!</h3>
          <p className="text-muted-foreground">
            Notre équipe examinera votre demande et vous contactera à l'adresse email fournie.
          </p>
          <p className="text-sm text-muted-foreground">symphonygroup01@gmail.com</p>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="p-4 rounded-lg bg-muted/50 space-y-2">
        <h3 className="font-semibold">Pourquoi devenir partenaire?</h3>
        <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
          <li>Accès aux outils exclusifs de SymphonyGroup</li>
          <li>Visibilité accrue pour votre contenu</li>
          <li>Opportunités de collaboration</li>
          <li>Support technique dédié</li>
        </ul>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Nom complet *</Label>
          <Input
            id="name"
            placeholder="Votre nom"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email *</Label>
          <Input
            id="email"
            type="email"
            placeholder="votre@email.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            required
          />
          <p className="text-xs text-muted-foreground">Nous vous contacterons à cette adresse</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="domain">Domaine d'activité *</Label>
          <Input
            id="domain"
            placeholder="Ex: Musique, Enseignement, Média..."
            value={formData.domain}
            onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="message">Message *</Label>
          <Textarea
            id="message"
            placeholder="Parlez-nous de votre projet et pourquoi vous souhaitez devenir partenaire..."
            rows={6}
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            required
            maxLength={500}
          />
          <p className="text-xs text-muted-foreground text-right">{formData.message.length}/500</p>
        </div>
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
        <Send className="w-4 h-4 mr-2" />
        {isSubmitting ? "Envoi en cours..." : "Envoyer la demande"}
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        Votre demande sera envoyée à symphonygroup01@gmail.com
      </p>
    </form>
  )
}

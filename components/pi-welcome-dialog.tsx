"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { usePiAuth } from "@/contexts/pi-auth-context"

const WELCOME_SHOWN_KEY = "welcome_shown"

export function PiWelcomeDialog() {
  const { piUsername, isAuthenticated } = usePiAuth()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) return
    try {
      if (localStorage.getItem(WELCOME_SHOWN_KEY) !== "true") setOpen(true)
    } catch {
      // stockage indisponible : on n'affiche pas le message
    }
  }, [isAuthenticated])

  const handleClose = () => {
    try {
      localStorage.setItem(WELCOME_SHOWN_KEY, "true")
    } catch {}
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={(value) => (value ? setOpen(true) : handleClose())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex justify-center mb-4">
            <img src="/logo-icon.svg" alt="Symphonytube" className="w-20 h-20" />
          </div>
          <DialogTitle className="text-center text-2xl">
            Bienvenue sur Symphonytube{piUsername ? `, ${piUsername}` : ""} !
          </DialogTitle>
          <DialogDescription className="text-center space-y-3 pt-4">
            <p>Une plateforme de streaming vidéo pour une communauté de contenus positifs et édifiants.</p>
            <p className="font-semibold text-primary">Votre compte Pi Network est connecté.</p>
            <p className="text-sm">Vous pouvez soutenir les créateurs que vous aimez avec des dons en Pi.</p>
          </DialogDescription>
        </DialogHeader>
        <Button onClick={handleClose} size="lg" className="w-full mt-4">
          Commencer
        </Button>
      </DialogContent>
    </Dialog>
  )
}

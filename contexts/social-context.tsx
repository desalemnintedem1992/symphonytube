"use client"

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { apiFetch } from "@/lib/client-api"
import { exportKeyBackup, type KeyPairJwk } from "@/lib/e2ee"
import { initMessagingKeys, resetMessagingKey, restoreKeyFromBackup } from "@/lib/key-setup"
import type { BadgesDTO, UserDTO } from "@/lib/social-types"

export type KeyState =
  | { status: "loading" }
  | { status: "ready"; pair: KeyPairJwk }
  | { status: "needs-restore" } // une clé existe sur le serveur mais pas sur cet appareil
  | { status: "error"; message: string }

interface SocialContextType {
  me: UserDTO | null
  isAdmin: boolean
  badges: BadgesDTO
  refreshBadges: () => void
  keys: KeyState
  /** Restaure la clé depuis une sauvegarde chiffrée. Renvoie false si la phrase secrète est incorrecte. */
  restoreKey: (backup: string, passphrase: string) => Promise<boolean>
  /** Crée une nouvelle clé : l'ancien historique de messages devient illisible. */
  resetKey: () => Promise<void>
  backupKey: (passphrase: string) => Promise<string | null>
}

const SocialContext = createContext<SocialContextType | undefined>(undefined)

export function SocialProvider({ children }: { children: React.ReactNode }) {
  const { piAccessToken, piUid } = usePiAuth()
  const [me, setMe] = useState<UserDTO | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [badges, setBadges] = useState<BadgesDTO>({ notifications: 0, messages: 0 })
  const [keys, setKeys] = useState<KeyState>({ status: "loading" })
  const tokenRef = useRef<string | null>(null)
  tokenRef.current = piAccessToken

  const refreshBadges = useCallback(() => {
    const token = tokenRef.current
    if (!token) return
    apiFetch<{ badges: BadgesDTO }>("/api/me/badges", { token })
      .then((d) => setBadges(d.badges))
      .catch(() => undefined)
  }, [])

  // Enregistrement du compte + initialisation des clés de messagerie, une fois connecté.
  useEffect(() => {
    if (!piAccessToken || !piUid) return
    let cancelled = false
    ;(async () => {
      try {
        const reg = await apiFetch<{ user: UserDTO; isAdmin: boolean }>("/api/me", { method: "POST", token: piAccessToken })
        if (cancelled) return
        setMe(reg.user)
        setIsAdmin(reg.isAdmin)

        const result = await initMessagingKeys(piAccessToken, piUid)
        if (!cancelled) setKeys(result)
      } catch (e) {
        if (!cancelled) setKeys({ status: "error", message: e instanceof Error ? e.message : "Erreur d'initialisation de la messagerie" })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [piAccessToken, piUid])

  // Badges : toutes les 15 s, uniquement quand l'onglet est visible.
  useEffect(() => {
    if (!piAccessToken) return
    refreshBadges()
    const t = setInterval(() => {
      if (document.visibilityState === "visible") refreshBadges()
    }, 15_000)
    return () => clearInterval(t)
  }, [piAccessToken, refreshBadges])

  const restoreKey = useCallback(
    async (backup: string, passphrase: string) => {
      if (!piUid || !piAccessToken) return false
      const pair = await restoreKeyFromBackup(piAccessToken, piUid, backup, passphrase)
      if (!pair) return false
      setKeys({ status: "ready", pair })
      return true
    },
    [piUid, piAccessToken],
  )

  const resetKey = useCallback(async () => {
    if (!piUid || !piAccessToken) return
    const pair = await resetMessagingKey(piAccessToken, piUid)
    setKeys({ status: "ready", pair })
  }, [piUid, piAccessToken])

  const backupKey = useCallback(
    async (passphrase: string) => (keys.status === "ready" ? exportKeyBackup(keys.pair, passphrase) : null),
    [keys],
  )

  return (
    <SocialContext.Provider value={{ me, isAdmin, badges, refreshBadges, keys, restoreKey, resetKey, backupKey }}>
      {children}
    </SocialContext.Provider>
  )
}

export function useSocial() {
  const ctx = useContext(SocialContext)
  if (!ctx) throw new Error("useSocial must be used within a SocialProvider")
  return ctx
}

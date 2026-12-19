"use client"

import type React from "react"
import { usePathname } from "next/navigation"
import { usePiAuth } from "@/contexts/pi-auth-context"
import { AuthLoadingScreen } from "@/components/auth-loading-screen"

// Pages lisibles sans être connecté (politique de confidentialité exigée pour la soumission).
const PUBLIC_PATHS = ["/privacy"]

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = usePiAuth()
  const pathname = usePathname()

  if (PUBLIC_PATHS.includes(pathname)) return <>{children}</>
  if (!isAuthenticated) return <AuthLoadingScreen />
  return <>{children}</>
}

'use client'

import React from "react"

import { ThemeProvider } from './theme-provider'
import { Toaster } from '@/components/ui/toaster'
import { PiAuthProvider } from '@/contexts/pi-auth-context'
import { AuthGate } from '@/components/auth-gate'
import { SocialProvider } from '@/contexts/social-context'

export function AppWrapper({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <PiAuthProvider>
        <SocialProvider>
          <AuthGate>{children}</AuthGate>
        </SocialProvider>
      </PiAuthProvider>
      <Toaster />
    </ThemeProvider>
  )
}

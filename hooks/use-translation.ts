"use client"

import { useState, useEffect } from "react"
import { TranslationService, type SupportedLanguage } from "@/lib/translation-service"

export function useTranslation() {
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>(TranslationService.getCurrentLanguage())
  const [, setUpdateTrigger] = useState(0)

  useEffect(() => {
    // Listen for language changes
    const handleLanguageChange = (event: CustomEvent) => {
      setCurrentLanguage(event.detail.language)
      setUpdateTrigger((prev) => prev + 1)
    }

    window.addEventListener("languageChanged", handleLanguageChange as EventListener)

    return () => {
      window.removeEventListener("languageChanged", handleLanguageChange as EventListener)
    }
  }, [])

  const t = (key: string) => TranslationService.t(key)

  const changeLanguage = (language: SupportedLanguage) => {
    TranslationService.setLanguage(language)
    setCurrentLanguage(language)
  }

  return {
    t,
    currentLanguage,
    changeLanguage,
    languages: TranslationService.getSupportedLanguages(),
  }
}

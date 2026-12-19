"use client"

import { useState } from "react"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useToast } from "@/hooks/use-toast"
import { Check } from "lucide-react"
import { useTranslation } from "@/hooks/use-translation"

export function LanguageSettings() {
  const { toast } = useToast()
  const { currentLanguage, changeLanguage, languages, t } = useTranslation()
  const [selectedLanguage, setSelectedLanguage] = useState(currentLanguage)
  const [isSaving, setIsSaving] = useState(false)

  const handleSave = () => {
    setIsSaving(true)

    try {
      changeLanguage(selectedLanguage as any)

      toast({
        title: t("common.success"),
        description: "Language has been changed and applied instantly.",
      })

      setIsSaving(false)
    } catch (error) {
      toast({
        title: t("common.error"),
        description: "Unable to save language.",
        variant: "destructive",
      })
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        {t("settings.language")} - Select your preferred language. The interface will be translated instantly.
      </p>

      <div className="space-y-3">
        <Label className="text-base font-semibold">{t("settings.language")}</Label>
        <RadioGroup value={selectedLanguage} onValueChange={setSelectedLanguage}>
          {languages.map((lang) => (
            <div
              key={lang.code}
              className="flex items-center space-x-3 p-4 rounded-lg border bg-card hover:bg-muted/50 cursor-pointer transition-colors"
              onClick={() => setSelectedLanguage(lang.code)}
            >
              <RadioGroupItem value={lang.code} id={lang.code} />
              <Label htmlFor={lang.code} className="flex-1 cursor-pointer flex items-center gap-3">
                <span className="text-2xl">{lang.flag}</span>
                <div>
                  <p className="font-medium">{lang.nativeName}</p>
                  <p className="text-sm text-muted-foreground">{lang.name}</p>
                </div>
              </Label>
              {selectedLanguage === lang.code && <Check className="w-5 h-5 text-primary" />}
            </div>
          ))}
        </RadioGroup>
      </div>

      <Button onClick={handleSave} className="w-full" size="lg" disabled={isSaving}>
        {isSaving ? "Saving..." : t("common.save")}
      </Button>
    </div>
  )
}

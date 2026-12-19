"use client"

import { ChevronRight, User, Bell, Shield, Globe, HelpCircle, FileText, Activity, Sparkles } from "lucide-react"
import Link from "next/link"

export function SettingsList() {
  const settingSections = [
    {
      title: "Compte",
      items: [
        { icon: User, label: "Modifier le profil", href: "/settings/profile" },
        { icon: Shield, label: "Confidentialité et sécurité", href: "/settings/privacy" },
        { icon: Bell, label: "Notifications", href: "/settings/notifications" },
        { icon: Sparkles, label: "Abonnement premium et essai gratuit", href: "/settings/premium" },
      ],
    },
    {
      title: "Préférences",
      items: [{ icon: Globe, label: "Langue et région", href: "/settings/language" }],
    },
    {
      title: "Support",
      items: [
        { icon: HelpCircle, label: "Aide et support", href: "/support" },
        { icon: Activity, label: "Devenir Partenaire", href: "/settings/partnership" },
        { icon: FileText, label: "Politique de confidentialité", href: "/privacy" },
      ],
    },
  ]

  return (
    <div className="space-y-6">
      {settingSections.map((section) => (
        <div key={section.title} className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground px-2">{section.title}</h3>
          <div className="space-y-1">
            {section.items.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center justify-between p-4 rounded-lg hover:bg-muted transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5 text-muted-foreground" />
                    <span className="font-medium">{item.label}</span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                </Link>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

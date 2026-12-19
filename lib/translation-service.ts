"use client"

/**
 * Translation Service for Symphonytube
 * Provides real-time translation with persistence
 */

export type SupportedLanguage = "fr" | "en" | "es" | "zh"

export interface LanguageInfo {
  code: SupportedLanguage
  name: string
  nativeName: string
  flag: string
}

export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  { code: "fr", name: "French", nativeName: "Français", flag: "🇫🇷" },
  { code: "en", name: "English", nativeName: "English", flag: "🇺🇸" },
  { code: "es", name: "Spanish", nativeName: "Español", flag: "🇪🇸" },
  { code: "zh", name: "Chinese", nativeName: "中文", flag: "🇨🇳" },
]

// Translation keys organized by feature
type TranslationKeys = {
  // Common
  common: {
    save: string
    cancel: string
    delete: string
    edit: string
    back: string
    next: string
    loading: string
    error: string
    success: string
    confirm: string
    search: string
  }
  // Navigation
  nav: {
    home: string
    videos: string
    upload: string
    live: string
    profile: string
    settings: string
    social: string
    mining: string
    wallet: string
  }
  // Mining
  mining: {
    title: string
    balance: string
    dailyCap: string
    remaining: string
    history: string
    bonus: string
    lifetimeMined: string
    startMining: string
    stopMining: string
  }
  // Settings
  settings: {
    title: string
    profile: string
    notifications: string
    privacy: string
    language: string
    theme: string
    about: string
  }
  // Videos
  videos: {
    title: string
    upload: string
    watchNow: string
    views: string
    likes: string
    share: string
    download: string
    description: string
    comments: string
  }
}

const translations: Record<SupportedLanguage, TranslationKeys> = {
  fr: {
    common: {
      save: "Enregistrer",
      cancel: "Annuler",
      delete: "Supprimer",
      edit: "Modifier",
      back: "Retour",
      next: "Suivant",
      loading: "Chargement...",
      error: "Erreur",
      success: "Succès",
      confirm: "Confirmer",
      search: "Rechercher",
    },
    nav: {
      home: "Accueil",
      videos: "Vidéos",
      upload: "Téléverser",
      live: "Direct",
      profile: "Profil",
      settings: "Paramètres",
      social: "Social",
      mining: "Minage",
      wallet: "Portefeuille",
    },
    mining: {
      title: "Minage",
      balance: "Solde",
      dailyCap: "Plafond quotidien",
      remaining: "Restant",
      history: "Historique",
      bonus: "Bonus",
      lifetimeMined: "Total miné",
      startMining: "Commencer le minage",
      stopMining: "Arrêter le minage",
    },
    settings: {
      title: "Paramètres",
      profile: "Profil",
      notifications: "Notifications",
      privacy: "Confidentialité",
      language: "Langue",
      theme: "Thème",
      about: "À propos",
    },
    videos: {
      title: "Vidéos",
      upload: "Téléverser une vidéo",
      watchNow: "Regarder maintenant",
      views: "vues",
      likes: "J'aime",
      share: "Partager",
      download: "Télécharger",
      description: "Description",
      comments: "Commentaires",
    },
  },
  en: {
    common: {
      save: "Save",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      back: "Back",
      next: "Next",
      loading: "Loading...",
      error: "Error",
      success: "Success",
      confirm: "Confirm",
      search: "Search",
    },
    nav: {
      home: "Home",
      videos: "Videos",
      upload: "Upload",
      live: "Live",
      profile: "Profile",
      settings: "Settings",
      social: "Social",
      mining: "Mining",
      wallet: "Wallet",
    },
    mining: {
      title: "Mining",
      balance: "Balance",
      dailyCap: "Daily Cap",
      remaining: "Remaining",
      history: "History",
      bonus: "Bonus",
      lifetimeMined: "Lifetime Mined",
      startMining: "Start Mining",
      stopMining: "Stop Mining",
    },
    settings: {
      title: "Settings",
      profile: "Profile",
      notifications: "Notifications",
      privacy: "Privacy",
      language: "Language",
      theme: "Theme",
      about: "About",
    },
    videos: {
      title: "Videos",
      upload: "Upload Video",
      watchNow: "Watch Now",
      views: "views",
      likes: "Likes",
      share: "Share",
      download: "Download",
      description: "Description",
      comments: "Comments",
    },
  },
  es: {
    common: {
      save: "Guardar",
      cancel: "Cancelar",
      delete: "Eliminar",
      edit: "Editar",
      back: "Volver",
      next: "Siguiente",
      loading: "Cargando...",
      error: "Error",
      success: "Éxito",
      confirm: "Confirmar",
      search: "Buscar",
    },
    nav: {
      home: "Inicio",
      videos: "Videos",
      upload: "Subir",
      live: "En vivo",
      profile: "Perfil",
      settings: "Configuración",
      social: "Social",
      mining: "Minería",
      wallet: "Cartera",
    },
    mining: {
      title: "Minería",
      balance: "Saldo",
      dailyCap: "Límite diario",
      remaining: "Restante",
      history: "Historial",
      bonus: "Bonificación",
      lifetimeMined: "Total minado",
      startMining: "Iniciar minería",
      stopMining: "Detener minería",
    },
    settings: {
      title: "Configuración",
      profile: "Perfil",
      notifications: "Notificaciones",
      privacy: "Privacidad",
      language: "Idioma",
      theme: "Tema",
      about: "Acerca de",
    },
    videos: {
      title: "Videos",
      upload: "Subir video",
      watchNow: "Ver ahora",
      views: "vistas",
      likes: "Me gusta",
      share: "Compartir",
      download: "Descargar",
      description: "Descripción",
      comments: "Comentarios",
    },
  },
  zh: {
    common: {
      save: "保存",
      cancel: "取消",
      delete: "删除",
      edit: "编辑",
      back: "返回",
      next: "下一步",
      loading: "加载中...",
      error: "错误",
      success: "成功",
      confirm: "确认",
      search: "搜索",
    },
    nav: {
      home: "首页",
      videos: "视频",
      upload: "上传",
      live: "直播",
      profile: "个人资料",
      settings: "设置",
      social: "社交",
      mining: "挖矿",
      wallet: "钱包",
    },
    mining: {
      title: "挖矿",
      balance: "余额",
      dailyCap: "每日上限",
      remaining: "剩余",
      history: "历史",
      bonus: "奖金",
      lifetimeMined: "累计挖矿",
      startMining: "开始挖矿",
      stopMining: "停止挖矿",
    },
    settings: {
      title: "设置",
      profile: "个人资料",
      notifications: "通知",
      privacy: "隐私",
      language: "语言",
      theme: "主题",
      about: "关于",
    },
    videos: {
      title: "视频",
      upload: "上传视频",
      watchNow: "立即观看",
      views: "观看次数",
      likes: "点赞",
      share: "分享",
      download: "下载",
      description: "描述",
      comments: "评论",
    },
  },
}

export class TranslationService {
  private static readonly LANGUAGE_KEY = "symphonytube_language_v2"
  private static currentLanguage: SupportedLanguage = "fr"

  // Initialize translation service
  static init(): void {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(this.LANGUAGE_KEY) as SupportedLanguage | null
      if (saved && this.isValidLanguage(saved)) {
        this.currentLanguage = saved
      } else {
        // Detect browser language
        const browserLang = navigator.language.split("-")[0]
        if (this.isValidLanguage(browserLang as SupportedLanguage)) {
          this.currentLanguage = browserLang as SupportedLanguage
        }
        this.saveLanguage(this.currentLanguage)
      }
    }
  }

  // Check if language code is valid
  private static isValidLanguage(code: string): code is SupportedLanguage {
    return ["fr", "en", "es", "zh"].includes(code)
  }

  // Get current language
  static getCurrentLanguage(): SupportedLanguage {
    if (typeof window === "undefined") return "fr"
    if (!this.currentLanguage) {
      this.init()
    }
    return this.currentLanguage
  }

  // Set language
  static setLanguage(language: SupportedLanguage): void {
    if (!this.isValidLanguage(language)) {
      console.error(`Invalid language: ${language}`)
      return
    }

    this.currentLanguage = language
    this.saveLanguage(language)

    // Dispatch event for components to update
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("languageChanged", { detail: { language } }))
    }
  }

  // Save language to storage
  private static saveLanguage(language: SupportedLanguage): void {
    if (typeof window !== "undefined") {
      localStorage.setItem(this.LANGUAGE_KEY, language)
    }
  }

  // Get translation by key path
  static t(keyPath: string): string {
    const keys = keyPath.split(".")
    let value: any = translations[this.currentLanguage]

    for (const key of keys) {
      if (value && typeof value === "object") {
        value = value[key]
      } else {
        console.warn(`Translation key not found: ${keyPath}`)
        return keyPath
      }
    }

    return typeof value === "string" ? value : keyPath
  }

  // Get all translations for current language
  static getAllTranslations(): TranslationKeys {
    return translations[this.currentLanguage]
  }

  // Get language info
  static getLanguageInfo(code?: SupportedLanguage): LanguageInfo | undefined {
    const lang = code || this.currentLanguage
    return SUPPORTED_LANGUAGES.find((l) => l.code === lang)
  }

  // Get all supported languages
  static getSupportedLanguages(): LanguageInfo[] {
    return SUPPORTED_LANGUAGES
  }
}

// Initialize on load
if (typeof window !== "undefined") {
  TranslationService.init()
}

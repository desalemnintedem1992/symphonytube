"use client"

export interface UserSettings {
  language: string
  country: string
  notifications: NotificationSettings
  privacy: PrivacySettings
  profile: ProfileSettings
}

export interface NotificationSettings {
  comments: boolean
  likes: boolean
  subscribers: boolean
  uploads: boolean
  lives: boolean
  piTransactions: boolean
  donations: boolean
}

export interface PrivacySettings {
  profileVisibility: "public" | "private" | "friends"
  showEmail: boolean
  showPhoneNumber: boolean
  allowMessaging: "everyone" | "followers" | "nobody"
  dataSharing: boolean
}

export interface ProfileSettings {
  name: string
  username: string
  email: string
  bio: string
  profilePhoto?: string
  bannerPhoto?: string
}

export class SettingsService {
  private static readonly SETTINGS_KEY = "symphonytube_settings"
  private static readonly LANGUAGE_KEY = "symphonytube_language"

  // Get all settings
  static getSettings(): UserSettings {
    if (typeof window === "undefined") return this.getDefaultSettings()

    const stored = localStorage.getItem(this.SETTINGS_KEY)
    if (!stored) {
      const defaults = this.getDefaultSettings()
      this.saveSettings(defaults)
      return defaults
    }

    return JSON.parse(stored)
  }

  // Save all settings
  static saveSettings(settings: UserSettings): void {
    if (typeof window === "undefined") return
    localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings))
  }

  // Get language
  static getLanguage(): string {
    if (typeof window === "undefined") return "fr"
    return localStorage.getItem(this.LANGUAGE_KEY) || "fr"
  }

  // Save language
  static saveLanguage(language: string): void {
    if (typeof window === "undefined") return
    localStorage.setItem(this.LANGUAGE_KEY, language)

    // Also update in settings object
    const settings = this.getSettings()
    settings.language = language
    this.saveSettings(settings)
  }

  // Get notification settings
  static getNotificationSettings(): NotificationSettings {
    return this.getSettings().notifications
  }

  // Save notification settings
  static saveNotificationSettings(notifications: NotificationSettings): void {
    const settings = this.getSettings()
    settings.notifications = notifications
    this.saveSettings(settings)
  }

  // Get privacy settings
  static getPrivacySettings(): PrivacySettings {
    return this.getSettings().privacy
  }

  // Save privacy settings
  static savePrivacySettings(privacy: PrivacySettings): void {
    const settings = this.getSettings()
    settings.privacy = privacy
    this.saveSettings(settings)
  }

  // Get profile settings
  static getProfileSettings(): ProfileSettings {
    return this.getSettings().profile
  }

  // Save profile settings
  static saveProfileSettings(profile: ProfileSettings): void {
    const settings = this.getSettings()
    settings.profile = profile
    this.saveSettings(settings)
  }

  // Default settings
  private static getDefaultSettings(): UserSettings {
    return {
      language: "fr",
      country: "CM",
      notifications: {
        comments: true,
        likes: true,
        subscribers: true,
        uploads: false,
        lives: true,
        piTransactions: true,
        donations: true,
      },
      privacy: {
        profileVisibility: "public",
        showEmail: false,
        showPhoneNumber: false,
        allowMessaging: "followers",
        dataSharing: false,
      },
      profile: {
        name: "",
        username: "",
        email: "",
        bio: "",
      },
    }
  }
}

"use client"

import type React from "react"
import { createContext, useContext, useEffect, useMemo, useState } from "react"

type Locale = "en" | "sl"

type Messages = Record<string, any>

const dictionaries: Record<Locale, Messages> = {
  en: {
    brand: "FurniConfig",
    banner: {
      bespokeFurniture: "Bespoke Furniture",
      sustainableMaterials: "Sustainable Materials",
      freeDelivery: "Free Delivery",
    },
    nav: {
      shop: "Shop for furniture",
      design: "Design your own",
      orderPlates: "Order Plates",
      help: "Services & Help",
      shoppingCartAria: "Shopping cart ({count} items)",
      authUnavailable: "Auth Unavailable",
      loading: "Loading...",
      myProjects: "My Projects",
      checkingRoles: "Checking roles...",
      operatorDashboard: "Operator",
      adminDashboard: "Admin",
      admin: "Admin",
      operator: "Operator",
      profile: "Profile",
      shoppingCart: "Shopping Cart",
      settings: "Settings",
      signOut: "Sign out",
      signIn: "Sign In",
      toggleMenu: "Toggle menu",
      closeMenu: "Close menu",
      databaseNotConfigured: "Database not configured",
    },
  },
  sl: {
    brand: "FurniConfig",
    banner: {
      bespokeFurniture: "Pohištvo po meri",
      sustainableMaterials: "Trajnostni materiali",
      freeDelivery: "Brezplačna dostava",
    },
    nav: {
      shop: "Nakup pohištva",
      design: "Oblikuj sam",
      orderPlates: "Naroči plošče",
      help: "Storitve in pomoč",
      shoppingCartAria: "Nakupovalni voziček ({count} izdelkov)",
      authUnavailable: "Prijava ni na voljo",
      loading: "Nalaganje...",
      myProjects: "Moji projekti",
      checkingRoles: "Preverjanje vlog...",
      operatorDashboard: "Operater",
      adminDashboard: "Administrator",
      admin: "Admin",
      operator: "Operater",
      profile: "Profil",
      shoppingCart: "Košarica",
      settings: "Nastavitve",
      signOut: "Odjava",
      signIn: "Prijava",
      toggleMenu: "Odpri meni",
      closeMenu: "Zapri meni",
      databaseNotConfigured: "Podatkovna baza ni konfigurirana",
    },
  },
}

function get(obj: any, path: string): any {
  return path.split(".").reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj)
}

function interpolate(str: string, params?: Record<string, string | number>) {
  if (!params) return str
  return str.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ""))
}

interface I18nContextValue {
  locale: Locale
  setLocale: (l: Locale) => void
  t: (key: string, params?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined)

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en")

  // Initialize from localStorage or browser language on first mount
  useEffect(() => {
    const saved = (typeof window !== "undefined" && localStorage.getItem("locale")) as Locale | null
    if (saved === "en" || saved === "sl") {
      setLocaleState(saved)
      return
    }
    const browser = typeof navigator !== "undefined" ? navigator.language : "en"
    if (browser.toLowerCase().startsWith("sl")) {
      setLocaleState("sl")
    }
  }, [])

  // Persist and set <html lang>
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("locale", locale)
      // Update the HTML lang for accessibility and SEO
      document.documentElement.setAttribute("lang", locale)
    }
  }, [locale])

  const setLocale = (l: Locale) => setLocaleState(l)

  const t = useMemo(
    () => (key: string, params?: Record<string, string | number>) => {
      const msg = get(dictionaries[locale], key)
      if (typeof msg === "string") return interpolate(msg, params)
      // If a nested object is accidentally requested, return the key
      return typeof msg === "undefined" ? key : JSON.stringify(msg)
    },
    [locale],
  )

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error("useI18n must be used within I18nProvider")
  return ctx
}

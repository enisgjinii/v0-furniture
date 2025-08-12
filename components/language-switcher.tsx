"use client"

import { Button } from "@/components/ui/button"
import { useI18n } from "@/contexts/i18n-context"

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n()

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        className={`h-8 w-8 rounded-full ${locale === "en" ? "opacity-100" : "opacity-70 hover:opacity-100"}`}
        onClick={() => setLocale("en")}
        aria-label="Switch language to English"
        title="English"
        aria-pressed={locale === "en"}
      >
        <span className="text-xl" aria-hidden>
          {"🇬🇧"}
        </span>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={`h-8 w-8 rounded-full ${locale === "sl" ? "opacity-100" : "opacity-70 hover:opacity-100"}`}
        onClick={() => setLocale("sl")}
        aria-label="Preklopi jezik na slovenščino"
        title="Slovenščina"
        aria-pressed={locale === "sl"}
      >
        <span className="text-xl" aria-hidden>
          {"🇸🇮"}
        </span>
      </Button>
    </div>
  )
}

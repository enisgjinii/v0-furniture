"use client"

import { Button } from "@/components/ui/button"
import { useI18n } from "@/contexts/i18n-context"
import Image from "next/image"

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n()

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        className={`h-7 w-10 rounded-md p-0.5 ${locale === "en" ? "opacity-100 ring-2 ring-primary" : "opacity-70 hover:opacity-100"}`}
        onClick={() => setLocale("en")}
        aria-label="Switch language to English"
        title="English"
        aria-pressed={locale === "en"}
      >
        <Image
          src="https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/gb.jpg"
          alt="GB Flag"
          width={40}
          height={28}
          className="object-cover rounded-sm w-full h-full"
        />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={`h-7 w-10 rounded-md p-0.5 ${locale === "sl" ? "opacity-100 ring-2 ring-primary" : "opacity-70 hover:opacity-100"}`}
        onClick={() => setLocale("sl")}
        aria-label="Preklopi jezik na slovenščino"
        title="Slovenščina"
        aria-pressed={locale === "sl"}
      >
        <Image
          src="https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/si.jpg"
          alt="SI Flag"
          width={40}
          height={28}
          className="object-cover rounded-sm w-full h-full"
        />
      </Button>
    </div>
  )
}

import Link from "next/link"
import Image from "next/image"
import { useI18n } from "@/contexts/i18n-context"
import { Facebook, Instagram, Mail } from "lucide-react"

export function Footer() {
  const { t } = useI18n()

  return (
    <footer className="bg-gray-50 border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-3">
              <Image
                src="https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/logo_moj_mizar.png"
                alt="MojMizar Logo"
                width={32}
                height={32}
                className="object-contain"
              />
              <h2 className="text-2xl font-bold text-gray-900">MojMizar.si</h2>
            </div>
            <p className="text-gray-600 text-base leading-relaxed max-w-md">{t("footer.tagline")}</p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">Navigation</h3>
            <div className="space-y-3">
              <Link href="/" className="block text-gray-600 hover:text-green-600 transition-colors duration-200">
                {t("footer.navigation.home")}
              </Link>
              <Link href="/builder" className="block text-gray-600 hover:text-green-600 transition-colors duration-200">
                {t("footer.navigation.buildFurniture")}
              </Link>
              <Link
                href="/order-plates"
                className="block text-gray-600 hover:text-green-600 transition-colors duration-200"
              >
                {t("footer.navigation.orderPlates")}
              </Link>
              <Link href="/help" className="block text-gray-600 hover:text-green-600 transition-colors duration-200">
                {t("footer.navigation.serviceHelp")}
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">Connect</h3>
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Mail className="h-4 w-4 text-green-600" />
                <a
                  href={`mailto:${t("footer.contact.email")}`}
                  className="text-gray-600 hover:text-green-600 transition-colors duration-200"
                >
                  {t("footer.contact.email")}
                </a>
              </div>

              <div>
                <p className="text-sm text-gray-500 mb-2">{t("footer.social.followUs")}</p>
                <div className="flex space-x-3">
                  <a
                    href="https://facebook.com/mojmizar"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                    aria-label={t("footer.social.facebook")}
                  >
                    <Facebook className="h-5 w-5" />
                  </a>
                  <a
                    href="https://instagram.com/mojmizar"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                    aria-label={t("footer.social.instagram")}
                  >
                    <Instagram className="h-5 w-5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="flex flex-wrap justify-center md:justify-start space-x-6 text-sm">
              <Link
                href="/terms-and-conditions"
                className="text-gray-500 hover:text-green-600 transition-colors duration-200"
              >
                {t("footer.legal.termsConditions")}
              </Link>
              <Link href="/terms-of-use" className="text-gray-500 hover:text-green-600 transition-colors duration-200">
                {t("footer.legal.termsOfUse")}
              </Link>
            </div>
            <p className="text-sm text-gray-500">{t("footer.legal.copyright")}</p>
          </div>
        </div>
      </div>
    </footer>
  )
}

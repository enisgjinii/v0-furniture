"use client"

import Link from "next/link"
import { ArrowRight, Check, Star, Zap, Eye, Package } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useI18n } from "@/contexts/i18n-context"
import { landingPageImages } from "@/utils/get-storage-url"

export default function HomePage() {
  const { t } = useI18n()

  return (
    <div className="flex flex-col min-h-screen overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative flex flex-col items-center justify-center px-4 py-20 md:py-28 bg-gradient-to-br from-[#f9f8f6] to-[#f1f0ee]">
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage: `url("https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/pattern_pg3.png")`,
            backgroundRepeat: "repeat",
            backgroundSize: "auto",
          }}
        />
        <div className="container max-w-6xl relative z-10">
          <div className="grid gap-10 md:gap-8 md:grid-cols-2 items-center">
            <div className="space-y-7 md:space-y-8">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-balance">
                {t("landing.hero.title")}
                <span className="block h-1 w-40 bg-amber-400 mt-3"></span>
              </h1>
              <p className="text-lg md:text-xl text-gray-700 leading-relaxed">{t("landing.hero.subtitle")}</p>
              <div className="flex flex-col sm:flex-row gap-4 pt-6">
                <Button asChild size="lg" className="bg-black text-white hover:bg-black/90 px-7 py-4">
                  <Link href="/builder">{t("landing.hero.startDesigning")}</Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="group bg-white/80 px-7 py-4">
                  <Link href="/gallery" className="flex items-center">
                    {t("landing.hero.exploreDesigns")}
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Button>
              </div>
            </div>
            <div className="relative aspect-[4/3] bg-white rounded-xl shadow-2xl overflow-hidden">
              <img
                src="https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/gif%20landing%20page.gif"
                alt="3D Configurator in action showing MojMizar furniture customization"
                className="object-cover w-full h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem → Promise Section */}
      <section className="py-20 bg-white">
        <div className="container max-w-4xl text-center">
          <h2 className="text-4xl font-bold mb-8">{t("landing.problem.title")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <div className="space-y-4">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">❌</span>
              </div>
              <p className="text-lg text-gray-700">{t("landing.problem.cantFind")}</p>
            </div>
            <div className="space-y-4">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">📏</span>
              </div>
              <p className="text-lg text-gray-700">{t("landing.problem.hateMeasuring")}</p>
            </div>
            <div className="space-y-4">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                <span className="text-2xl">💸</span>
              </div>
              <p className="text-lg text-gray-700">{t("landing.problem.expensiveQuotes")}</p>
            </div>
          </div>
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-8 rounded-xl">
            <p className="text-xl text-gray-800 font-medium">{t("landing.problem.solution")}</p>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-[#f9f8f6]">
        <div className="container max-w-6xl">
          <h2 className="text-4xl font-bold text-center mb-16">{t("landing.howItWorks.title")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              {
                icon: <Zap className="w-8 h-8" />,
                title: t("landing.howItWorks.design.title"),
                description: t("landing.howItWorks.design.description"),
              },
              {
                icon: <Eye className="w-8 h-8" />,
                title: t("landing.howItWorks.preview.title"),
                description: t("landing.howItWorks.preview.description"),
              },
              {
                icon: <Package className="w-8 h-8" />,
                title: t("landing.howItWorks.order.title"),
                description: t("landing.howItWorks.order.description"),
              },
            ].map((step, i) => (
              <div key={i} className="text-center space-y-6 relative">
                <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
                  <div className="text-amber-800">{step.icon}</div>
                </div>
                <div className="space-y-3">
                  <h3 className="text-2xl font-semibold">{step.title}</h3>
                  <p className="text-gray-600 text-lg">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-16 text-center">
            <Button asChild size="lg" className="bg-black text-white hover:bg-black/90 text-lg px-8 py-6">
              <Link href="/builder">{t("landing.howItWorks.tryNow")}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Configurator Preview Section */}
      <section className="py-20 bg-white">
        <div className="container max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">{t("landing.configurator.title")}</h2>
            <p className="text-xl text-gray-600">{t("landing.configurator.subtitle")}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                name: t("landing.configurator.templates.tvUnit"),
                image: "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/tv-unit.png",
              },
              {
                name: t("landing.configurator.templates.cabinet"),
                image: "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/cabinet.png",
              },
              {
                name: t("landing.configurator.templates.workDesk"),
                image: "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/work-desk.png",
              },
              {
                name: t("landing.configurator.templates.closet"),
                image: "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/closet.png",
              },
            ].map((item, i) => (
              <Card key={i} className="group hover:shadow-xl transition-all duration-300">
                <CardContent className="p-0">
                  <div className="aspect-square bg-gray-100 rounded-t-lg overflow-hidden">
                    <img
                      src={item.image || "/placeholder.svg"}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-6 text-center">
                    <h3 className="text-xl font-semibold mb-4">{item.name}</h3>
                    <Button className="w-full bg-amber-500 hover:bg-amber-600 text-white">
                      {t("landing.configurator.templates.customize")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Social Proof Section */}
      <section className="py-20 bg-[#f9f8f6]">
        <div className="container max-w-6xl">
          <h2 className="text-4xl font-bold text-center mb-16">{t("landing.trust.title")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <p className="text-2xl font-bold">{t("landing.trust.accuracy")}</p>
              <p className="text-gray-600">{t("landing.trust.accuracyDesc")}</p>
            </div>
            <div className="text-center flex flex-col items-center justify-center">
              <div className="flex justify-center mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-6 h-6 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="text-2xl font-bold">{t("landing.trust.rating")}</p>
              <p className="text-gray-600">{t("landing.trust.ratingDesc")}</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8 text-blue-600" />
              </div>
              <p className="text-2xl font-bold">{t("landing.trust.delivery")}</p>
              <p className="text-gray-600">{t("landing.trust.deliveryDesc")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Showcase Gallery Section */}
      <section className="py-20 bg-white">
        <div className="container max-w-6xl">
          <h2 className="text-4xl font-bold text-center mb-16">{t("landing.showcase.title")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                title: t("landing.showcase.projects.modernKitchenIsland"),
                category: t("landing.showcase.categories.kitchen"),
                image: landingPageImages.showcase.modernKitchenIsland,
              },
              {
                title: t("landing.showcase.projects.bathroomSetup"),
                category: t("landing.showcase.categories.bathroom"),
                image: landingPageImages.showcase.bathroomSetup,
              },
              {
                title: t("landing.showcase.projects.walkInCloset"),
                category: t("landing.showcase.categories.storage"),
                image: landingPageImages.showcase.walkInCloset,
              },
              {
                title: t("landing.showcase.projects.entertainmentCenter"),
                category: t("landing.showcase.categories.livingRoom"),
                image: landingPageImages.showcase.entertainmentCenter,
              },
              {
                title: t("landing.showcase.projects.bedroom"),
                category: t("landing.showcase.categories.bedroom"),
                image: landingPageImages.showcase.bedroom,
              },
              {
                title: t("landing.showcase.projects.studyDesk"),
                category: t("landing.showcase.categories.office"),
                image: landingPageImages.showcase.studyDesk,
              },
            ].map((project, i) => (
              <div key={i} className="group cursor-pointer">
                <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mb-4">
                  <img
                    src={project.image || "/placeholder.svg"}
                    alt={project.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-amber-600 font-medium">{project.category}</p>
                  <h3 className="text-lg font-semibold">{project.title}</h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Panel-Only Section */}
      <section className="py-20 bg-amber-50">
        <div className="container max-w-4xl text-center">
          <h2 className="text-4xl font-bold mb-6">{t("landing.panels.title")}</h2>
          <p className="text-xl text-gray-700 mb-8 max-w-2xl mx-auto">{t("landing.panels.subtitle")}</p>
          <Button asChild size="lg" className="bg-amber-500 hover:bg-amber-600 text-white text-lg px-8 py-6">
            <Link href="/order-plates">{t("landing.panels.orderPanels")}</Link>
          </Button>
        </div>
      </section>

      {/* FAQs Section */}
      <section className="py-20 bg-white">
        <div className="container max-w-4xl">
          <h2 className="text-4xl font-bold text-center mb-16">{t("landing.faq.title")}</h2>
          <div className="space-y-8">
            {[
              {
                question: t("landing.faq.questions.experience"),
                answer: t("landing.faq.answers.experience"),
              },
              {
                question: t("landing.faq.questions.delivery"),
                answer: t("landing.faq.answers.delivery"),
              },
              {
                question: t("landing.faq.questions.materials"),
                answer: t("landing.faq.answers.materials"),
              },
              {
                question: t("landing.faq.questions.measurements"),
                answer: t("landing.faq.answers.measurements"),
              },
              {
                question: t("landing.faq.questions.preview"),
                answer: t("landing.faq.answers.preview"),
              },
            ].map((faq, i) => (
              <Card key={i} className="p-6">
                <h3 className="text-xl font-semibold mb-3">{faq.question}</h3>
                <p className="text-gray-700">{faq.answer}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-20 bg-gradient-to-r from-gray-900 to-black text-white">
        <div className="container max-w-4xl text-center">
          <h2 className="text-4xl font-bold mb-6">{t("landing.finalCta.title")}</h2>
          <p className="text-xl mb-8 text-gray-300">{t("landing.finalCta.subtitle")}</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="bg-amber-500 hover:bg-amber-600 text-white text-lg px-8 py-6">
              <Link href="/builder">{t("landing.finalCta.launchConfigurator")}</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-white text-white hover:bg-white hover:text-black text-lg px-8 py-6 bg-transparent"
            >
              <Link href="/order-plates">{t("landing.finalCta.orderPanelsOnly")}</Link>
            </Button>
          </div>
          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-gray-400">
            <Check className="w-4 h-4" />
            <span>{t("landing.finalCta.guarantee")}</span>
          </div>
        </div>
      </section>
    </div>
  )
}

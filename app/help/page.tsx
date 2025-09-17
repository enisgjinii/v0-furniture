"use client"

import Link from "next/link"
import { useState } from "react"
import { Mail, CheckCircle, ArrowRight, Truck, Wrench, Users, Shield, Palette, Package, Star } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { useI18n } from "@/contexts/i18n-context"

export default function HelpPage() {
  const [openFaq, setOpenFaq] = useState<string | null>(null)
  const { t } = useI18n()

  const services = [
    {
      icon: <Palette className="w-8 h-8" />,
      title: t("landing.help.services.customDesign.title"),
      description: t("landing.help.services.customDesign.description"),
      benefits: [
        t("landing.help.services.customDesign.features.visualization"),
        t("landing.help.services.customDesign.features.revisions"),
        t("landing.help.services.customDesign.features.guidance"),
      ],
    },
    {
      icon: <Truck className="w-8 h-8" />,
      title: t("landing.help.services.delivery.title"),
      description: t("landing.help.services.delivery.description"),
      benefits: [
        t("landing.help.services.delivery.features.whiteGlove"),
        t("landing.help.services.delivery.features.scheduled"),
        t("landing.help.services.delivery.features.protection"),
      ],
    },
    {
      icon: <Wrench className="w-8 h-8" />,
      title: t("landing.help.services.assembly.title"),
      description: t("landing.help.services.assembly.description"),
      benefits: [
        t("landing.help.services.assembly.features.installation"),
        t("landing.help.services.assembly.features.toolFree"),
        t("landing.help.services.assembly.features.guarantee"),
      ],
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: t("landing.help.services.consultation.title"),
      description: t("landing.help.services.consultation.description"),
      benefits: [
        t("landing.help.services.consultation.features.support"),
        t("landing.help.services.consultation.features.expertise"),
        t("landing.help.services.consultation.features.guidance"),
      ],
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: t("landing.help.services.warranty.title"),
      description: t("landing.help.services.warranty.description"),
      benefits: [
        t("landing.help.services.warranty.features.coverage"),
        t("landing.help.services.warranty.features.maintenance"),
        t("landing.help.services.warranty.features.claims"),
      ],
    },
    {
      icon: <Star className="w-8 h-8" />,
      title: t("landing.help.services.quality.title"),
      description: t("landing.help.services.quality.description"),
      benefits: [
        t("landing.help.services.quality.features.certified"),
        t("landing.help.services.quality.features.inspection"),
        t("landing.help.services.quality.features.testing"),
      ],
    },
  ]

  const processSteps = [
    {
      number: "01",
      title: t("landing.help.workflow.step1.title"),
      description: t("landing.help.workflow.step1.description"),
      icon: <Palette className="w-6 h-6" />,
    },
    {
      number: "02",
      title: t("landing.help.workflow.step2.title"),
      description: t("landing.help.workflow.step2.description"),
      icon: <CheckCircle className="w-6 h-6" />,
    },
    {
      number: "03",
      title: t("landing.help.workflow.step3.title"),
      description: t("landing.help.workflow.step3.description"),
      icon: <Package className="w-6 h-6" />,
    },
    {
      number: "04",
      title: t("landing.help.workflow.step4.title"),
      description: t("landing.help.workflow.step4.description"),
      icon: <Star className="w-6 h-6" />,
    },
  ]

  const faqItems = [
    {
      question: t("landing.faq.questions.experience"),
      answer: t("landing.faq.answers.experience"),
    },
    {
      question: t("landing.faq.questions.materials"),
      answer: t("landing.faq.answers.materials"),
    },
    {
      question: t("landing.faq.questions.delivery"),
      answer: t("landing.faq.answers.delivery"),
    },
    {
      question: t("landing.faq.questions.measurements"),
      answer: t("landing.faq.answers.measurements"),
    },
    {
      question: t("landing.faq.questions.preview"),
      answer: t("landing.faq.answers.preview"),
    },
    {
      question: t("landing.faq.questions.customization"),
      answer: t("landing.faq.answers.customization"),
    },
    {
      question: t("landing.faq.questions.pricing"),
      answer: t("landing.faq.answers.pricing"),
    },
  ]

  return (
    <div className="min-h-screen bg-background">
      <section className="relative bg-gradient-to-br from-primary/5 to-accent/5 py-20 overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fillRule='evenodd'%3E%3Cg fill='%23000000' fillOpacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
              backgroundSize: "60px 60px",
            }}
          />
        </div>
        <div className="container max-w-6xl relative z-10">
          <div className="text-center space-y-6">
            <h1 className="text-5xl md:text-6xl font-bold text-balance">
              {t("landing.help.title")}
              <span className="text-primary block">{t("brand")}</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              {t("landing.help.subtitle")}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
              <Button asChild size="lg" className="bg-primary hover:bg-primary/90 text-lg px-8 py-6">
                <Link href="/builder">{t("landing.hero.startDesigning")}</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="text-lg px-8 py-6 bg-transparent">
                <Link href="#contact">{t("landing.help.contact.cta")}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-background">
        <div className="container max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">{t("landing.help.services.title")}</h2>
            <p className="text-xl text-muted-foreground">Od oblikovanja do dostave, z vami smo na vsakem koraku</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {services.map((service, index) => (
              <Card key={index} className="group hover:shadow-xl transition-all duration-300 border-0 shadow-md">
                <CardHeader className="text-center pb-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary/20 transition-colors">
                    <div className="text-primary">{service.icon}</div>
                  </div>
                  <CardTitle className="text-xl">{service.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-center space-y-4">
                  <p className="text-muted-foreground">{service.description}</p>
                  <ul className="space-y-2">
                    {service.benefits.map((benefit, i) => (
                      <li key={i} className="flex items-center justify-center gap-2 text-sm">
                        <CheckCircle className="w-4 h-4 text-primary" />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-muted/30">
        <div className="container max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">{t("landing.help.workflow.title")}</h2>
            <p className="text-xl text-muted-foreground">Vaše potovanje od oblikovanja do dostave</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {processSteps.map((step, index) => (
              <div key={index} className="relative">
                <div className="text-center space-y-4">
                  <div className="relative">
                    <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto text-white font-bold text-lg">
                      {step.number}
                    </div>
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-accent rounded-full flex items-center justify-center">
                      {step.icon}
                    </div>
                  </div>
                  <h3 className="text-xl font-semibold">{step.title}</h3>
                  <p className="text-muted-foreground">{step.description}</p>
                </div>
                {index < processSteps.length - 1 && (
                  <div className="hidden lg:block absolute top-10 -right-4 w-8 h-0.5 bg-primary/30" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-background">
        <div className="container max-w-4xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">{t("landing.faq.title")}</h2>
            <p className="text-xl text-muted-foreground">Pridobite odgovore na pogosta vprašanja o naših storitvah</p>
          </div>
          <Accordion type="single" collapsible className="space-y-4">
            {faqItems.map((item, index) => (
              <AccordionItem key={index} value={`item-${index}`} className="border rounded-lg px-6">
                <AccordionTrigger className="text-left hover:no-underline py-6">
                  <span className="font-semibold">{item.question}</span>
                </AccordionTrigger>
                <AccordionContent className="pb-6 text-muted-foreground leading-relaxed">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section id="contact" className="py-20 bg-primary/5">
        <div className="container max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">{t("landing.help.contact.title")}</h2>
            <p className="text-xl text-muted-foreground">{t("landing.help.contact.subtitle")}</p>
          </div>
          <div className="flex justify-center">
            <Card className="text-center p-12 hover:shadow-lg transition-shadow max-w-md w-full">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-8">
                <Mail className="w-10 h-10 text-primary" />
              </div>
              <h3 className="text-2xl font-semibold mb-6">{t("landing.help.contact.email")}</h3>
              <p className="text-xl font-medium text-primary mb-4">{t("landing.help.contact.emailAddress")}</p>
              <p className="text-muted-foreground mb-6">{t("landing.help.contact.emailResponse")}</p>
              <Button variant="outline" size="lg" className="px-8 bg-transparent">
                <a href="mailto:info@mojmizar.si">{t("landing.help.contact.sendEmail")}</a>
              </Button>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-20 bg-background">
        <div className="container max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">{t("landing.help.guarantees.title")}</h2>
            <p className="text-xl text-muted-foreground">{t("landing.help.guarantees.subtitle")}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="p-8 text-center">
              <Shield className="w-12 h-12 text-primary mx-auto mb-6" />
              <h3 className="text-xl font-semibold mb-4">{t("landing.help.guarantees.warranty.title")}</h3>
              <p className="text-muted-foreground">{t("landing.help.guarantees.warranty.description")}</p>
            </Card>

            <Card className="p-8 text-center">
              <CheckCircle className="w-12 h-12 text-primary mx-auto mb-6" />
              <h3 className="text-xl font-semibold mb-4">{t("landing.help.guarantees.quality.title")}</h3>
              <p className="text-muted-foreground">{t("landing.help.guarantees.quality.description")}</p>
            </Card>

            <Card className="p-8 text-center">
              <ArrowRight className="w-12 h-12 text-primary mx-auto mb-6" />
              <h3 className="text-xl font-semibold mb-4">{t("landing.help.guarantees.returns.title")}</h3>
              <p className="text-muted-foreground">{t("landing.help.guarantees.returns.description")}</p>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-20 bg-gradient-to-r from-primary to-primary/80 text-white">
        <div className="container max-w-4xl text-center">
          <h2 className="text-4xl font-bold mb-6">{t("landing.finalCta.title")}</h2>
          <p className="text-xl mb-8 opacity-90">{t("landing.finalCta.subtitle")}</p>
          <div className="flex justify-center">
            <Button asChild size="lg" variant="secondary" className="text-lg px-8 py-6">
              <Link href="/builder">{t("landing.finalCta.launchConfigurator")}</Link>
            </Button>
          </div>
          <div className="mt-8 flex items-center justify-center gap-2 text-sm opacity-75">
            <CheckCircle className="w-4 h-4" />
            <span>{t("landing.finalCta.guarantee")}</span>
          </div>
        </div>
      </section>
    </div>
  )
}

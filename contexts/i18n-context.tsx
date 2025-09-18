"use client"

import type React from "react"
import { createContext, useContext, useEffect, useMemo, useState } from "react"

type Locale = "en" | "sl"

type Messages = Record<string, any>

const dictionaries: Record<Locale, Messages> = {
  en: {
    brand: "MojMizar",
    banner: {
      bespokeFurniture: "Bespoke Furniture",
      sustainableMaterials: "Sustainable Materials",
      freeDelivery: "Free Delivery",
    },
    nav: {
      shop: "Shop",
      design: "Design",
      orderPlates: "Plates",
      help: "Help",
      shopForFurniture: "Shop for Furniture",
      designYourOwn: "Design Your Own",
      orderPlatesMenu: "Order Plates",
      servicesHelp: "Services & Help",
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
    landing: {
      hero: {
        title: "Design Furniture Your Way — In 3D.",
        subtitle: "Customize, preview, and get it delivered to your door.",
        startDesigning: "Start Designing",
        exploreDesigns: "Explore Templates",
      },
      problem: {
        title: "Custom Furniture is complicated… Until Now.",
        cantFind: "Can't find the perfect size?",
        hateMeasuring: "Hate measuring and sketching by hand?",
        expensiveQuotes: "Tired of expensive quotes for small changes?",
        solution:
          "With our visual configurator, you get instant design freedom — and exactly what you imagined, delivered.",
      },
      howItWorks: {
        title: "How It Works",
        design: {
          title: "Design in 3D",
          description: "Pick a base, tweak sizes, add modules.",
        },
        preview: {
          title: "See It Live",
          description: "Preview your design in real-time from all angles.",
        },
        order: {
          title: "Order + Receive",
          description: "Get your panels cut precisely and delivered to you.",
        },
        tryNow: "Try it Now",
      },
      configurator: {
        title: "Start From a Template or Build From Scratch",
        subtitle: "100% Adjustable. Live 3D Preview. No CAD Skills Needed.",
        templates: {
          tvUnit: "TV Unit",
          cabinet: "Cabinet",
          workDesk: "Work Desk",
          closet: "Closet",
          customize: "Customize",
        },
      },
      trust: {
        title: "Trusted by DIYers, Designers & Workshops",
        rating: "4.9/5",
        ratingDesc: "from 1,200+ custom projects",
        accuracy: "100%",
        accuracyDesc: "panel size accuracy",
        delivery: "Delivered",
        deliveryDesc: "across all regions",
      },
      showcase: {
        title: "Where Ideas Become Furniture",
        categories: {
          kitchen: "Kitchen",
          bathroom: "Bathroom",
          storage: "Storage",
          livingRoom: "Living Room",
          bedroom: "Bedroom",
          office: "Office",
        },
        projects: {
          modernKitchenIsland: "Modern Kitchen Island",
          bathroomSetup: "Bathroom Setup",
          walkInCloset: "Walk-in Closet",
          entertainmentCenter: "Entertainment Center",
          bedroom: "Bedroom",
          studyDesk: "Study Desk",
        },
      },
      panels: {
        title: "Just Need Panels? We've Got You Covered.",
        subtitle: "Upload your design or enter panel dimensions. We'll cut and ship with precision.",
        orderPanels: "Order Cut Panels",
      },
      faq: {
        title: "Frequently Asked Questions",
        questions: {
          experience: "Can I design without any experience?",
          delivery: "Do you deliver everywhere?",
          materials: "What materials do you offer?",
          measurements: "What if my measurements are off?",
          preview: "Can I preview my design before paying?",
          customization: "Can I customize existing designs?",
          pricing: "How is pricing calculated?",
        },
        answers: {
          experience:
            "Our intuitive 3D configurator is designed for everyone. No CAD skills or design experience needed.",
          delivery:
            "We deliver across all major regions. Shipping costs and times vary by location - check at checkout for details.",
          materials:
            "We offer premium woods from sustainable European forestry, plus various finishes and hardware options.",
          measurements:
            "Our 99.8% accuracy rate speaks for itself, but if there's an issue, we'll work with you to make it right.",
          preview: "Yes! Our live 3D preview lets you see your furniture from all angles before you place your order.",
          customization:
            "Every design can be modified - dimensions, materials, colors, and configurations are all adjustable.",
          pricing:
            "Pricing is based on materials, dimensions, complexity, and any additional services like delivery and assembly.",
        },
      },
      finalCta: {
        title: "Start Creating Your Custom Furniture Today",
        subtitle: "Join thousands of satisfied customers who've brought their furniture dreams to life.",
        launchConfigurator: "Launch Configurator",
        orderPanelsOnly: "Order Panels Only",
        guarantee: "Precision Guarantee",
      },
      help: {
        title: "Help & Support",
        subtitle: "Everything you need to know about our custom furniture service",
        services: {
          title: "Our Services",
          customDesign: {
            title: "Custom Furniture Design",
            description: "Tailored to your space, style & needs. Digital mockups + adjustments.",
            features: {
              visualization: "3D visualization",
              revisions: "Unlimited revisions",
              guidance: "Expert guidance",
            },
          },
          delivery: {
            title: "Professional Delivery",
            description: "Delivered safely to your door, free in certain zones.",
            features: {
              whiteGlove: "White glove service",
              scheduled: "Scheduled delivery",
              protection: "Damage protection",
            },
          },
          assembly: {
            title: "Assembly Service",
            description: "In home assembly, so you don't have to lift a hammer.",
            features: {
              installation: "Professional installation",
              toolFree: "Tool-free for you",
              guarantee: "Quality guarantee",
            },
          },
          consultation: {
            title: "Design Consultation",
            description: "Speak with a designer to refine materials, colors, shape.",
            features: {
              support: "One-on-one support",
              expertise: "Material expertise",
              guidance: "Style guidance",
            },
          },
          warranty: {
            title: "Warranty & Aftercare",
            description: "5 year warranty, easy returns, and maintenance tips.",
            features: {
              coverage: "5-year coverage",
              maintenance: "Maintenance support",
              claims: "Easy claims process",
            },
          },
          quality: {
            title: "Material Quality",
            description: "Premium materials with rigorous quality standards and certifications.",
            features: {
              certified: "FSC-certified wood",
              inspection: "Quality inspections",
              testing: "Durability testing",
            },
          },
        },
        workflow: {
          title: "How It Works",
          step1: {
            title: "Design or Choose",
            description: "Use the 3D builder or pick from existing designs",
          },
          step2: {
            title: "Review & Confirm",
            description: "Mockup, pick materials, finalize size",
          },
          step3: {
            title: "Build & Delivery",
            description: "Sustainable materials, expert craftsmanship; delivered & assembled",
          },
          step4: {
            title: "Enjoy & Support",
            description: "Post delivery care, warranty, returns if needed",
          },
        },
        guarantees: {
          title: "Our Commitment to You",
          subtitle: "Quality guarantees and transparent policies",
          warranty: {
            title: "5-Year Warranty",
            description:
              "Comprehensive coverage for manufacturing defects and structural issues. We stand behind our craftsmanship.",
          },
          quality: {
            title: "Quality Standards",
            description: "FSC-certified materials, expert craftsmanship and rigorous quality control at every step.",
          },
          returns: {
            title: "Return Policy",
            description:
              "30-day returns for standard items. Custom pieces supported by our satisfaction guarantee process.",
          },
        },
        contact: {
          title: "Still Need Help?",
          subtitle: "Our support team is here to assist you with any questions.",
          phone: "Phone Support",
          phoneNumber: "+386 1 234 5678",
          phoneHours: "Mon-Fri 9AM-6PM CET",
          email: "Email Support",
          emailAddress: "info@mojmizar.si",
          emailResponse: "Response within 24 hours",
          sendEmail: "Send Email",
          cta: "Get Expert Help",
        },
      },
    },
    sl: {
      brand: "MojMizar",
      banner: {
        bespokeFurniture: "Pohištvo po meri",
        sustainableMaterials: "Trajnostni materiali",
        freeDelivery: "Brezplačna dostava",
      },
      nav: {
        shop: "Trgovina",
        design: "Oblikuj",
        orderPlates: "Plošče",
        help: "Pomoč",
        shopForFurniture: "Nakupuj pohištvo",
        designYourOwn: "Oblikuj svoje",
        orderPlatesMenu: "Naroči plošče",
        servicesHelp: "Storitve in pomoč",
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
      landing: {
        hero: {
          title: "Oblikuj pohištvo po svoje — v 3D.",
          subtitle: "Prilagodi, predoglej in dostavimo ti na dom.",
          startDesigning: "Začni z oblikovanjem",
          exploreDesigns: "Razišči predloge",
        },
        problem: {
          title: "Pohištvo po meri je zapleteno... do zdaj.",
          cantFind: "Ne najdeš popolne velikosti?",
          hateMeasuring: "Sovražiš merjenje in skiciranje na roke?",
          expensiveQuotes: "Naveličan dragih ponudb za majhne spremembe?",
          solution:
            "Z našim vizualnim konfiguratorjem dobiš takojšnjo svobodo oblikovanja — in točno to, kar si si zamislil, dostavljeno.",
        },
        howItWorks: {
          title: "Kako deluje",
          design: {
            title: "Oblikuj v 3D",
            description: "Izberi osnovo, prilagodi velikosti, dodaj module.",
          },
          preview: {
            title: "Poglej v živo",
            description: "Predoglej svoj dizajn v realnem času iz vseh kotov.",
          },
          order: {
            title: "Naroči + Prejmi",
            description: "Plošče ti natančno razrežemo in dostavimo.",
          },
          tryNow: "Preizkusi zdaj",
        },
        configurator: {
          title: "Začni s predlogo ali gradi od začetka",
          subtitle: "100% prilagodljivo. 3D predogled v živo. Brez CAD znanja.",
          templates: {
            tvUnit: "TV omarica",
            cabinet: "Omara",
            workDesk: "Delovna miza",
            closet: "Garderobna omara",
            customize: "Prilagodi",
          },
        },
        trust: {
          title: "Zaupajo nam mojstri, oblikovalci in delavnice",
          rating: "4,9/5",
          ratingDesc: "iz več kot 1.200 projektov po meri",
          accuracy: "100%",
          accuracyDesc: "natančnost velikosti plošč",
          delivery: "Dostavljamo",
          deliveryDesc: "po vseh regijah",
        },
        showcase: {
          title: "Kjer ideje postanejo pohištvo",
          categories: {
            kitchen: "Kuhinja",
            bathroom: "Kopalnica",
            storage: "Shramba",
            livingRoom: "Dnevna soba",
            bedroom: "Spalnica",
            office: "Pisarna",
          },
          projects: {
            modernKitchenIsland: "Moderna kuhinjska otoka",
            bathroomSetup: "Kopalniška oprema",
            walkInCloset: "Garderobna soba",
            entertainmentCenter: "Zabavni center",
            bedroom: "Spalnica",
            studyDesk: "Študijska miza",
          },
        },
        panels: {
          title: "Potrebuješ samo plošče? Poskrbeli bomo.",
          subtitle: "Naloži svoj dizajn ali vnesi dimenzije plošč. Razrežemo in pošljemo z natančnostjo.",
          orderPanels: "Naroči razrezane plošče",
        },
        faq: {
          title: "Pogosto zastavljena vprašanja",
          questions: {
            experience: "Lahko oblikujem brez izkušenj?",
            delivery: "Dostavljate povsod?",
            materials: "Katere materiale ponujate?",
            measurements: "Kaj če so moje mere napačne?",
            preview: "Lahko predogledam svoj dizajn pred plačilom?",
            customization: "Ali lahko prilagodim obstoječe dizajne?",
            pricing: "Kako se izračunava cena?",
          },
          answers: {
            experience: "Naš intuitivni 3D konfigurator je namenjen vsem. Brez CAD znanja ali oblikovalskih izkušenj.",
            delivery:
              "Dostavljamo po vseh glavnih regijah. Stroški in časi dostave se razlikujejo glede na lokacijo - preveri ob nakupu.",
            materials:
              "Ponujamo kakovostne lese iz trajnostnega evropskega gozdarstva ter različne zaključke in okovje.",
            measurements: "Naša 99,8% natančnost govori sama zase, če pa je težava, bomo z vami rešili problem.",
            preview: "Da! Naš 3D predogled v živo ti omogoča ogled pohištva iz vseh kotov pred naročilom.",
            customization:
              "Seveda! Vsak dizajn se lahko spremeni - dimenzije, materiali, barve in konfiguracije so vse prilagodljive.",
            pricing:
              "Cena temelji na materialih, dimenzijah, kompleksnosti in dodatnih storitvah, kot sta dostava in montaža.",
          },
        },
        finalCta: {
          title: "Začni ustvarjati svoje pohištvo po meri danes",
          subtitle: "Pridruži se tisočem zadovoljnih strank, ki so uresničile svoje pohištvene sanje.",
          launchConfigurator: "Zaženi konfigurator",
          orderPanelsOnly: "Naroči samo plošče",
          guarantee: "Garancija natančnosti",
        },
        help: {
          title: "Pomoč in podpora",
          subtitle: "Vse, kar morate vedeti o naši storitvi pohištva po meri",
          services: {
            title: "Naše storitve",
            customDesign: {
              title: "Oblikovanje pohištva po meri",
              description: "Prilagojeno vašemu prostoru, slogu in potrebam. Digitalni modeli + prilagoditve.",
              features: {
                visualization: "3D vizualizacija",
                revisions: "Neomejene revizije",
                guidance: "Strokovno vodenje",
              },
            },
            delivery: {
              title: "Profesionalna dostava",
              description: "Varno dostavljeno na vaš dom, brezplačno v določenih conah.",
              features: {
                whiteGlove: "Bela rokavica storitev",
                scheduled: "Načrtovana dostava",
                protection: "Zaščita pred poškodbami",
              },
            },
            assembly: {
              title: "Storitev montaže",
              description: "Montaža na domu, tako da vam ni treba dvigniti kladiva.",
              features: {
                installation: "Profesionalna namestitev",
                toolFree: "Brez orodja za vas",
                guarantee: "Garancija kakovosti",
              },
            },
            consultation: {
              title: "Oblikovalsko svetovanje",
              description: "Pogovorite se z oblikovalcem za izboljšanje materialov, barv, oblike.",
              features: {
                support: "Individualna podpora",
                expertise: "Strokovnost materialov",
                guidance: "Slogovno vodenje",
              },
            },
            warranty: {
              title: "Garancija in poprodajna oskrba",
              description: "5-letna garancija, enostavni povračila in nasveti za vzdrževanje.",
              features: {
                coverage: "5-letno pokritje",
                maintenance: "Podpora za vzdrževanje",
                claims: "Enostaven postopek reklamacij",
              },
            },
            quality: {
              title: "Kakovost materialov",
              description: "Vrhunski materiali z rigoroznimi standardi kakovosti in certifikati.",
              features: {
                certified: "FSC-certificiran les",
                inspection: "Pregledi kakovosti",
                testing: "Testiranje vzdržljivosti",
              },
            },
          },
          workflow: {
            title: "Kako deluje",
            step1: {
              title: "Oblikuj ali izberi",
              description: "Uporabi 3D gradnik ali izberi iz obstoječih dizajnov",
            },
            step2: {
              title: "Preglej in potrdi",
              description: "Model, izberi materiale, dokončaj velikost",
            },
            step3: {
              title: "Izdelava in dostava",
              description: "Trajnostni materiali, strokovno obrtništvo; dostavljeno in sestavljeno",
            },
            step4: {
              title: "Uživaj in podpora",
              description: "Oskrba po dostavi, garancija, vračila po potrebi",
            },
          },
          guarantees: {
            title: "Naša Zaveza do Vas",
            subtitle: "Garancije kakovosti in transparentne politike",
            warranty: {
              title: "5-Letna Garancija",
              description: "Celovito kritje za proizvodne napake in strukturne težave. Stojimo za našim obrtništvom.",
            },
            quality: {
              title: "Standardi Kakovosti",
              description:
                "FSC-certificirani materiali, strokovno obrtništvo in rigorozen nadzor kakovosti na vsakem koraku.",
            },
            returns: {
              title: "Politika Vračil",
              description:
                "30-dnevna vračila za standardne izdelke. Kosi po meri podprti z našim postopkom garancije zadovoljstva.",
            },
          },
          contact: {
            title: "Še vedno potrebujete pomoč?",
            subtitle: "Naša ekipa za podporo je tu, da vam pomaga pri vseh vprašanjih.",
            phone: "Telefonska podpora",
            phoneNumber: "+386 1 234 5678",
            phoneHours: "Pon-Pet 9:00-18:00 CET",
            email: "E-poštna podpora",
            emailAddress: "info@mojmizar.si",
            emailResponse: "Odgovor v 24 urah",
            sendEmail: "Pošlji E-pošto",
            cta: "Pridobi strokovno pomoč",
          },
        },
      },
    },
    footer: {
      tagline: "Custom furniture, made to fit your life.",
      navigation: {
        home: "Home",
        buildFurniture: "Build Your Furniture",
        orderPlates: "Order Plates",
        serviceHelp: "Service & Help",
      },
      contact: {
        email: "info@mojmizar.si",
      },
      social: {
        followUs: "Follow Us",
        facebook: "Facebook",
        instagram: "Instagram",
      },
      legal: {
        termsConditions: "Terms and Conditions",
        termsOfUse: "Terms of Use",
        copyright: "© 2025 mojmizar.si. All rights reserved.",
      },
    },
  },
  sl: {
    brand: "MojMizar",
    banner: {
      bespokeFurniture: "Pohištvo po meri",
      sustainableMaterials: "Trajnostni materiali",
      freeDelivery: "Brezplačna dostava",
    },
    nav: {
      shop: "Trgovina",
      design: "Oblikuj",
      orderPlates: "Plošče",
      help: "Pomoč",
      shopForFurniture: "Nakupuj pohištvo",
      designYourOwn: "Oblikuj svoje",
      orderPlatesMenu: "Naroči plošče",
      servicesHelp: "Storitve in pomoč",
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
    landing: {
      hero: {
        title: "Oblikuj pohištvo po svoje — v 3D.",
        subtitle: "Prilagodi, predoglej in dostavimo ti na dom.",
        startDesigning: "Začni z oblikovanjem",
        exploreDesigns: "Razišči predloge",
      },
      problem: {
        title: "Pohištvo po meri je zapleteno... do zdaj.",
        cantFind: "Ne najdeš popolne velikosti?",
        hateMeasuring: "Sovražiš merjenje in skiciranje na roke?",
        expensiveQuotes: "Naveličan dragih ponudb za majhne spremembe?",
        solution:
          "Z našim vizualnim konfiguratorjem dobiš takojšnjo svobodo oblikovanja — in točno to, kar si si zamislil, dostavljeno.",
      },
      howItWorks: {
        title: "Kako deluje",
        design: {
          title: "Oblikuj v 3D",
          description: "Izberi osnovo, prilagodi velikosti, dodaj module.",
        },
        preview: {
          title: "Poglej v živo",
          description: "Predoglej svoj dizajn v realnem času iz vseh kotov.",
        },
        order: {
          title: "Naroči + Prejmi",
          description: "Plošče ti natančno razrežemo in dostavimo.",
        },
        tryNow: "Preizkusi zdaj",
      },
      configurator: {
        title: "Začni s predlogo ali gradi od začetka",
        subtitle: "100% prilagodljivo. 3D predogled v živo. Brez CAD znanja.",
        templates: {
          tvUnit: "TV omarica",
          cabinet: "Omara",
          workDesk: "Delovna miza",
          closet: "Garderobna omara",
          customize: "Prilagodi",
        },
      },
      trust: {
        title: "Zaupajo nam mojstri, oblikovalci in delavnice",
        rating: "4,9/5",
        ratingDesc: "iz več kot 1.200 projektov po meri",
        accuracy: "100%",
        accuracyDesc: "natančnost velikosti plošč",
        delivery: "Dostavljamo",
        deliveryDesc: "po vseh regijah",
      },
      showcase: {
        title: "Kjer ideje postanejo pohištvo",
        categories: {
          kitchen: "Kuhinja",
          bathroom: "Kopalnica",
          storage: "Shramba",
          livingRoom: "Dnevna soba",
          bedroom: "Spalnica",
          office: "Pisarna",
        },
        projects: {
          modernKitchenIsland: "Moderna kuhinjska otoka",
          bathroomSetup: "Kopalniška oprema",
          walkInCloset: "Garderobna soba",
          entertainmentCenter: "Zabavni center",
          bedroom: "Spalnica",
          studyDesk: "Študijska miza",
        },
      },
      panels: {
        title: "Potrebuješ samo plošče? Poskrbeli bomo.",
        subtitle: "Naloži svoj dizajn ali vnesi dimenzije plošč. Razrežemo in pošljemo z natančnostjo.",
        orderPanels: "Naroči razrezane plošče",
      },
      faq: {
        title: "Pogosto zastavljena vprašanja",
        questions: {
          experience: "Lahko oblikujem brez izkušenj?",
          delivery: "Dostavljate povsod?",
          materials: "Katere materiale ponujate?",
          measurements: "Kaj če so moje mere napačne?",
          preview: "Lahko predogledam svoj dizajn pred plačilom?",
          customization: "Ali lahko prilagodim obstoječe dizajne?",
          pricing: "Kako se izračunava cena?",
        },
        answers: {
          experience: "Naš intuitivni 3D konfigurator je namenjen vsem. Brez CAD znanja ali oblikovalskih izkušenj.",
          delivery:
            "Dostavljamo po vseh glavnih regijah. Stroški in časi dostave se razlikujejo glede na lokacijo - preveri ob nakupu.",
          materials: "Ponujamo kakovostne lese iz trajnostnega evropskega gozdarstva ter različne zaključke in okovje.",
          measurements: "Naša 99,8% natančnost govori sama zase, če pa je težava, bomo z vami rešili problem.",
          preview: "Da! Naš 3D predogled v živo ti omogoča ogled pohištva iz vseh kotov pred naročilom.",
          customization:
            "Seveda! Vsak dizajn se lahko spremeni - dimenzije, materiali, barve in konfiguracije so vse prilagodljive.",
          pricing:
            "Cena temelji na materialih, dimenzijah, kompleksnosti in dodatnih storitvah, kot sta dostava in montaža.",
        },
      },
      finalCta: {
        title: "Začni ustvarjati svoje pohištvo po meri danes",
        subtitle: "Pridruži se tisočem zadovoljnih strank, ki so uresničile svoje pohištvene sanje.",
        launchConfigurator: "Zaženi konfigurator",
        orderPanelsOnly: "Naroči samo plošče",
        guarantee: "Garancija natančnosti",
      },
      help: {
        title: "Pomoč in podpora",
        subtitle: "Vse, kar morate vedeti o naši storitvi pohištva po meri",
        services: {
          title: "Naše storitve",
          customDesign: {
            title: "Oblikovanje pohištva po meri",
            description: "Prilagojeno vašemu prostoru, slogu in potrebam. Digitalni modeli + prilagoditve.",
            features: {
              visualization: "3D vizualizacija",
              revisions: "Neomejene revizije",
              guidance: "Strokovno vodenje",
            },
          },
          delivery: {
            title: "Profesionalna dostava",
            description: "Varno dostavljeno na vaš dom, brezplačno v določenih conah.",
            features: {
              whiteGlove: "Bela rokavica storitev",
              scheduled: "Načrtovana dostava",
              protection: "Zaščita pred poškodbami",
            },
          },
          assembly: {
            title: "Storitev montaže",
            description: "Montaža na domu, tako da vam ni treba dvigniti kladiva.",
            features: {
              installation: "Profesionalna namestitev",
              toolFree: "Brez orodja za vas",
              guarantee: "Garancija kakovosti",
            },
          },
          consultation: {
            title: "Oblikovalsko svetovanje",
            description: "Pogovorite se z oblikovalcem za izboljšanje materialov, barv, oblike.",
            features: {
              support: "Individualna podpora",
              expertise: "Strokovnost materialov",
              guidance: "Slogovno vodenje",
            },
          },
          warranty: {
            title: "Garancija in poprodajna oskrba",
            description: "5-letna garancija, enostavni povračila in nasveti za vzdrževanje.",
            features: {
              coverage: "5-letno pokritje",
              maintenance: "Podpora za vzdrževanje",
              claims: "Enostaven postopek reklamacij",
            },
          },
          quality: {
            title: "Kakovost materialov",
            description: "Vrhunski materiali z rigoroznimi standardi kakovosti in certifikati.",
            features: {
              certified: "FSC-certificiran les",
              inspection: "Pregledi kakovosti",
              testing: "Testiranje vzdržljivosti",
            },
          },
        },
        workflow: {
          title: "Kako deluje",
          step1: {
            title: "Oblikuj ali izberi",
            description: "Uporabi 3D gradnik ali izberi iz obstoječih dizajnov",
          },
          step2: {
            title: "Preglej in potrdi",
            description: "Model, izberi materiale, dokončaj velikost",
          },
          step3: {
            title: "Izdelava in dostava",
            description: "Trajnostni materiali, strokovno obrtništvo; dostavljeno in sestavljeno",
          },
          step4: {
            title: "Uživaj in podpora",
            description: "Oskrba po dostavi, garancija, vračila po potrebi",
          },
        },
        guarantees: {
          title: "Naša Zaveza do Vas",
          subtitle: "Garancije kakovosti in transparentne politike",
          warranty: {
            title: "5-Letna Garancija",
            description: "Celovito kritje za proizvodne napake in strukturne težave. Stojimo za našim obrtništvom.",
          },
          quality: {
            title: "Standardi Kakovosti",
            description:
              "FSC-certificirani materiali, strokovno obrtništvo in rigorozen nadzor kakovosti na vsakem koraku.",
          },
          returns: {
            title: "Politika Vračil",
            description:
              "30-dnevna vračila za standardne izdelke. Kosi po meri podprti z našim postopkom garancije zadovoljstva.",
          },
        },
        contact: {
          title: "Še vedno potrebujete pomoč?",
          subtitle: "Naša ekipa za podporo je tu, da vam pomaga pri vseh vprašanjih.",
          phone: "Telefonska podpora",
          phoneNumber: "+386 1 234 5678",
          phoneHours: "Pon-Pet 9:00-18:00 CET",
          email: "E-poštna podpora",
          emailAddress: "info@mojmizar.si",
          emailResponse: "Odgovor v 24 urah",
          sendEmail: "Pošlji E-pošto",
          cta: "Pridobi strokovno pomoč",
        },
      },
    },
    footer: {
      tagline: "Pohištvo po meri, narejeno za vaše življenje.",
      navigation: {
        home: "Domov",
        buildFurniture: "Sestavite pohištvo",
        orderPlates: "Naročite plošče",
        serviceHelp: "Storitve in pomoč",
      },
      contact: {
        email: "info@mojmizar.si",
      },
      social: {
        followUs: "Sledite nam",
        facebook: "Facebook",
        instagram: "Instagram",
      },
      legal: {
        termsConditions: "Pogoji in določila",
        termsOfUse: "Pogoji uporabe",
        copyright: "© 2025 mojmizar.si. Vse pravice pridržane.",
      },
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

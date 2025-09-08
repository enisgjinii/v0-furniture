"use client"

import { Suspense, useEffect, useState } from "react"
import HybridFurnitureBuilder from "@/components/hybrid-furniture-builder"
import { Loader2 } from "lucide-react"
import { useSearchParams, usePathname } from "next/navigation"
import { getConfigurationById } from "@/utils/supabase-client"
import { toast } from "@/components/ui/use-toast"

interface TemplateData {
  type: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  material: string
  materialColor: string
  configuration: any
  id?: string
}

export default function BuilderPage() {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const [templateData, setTemplateData] = useState<TemplateData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Add CSS to hide navbar and footer for builder page and ensure fullscreen
  useEffect(() => {
    if (pathname === "/builder") {
      const style = document.createElement("style")
      style.id = "builder-fullscreen-styles"
      style.textContent = `
        .builder-hide { 
          display: none !important; 
        }
        .builder-full-height { 
          height: 100vh !important; 
          min-height: unset !important; 
        }
        body { 
          overflow: hidden; 
          margin: 0;
          padding: 0;
        }
        html {
          overflow: hidden;
        }
        /* Ensure the builder takes full screen */
        #__next {
          height: 100vh;
        }
        /* Hide any potential scrollbars */
        ::-webkit-scrollbar {
          width: 0px;
          background: transparent;
        }
      `
      document.head.appendChild(style)

      return () => {
        const existingStyle = document.getElementById("builder-fullscreen-styles")
        if (existingStyle) {
          document.head.removeChild(existingStyle)
        }
        document.body.style.overflow = ""
        document.documentElement.style.overflow = ""
      }
    }
  }, [pathname])

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true)

        const configId = searchParams.get("config")
        if (configId) {
          const configData = await getConfigurationById(configId)

          if (configData) {
            console.log("Loaded configuration:", configData)

            const template: TemplateData = {
              id: configData.id,
              type: configData.furniture_type || "closet",
              dimensions: configData.dimensions || {
                width: 100,
                height: 200,
                depth: 50,
              },
              material: configData.materials?.material || "premium-decor",
              materialColor: configData.materials?.materialColor || "#FFFFFF",
              configuration: {
                ...configData.configuration,
                backPanelConfig: configData.configuration?.backPanelConfig || {
                  inset: false,
                  thickness: 8,
                  noOffset: false,
                },
                baseConfig: configData.configuration?.baseConfig || {
                  type: "standard",
                  height: 0,
                  legStyle: "round",
                  legColor: "#222222",
                  hasAdjustableFeet: false,
                },
                doorConfig: configData.configuration?.doorConfig || {
                  hasDoors: true,
                  type: "double",
                  material: configData.materials?.material || "premium-decor",
                  color: configData.materials?.materialColor || "#FFFFFF",
                  handleType: "bar",
                  handleColor: "#C0C0C0",
                  softClose: true,
                },
                drawerConfig: configData.configuration?.drawerConfig || {
                  hasDrawers: false,
                  count: 2,
                  material: configData.materials?.material || "premium-decor",
                  color: configData.materials?.materialColor || "#FFFFFF",
                  handleType: "bar",
                  handleColor: "#C0C0C0",
                  softClose: true,
                  fullExtension: false,
                },
                bevelConfig: configData.configuration?.bevelConfig || {
                  type: "none",
                  depth: 0,
                  material: configData.materials?.material || "premium-decor",
                  color: configData.materials?.materialColor || "#FFFFFF",
                },
              },
            }

            console.log("Prepared template for builder:", template)
            setTemplateData(template)
          } else {
            toast({
              title: "Configuration not found",
              description: "The requested design could not be loaded.",
              variant: "destructive",
            })
          }
        } else {
          const templateParam = searchParams.get("template")

          if (templateParam) {
            try {
              const decodedTemplate = decodeURIComponent(templateParam)
              const parsedTemplate = JSON.parse(decodedTemplate)
              setTemplateData(parsedTemplate)
            } catch (error) {
              console.error("Failed to parse template data:", error)
              toast({
                title: "Invalid template",
                description: "The template data could not be parsed.",
                variant: "destructive",
              })
            }
          }
        }
      } catch (error) {
        console.error("Error loading configuration:", error)
        toast({
          title: "Loading error",
          description: "There was a problem loading the configuration.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [searchParams])

  useEffect(() => {
    // Add class to body for fullscreen mode
    document.body.classList.add("builder-page")

    return () => {
      // Remove class when leaving the page
      document.body.classList.remove("builder-page")
    }
  }, [])

  return (
    <div className="w-screen h-screen overflow-hidden bg-gray-50">
      <Suspense
        fallback={
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2 text-gray-600">Loading furniture builder...</span>
          </div>
        }
      >
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2 text-gray-600">Loading configuration...</span>
          </div>
        ) : (
          <HybridFurnitureBuilder initialTemplate={templateData} />
        )}
      </Suspense>
    </div>
  )
}

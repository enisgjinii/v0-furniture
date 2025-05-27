"use client"

import { Suspense, useEffect, useState } from "react"
import { HybridFurnitureBuilder } from "@/components/hybrid-furniture-builder"
import { Loader2 } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { getConfigurationById } from "@/utils/supabase-client"
import { toast } from "@/components/ui/use-toast"

interface TemplateData {
  type: string;
  dimensions: {
    width: number;
    height: number;
    depth: number;
  };
  material: string;
  materialColor: string;
  configuration: any;
  id?: string; // Add ID field to track existing configurations
}

export default function BuilderPage() {
  const searchParams = useSearchParams();
  const [templateData, setTemplateData] = useState<TemplateData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        
        // Check if config ID parameter exists (for editing existing designs)
        const configId = searchParams.get('config');
        if (configId) {
          const configData = await getConfigurationById(configId);
          
          if (configData) {
            console.log("Loaded configuration:", configData);
            
            // Convert saved configuration to template format
            const template: TemplateData = {
              id: configData.id,
              type: configData.furniture_type || "closet",
              dimensions: configData.dimensions || {
                width: 100,
                height: 200,
                depth: 50
              },
              material: configData.materials?.material || "premium-decor",
              materialColor: configData.materials?.materialColor || "#FFFFFF",
              configuration: {
                ...configData.configuration,
                backPanelConfig: configData.configuration?.backPanelConfig || {
                  inset: false,
                  thickness: 8,
                  noOffset: false
                },
                baseConfig: configData.configuration?.baseConfig || {
                  type: "standard",
                  height: 0,
                  legStyle: "round",
                  legColor: "#222222",
                  hasAdjustableFeet: false
                },
                doorConfig: configData.configuration?.doorConfig || {
                  hasDoors: true,
                  type: "double",
                  material: configData.materials?.material || "premium-decor",
                  color: configData.materials?.materialColor || "#FFFFFF",
                  handleType: "bar",
                  handleColor: "#C0C0C0",
                  softClose: true
                },
                drawerConfig: configData.configuration?.drawerConfig || {
                  hasDrawers: false,
                  count: 2,
                  material: configData.materials?.material || "premium-decor",
                  color: configData.materials?.materialColor || "#FFFFFF",
                  handleType: "bar",
                  handleColor: "#C0C0C0",
                  softClose: true,
                  fullExtension: false
                }
              }
            };
            
            console.log("Prepared template for builder:", template);
            setTemplateData(template);
          } else {
            toast({
              title: "Configuration not found",
              description: "The requested design could not be loaded.",
              variant: "destructive"
            });
          }
        } else {
          // Check if template parameter exists (for pre-built templates)
          const templateParam = searchParams.get('template');
          
          if (templateParam) {
            try {
              // Decode and parse the template data
              const decodedTemplate = decodeURIComponent(templateParam);
              const parsedTemplate = JSON.parse(decodedTemplate);
              setTemplateData(parsedTemplate);
            } catch (error) {
              console.error("Failed to parse template data:", error);
              toast({
                title: "Invalid template",
                description: "The template data could not be parsed.",
                variant: "destructive"
              });
            }
          }
        }
      } catch (error) {
        console.error("Error loading configuration:", error);
        toast({
          title: "Loading error",
          description: "There was a problem loading the configuration.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    loadData();
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Suspense fallback={
        <div className="flex items-center justify-center h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Loading furniture builder...</span>
        </div>
      }>
        {isLoading ? (
          <div className="flex items-center justify-center h-screen">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">Loading configuration...</span>
          </div>
        ) : (
          <HybridFurnitureBuilder initialTemplate={templateData} />
        )}
      </Suspense>
    </div>
  )
}

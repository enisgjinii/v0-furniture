"use client"

import { Label } from "@/components/ui/label"
import Image from "next/image"
import type { BackPanelConfig } from "@/types/furniture-types"

interface BackTabProps {
  backPanelConfig: BackPanelConfig
  setBackPanelConfig: (config: BackPanelConfig) => void
  mobileCompact?: boolean
}

export const BackTab = ({ backPanelConfig, setBackPanelConfig, mobileCompact = false }: BackTabProps) => {
  // Back panel type options
  const backPanelOptions = [
    {
      id: "no-back" as const,
      title: "No Back",
      image: "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/no-back.png",
    },
    {
      id: "whole-back-covered" as const,
      title: "Whole Back Covered",
      image: "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/whole-back-covered.png",
    },
    {
      id: "inset-in-cutout" as const,
      title: "Inset in Cutout",
      image: "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/Inset-in-cutout.png",
    },
    {
      id: "inset-from-back" as const,
      title: "Inset from Back",
      image: "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/Inset-from-back.png",
    },
  ]

  const handleTypeChange = (type: "no-back" | "whole-back-covered" | "inset-in-cutout" | "inset-from-back") => {
    setBackPanelConfig({
      ...backPanelConfig,
      mountingType: type,
      enabled: type !== "no-back",
    })
  }

  const currentType = backPanelConfig.mountingType || (backPanelConfig.enabled ? "whole-back-covered" : "no-back")

  return (
    <div className="space-y-6">
      <div>
        {!mobileCompact && <Label className="text-lg font-semibold mb-4">Back Panel Type</Label>}

        {/* 2x2 Grid of selectable images */}
        <div className="grid grid-cols-2 gap-4">
          {backPanelOptions.map((option) => (
            <div
              key={option.id}
              className={`
                relative cursor-pointer rounded-lg overflow-hidden border-2 transition-all
                ${
                  currentType === option.id
                    ? "border-blue-500 ring-2 ring-blue-200"
                    : "border-gray-200 hover:border-blue-300"
                }
              `}
              onClick={() => handleTypeChange(option.id)}
            >
              <div className="aspect-square relative bg-gray-50">
                <Image
                  src={option.image || "/placeholder.svg"}
                  alt={option.title}
                  fill
                  className="object-contain p-2"
                />
              </div>
              <div
                className={`
                py-2 px-3 text-center text-sm font-medium
                ${currentType === option.id ? "bg-blue-50 text-blue-700" : "bg-gray-50 text-gray-700"}
              `}
              >
                {option.title}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

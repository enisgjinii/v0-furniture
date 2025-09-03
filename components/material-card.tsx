"use client"

import React, { useState } from 'react'
import { Check } from "lucide-react"
import { WoodTexture } from "./wood-texture"
import type { WoodMaterial } from "@/utils/wood-materials-service-simple"

interface MaterialCardProps {
  material: WoodMaterial
  isSelected: boolean
  onSelect: () => void
  size?: 'small' | 'medium' | 'large'
}

export const MaterialCard: React.FC<MaterialCardProps> = ({ 
  material, 
  isSelected, 
  onSelect, 
  size = 'medium' 
}) => {
  const [imageError, setImageError] = useState(false)
  const [imageLoading, setImageLoading] = useState(true)

  const handleImageError = () => {
    setImageError(true)
    setImageLoading(false)
  }

  const handleImageLoad = () => {
    setImageLoading(false)
    setImageError(false)
  }

  // Use texture_url first, then thumbnail_url as fallback
  const imageUrl = material.texture_url || material.thumbnail_url

  // Size configurations
  const sizeConfig = {
    small: {
      cardClass: "p-2",
      aspectClass: "aspect-[3/2]",
      titleClass: "text-xs font-medium",
      descClass: "text-xs text-gray-500",
      checkSize: "w-4 h-4",
      checkIconSize: "w-3 h-3"
    },
    medium: {
      cardClass: "p-3",
      aspectClass: "aspect-[4/3]", 
      titleClass: "text-sm font-medium",
      descClass: "text-xs text-gray-600",
      checkSize: "w-6 h-6",
      checkIconSize: "w-4 h-4"
    },
    large: {
      cardClass: "p-4",
      aspectClass: "aspect-[4/3]",
      titleClass: "text-base font-medium", 
      descClass: "text-sm text-gray-600",
      checkSize: "w-8 h-8",
      checkIconSize: "w-5 h-5"
    }
  }

  const config = sizeConfig[size]

  return (
    <div
      className={`relative border-2 rounded-lg transition-all duration-200 hover:shadow-md cursor-pointer ${config.cardClass} ${
        isSelected ? "border-blue-500 shadow-md" : "border-gray-200 hover:border-gray-300"
      }`}
      onClick={onSelect}
      title={material.name}
    >
      {/* Selection indicator */}
      {isSelected && (
        <div className={`absolute top-2 right-2 bg-blue-500 rounded-full flex items-center justify-center z-10 ${config.checkSize}`}>
          <Check className={`text-white ${config.checkIconSize}`} />
        </div>
      )}

      {/* Material preview */}
      <div className={`mb-3 rounded border border-gray-200 overflow-hidden bg-gray-100 relative ${config.aspectClass}`}>
        {imageUrl && !imageError ? (
          <>
            {imageLoading && (
              <WoodTexture
                materialName={material.name}
                patternType={material.pattern_type}
                className="w-full h-full flex items-center justify-center"
                id={`card-loading-${material.id}`}
              >
                <div className="text-xs text-gray-600 bg-white bg-opacity-75 px-2 py-1 rounded">Loading...</div>
              </WoodTexture>
            )}
            <img
              src={imageUrl}
              alt={material.name}
              className={`w-full h-full object-cover object-center transition-opacity ${imageLoading ? "opacity-0" : "opacity-100"}`}
              onError={handleImageError}
              onLoad={handleImageLoad}
              loading="lazy"
            />
          </>
        ) : (
          <WoodTexture
            materialName={material.name}
            patternType={material.pattern_type}
            className="w-full h-full"
            id={`card-${material.id}`}
          >
            {!material.pattern_type && material.color && (
              <div 
                className="absolute inset-0"
                style={{ backgroundColor: material.color }}
              />
            )}
          </WoodTexture>
        )}
      </div>

      {/* Material info */}
      <div className="text-center">
        <div className={`text-gray-800 mb-1 leading-tight ${config.titleClass}`}>
          {material.name}
        </div>
        {material.description && (
          <div className={`leading-tight line-clamp-2 ${config.descClass}`}>
            {material.description.length > 50 ? 
              material.description.substring(0, 50) + "..." : 
              material.description
            }
          </div>
        )}
        {material.price_per_sqm && (
          <div className="text-xs text-blue-600 font-medium mt-1">
            €{material.price_per_sqm}/m²
          </div>
        )}
      </div>
    </div>
  )
}

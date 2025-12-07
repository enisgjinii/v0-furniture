"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Trash2, Plus } from 'lucide-react'

import { Input } from "@/components/ui/input"
import { CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ChevronDown, ChevronRight, Check } from 'lucide-react'
import { toast } from "@/hooks/use-toast"
import type { WoodMaterial } from "@/utils/wood-materials-service"
import { getAllEdgeOptions, type EdgeOption } from "@/utils/edge-options-service"
import { getAllWoodMaterials } from "@/utils/wood-materials-service"
import { useCart } from "@/contexts/cart-context"
import { useRouter } from 'next/navigation'
import { useSearchParams } from 'next/navigation'
import { createClient } from "@/utils/supabase-client" // Import createClient
import { getCategories, type Category } from "@/utils/categories-client-service" // Using getCategories instead of getActiveCategories
import { useIsMobile } from "@/hooks/use-mobile"
import { useI18n } from "@/contexts/i18n-context"
// </CHANGE>

const getSupabase = () => createClient()

interface PlateOrder {
  id: string
  position: number
  quantity: number
  length: number | string // Allow string for empty input
  width: number | string // Allow string for empty input
  lengthEdges: number // 0 = no edges, 1 = one edge, 2 = two edges
  widthEdges: number // 0 = no edges, 1 = one edge, 2 = two edges
  notes: string
}

const EdgeIcon = ({
  edges, // Made edges prop optional since it's not used
  isSelected,
  onClick,
  orientation,
  edgePosition,
}: {
  edges?: number
  isSelected: boolean
  onClick: () => void
  orientation?: "horizontal" | "vertical"
  edgePosition?: "first" | "second"
}) => {
  const getEdgeStyle = () => ({
    stroke: "#3b82f6", // Always blue
    strokeWidth: "2",
  })

  // For individual edge buttons, show only the specific edge
  if (edgePosition) {
    return (
      <button
        onClick={onClick}
        className={`p-1 border rounded transition-colors w-8 h-8 ${
          isSelected ? "border-blue-500 border-2 bg-blue-50" : "border-gray-200 hover:border-gray-300"
        }`}
        title={
          orientation === "horizontal"
            ? edgePosition === "first"
              ? "Top Edge"
              : "Bottom Edge"
            : edgePosition === "first"
              ? "Left Edge"
              : "Right Edge"
        }
      >
        <svg width="20" height="20" viewBox="0 0 20 20" className="mx-auto">
          <rect x="3" y="3" width="14" height="14" fill="none" stroke="#d1d5db" strokeWidth="1" />
          {orientation === "horizontal" ? (
            edgePosition === "first" ? (
              <line x1="3" y1="3" x2="17" y2="3" {...getEdgeStyle()} />
            ) : (
              <line x1="3" y1="17" x2="17" y2="17" {...getEdgeStyle()} />
            )
          ) : edgePosition === "first" ? (
            <line x1="3" y1="3" x2="3" y2="17" {...getEdgeStyle()} />
          ) : (
            <line x1="17" y1="3" x2="17" y2="17" {...getEdgeStyle()} />
          )}
        </svg>
      </button>
    )
  }

  // Original EdgeIcon for backward compatibility
  return (
    <button
      onClick={onClick}
      className={`p-1 border rounded transition-colors ${
        isSelected ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"
      }`}
      title={edges === 0 ? "No Edge" : edges === 1 ? "1 Edge" : "2 Edges"}
    >
      <svg width="20" height="16" viewBox="0 0 20 16" className="mx-auto">
        <rect x="2" y="2" width="16" height="12" fill="none" stroke="#d1d5db" strokeWidth="1" />
        {orientation === "horizontal" ? (
          <>
            {/* Top edge */}
            <line x1="2" y1="2" x2="18" y2="2" {...getEdgeStyle()} />
            {/* Bottom edge */}
            <line x1="2" y1="14" x2="18" y2="14" {...getEdgeStyle()} />
          </>
        ) : (
          <>
            {/* Left edge */}
            <line x1="2" y1="2" x2="2" y2="14" {...getEdgeStyle()} />
            {/* Right edge */}
            <line x1="18" y1="2" x2="18" y2="14" {...getEdgeStyle()} />
          </>
        )}
      </svg>
    </button>
  )
}

const PlateVisualization = ({
  plate,
  materialData,
  edgeData,
}: {
  plate: PlateOrder
  materialData?: WoodMaterial
  edgeData?: EdgeOption
}) => {
  const labelSpace = 64 // Space needed for dimension labels

  // Use useIsMobile hook for mobile detection
  const isMobile = useIsMobile()

  const availableHeight =
    typeof window !== "undefined"
      ? isMobile
        ? Math.min(window.innerHeight * 0.35, 300) // 35% on mobile
        : Math.min(window.innerHeight * 0.5, 400) // Desktop: 50% or 400px max
      : 400

  const containerHeight = availableHeight - labelSpace

  // Center the visualization by using full available width
  const availableWidth =
    typeof window !== "undefined"
      ? isMobile
        ? Math.min(window.innerWidth - 100, 280) // More padding for centering
        : 350
      : 350

  const containerWidth = availableWidth
  // </CHANGE>

  // Calculate scale factors for both dimensions
  const scaleByWidth = containerWidth / (plate.length as number) // Cast to number after validation
  const scaleByHeight = containerHeight / (plate.width as number) // Cast to number after validation

  // Use the smaller scale factor to ensure both dimensions fit
  const scale = Math.min(scaleByWidth, scaleByHeight)

  // Apply the scale to get display dimensions - these will always fit in the container
  const displayWidth = (plate.length as number) * scale // Cast to number after validation
  const displayHeight = (plate.width as number) * scale // Cast to number after validation

  console.log("[v0] Plate visualization:", {
    plateLength: plate.length,
    plateWidth: plate.width,
    containerWidth,
    containerHeight,
    labelSpace,
    scaleByWidth,
    scaleByHeight,
    finalScale: scale,
    displayWidth,
    displayHeight,
  })
  // </CHANGE>

  const edgeThickness = Math.max(2, Math.min(displayWidth, displayHeight) * 0.02) // Responsive edge thickness

  return (
    <div
      className="flex items-center justify-center mx-auto px-4 overflow-visible"
      style={{ height: availableHeight, maxWidth: "100%" }}
    >
      {/* </CHANGE> */}
      <div className="relative">
        {/* Width dimension on the left side */}
        <div
          className="absolute -left-8 lg:-left-10 top-1/2 text-xs lg:text-sm text-gray-600 font-medium whitespace-nowrap"
          style={{
            transform: "translateY(-50%) rotate(-90deg)",
            transformOrigin: "center center",
          }}
        >
          {plate.width} mm
        </div>
        {/* Length dimension on the bottom */}
        <div className="absolute -bottom-5 lg:-bottom-6 left-1/2 transform -translate-x-1/2 text-xs lg:text-sm text-gray-600 font-medium whitespace-nowrap">
          {plate.length} mm
        </div>
        {/* </CHANGE> */}

        {/* Main plate */}
        <div
          className="relative border border-gray-400 bg-white shadow-sm overflow-hidden"
          style={{
            width: displayWidth,
            height: displayHeight,
          }}
        >
          <div className="absolute inset-0">
            {materialData?.texture_url || materialData?.thumbnail_url ? (
              <div className="absolute inset-0 w-full h-full overflow-hidden">
                <div
                  className="absolute"
                  style={{
                    backgroundImage: `url(${materialData.texture_url || materialData.thumbnail_url || "/placeholder.svg"})`,
                    // Using 150% size to show more texture detail without excessive repetition
                    backgroundSize: "150% 150%",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "center center",
                    transform: "rotate(90deg)",
                    transformOrigin: "center",
                    // Use display dimensions, not actual plate dimensions
                    width: displayHeight, // Swapped because of 90deg rotation
                    height: displayWidth, // Swapped because of 90deg rotation
                    left: "50%",
                    top: "50%",
                    marginLeft: `-${displayHeight / 2}px`,
                    marginTop: `-${displayWidth / 2}px`,
                  }}
                />
              </div>
            ) : (
              <div className="absolute inset-0 w-full h-full">
                <WoodTexture
                  materialName={materialData?.name || "Wood"}
                  className="w-full h-full"
                  id={`plate-${plate.id}`}
                />
              </div>
            )}
          </div>

          {/* Individual length edges - bit 1 = top, bit 2 = bottom */}
          {(plate.lengthEdges & 1) !== 0 && (
            <div className="absolute top-0 left-0 right-0 bg-blue-600 opacity-80" style={{ height: edgeThickness }} />
          )}
          {(plate.lengthEdges & 2) !== 0 && (
            <div
              className="absolute bottom-0 left-0 right-0 bg-blue-600 opacity-80"
              style={{ height: edgeThickness }}
            />
          )}

          {/* Individual width edges - bit 1 = left, bit 2 = right */}
          {(plate.widthEdges & 1) !== 0 && (
            <div className="absolute top-0 bottom-0 left-0 bg-blue-600 opacity-80" style={{ width: edgeThickness }} />
          )}
          {(plate.widthEdges & 2) !== 0 && (
            <div className="absolute top-0 bottom-0 right-0 bg-blue-600 opacity-80" style={{ width: edgeThickness }} />
          )}
        </div>
      </div>
    </div>
  )
}

// Wood Texture Component - Creates realistic wood grain patterns as fallback
const WoodTexture = ({ materialName, className, id }: { materialName: string; className?: string; id?: string }) => {
  const name = materialName.toLowerCase()
  const patternId = id || `pattern-${Math.random().toString(36).substr(2, 9)}`

  // Generate wood grain pattern based on material type
  const getWoodPattern = () => {
    if (name.includes("oak") || name.includes("hrast")) {
      if (name.includes("white") || name.includes("bel")) {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-50 via-amber-100 to-amber-200"></div>
            <svg className="absolute inset-0 w-full h-full opacity-30">
              <defs>
                <pattern id={`oak-grain-${patternId}`} x="0" y="0" width="40" height="20" patternUnits="userSpaceOnUse">
                  <path d="M0,10 Q10,5 20,10 T40,10" stroke="#d97706" strokeWidth="0.5" fill="none" opacity="0.6" />
                  <path d="M0,15 Q15,12 30,15 T40,15" stroke="#b45309" strokeWidth="0.3" fill="none" opacity="0.4" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-grain-${patternId})`} />
            </svg>
          </div>
        )
      } else if (name.includes("brown") || name.includes("rjav")) {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-600 via-amber-700 to-amber-800"></div>
            <svg className="absolute inset-0 w-full h-full opacity-40">
              <defs>
                <pattern
                  id={`oak-brown-grain-${patternId}`}
                  x="0"
                  y="0"
                  width="35"
                  height="18"
                  patternUnits="userSpaceOnUse"
                >
                  <path d="M0,9 Q8,4 17,9 T35,9" stroke="#451a03" strokeWidth="0.8" fill="none" />
                  <path d="M0,14 Q12,11 25,14 T35,14" stroke="#78350f" strokeWidth="0.5" fill="none" opacity="0.7" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-brown-grain-${patternId})`} />
            </svg>
          </div>
        )
      } else {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-200 via-amber-300 to-amber-400"></div>
            <svg className="absolute inset-0 w-full h-full opacity-35">
              <defs>
                <pattern
                  id={`oak-natural-grain-${patternId}`}
                  x="0"
                  y="0"
                  width="38"
                  height="19"
                  patternUnits="userSpaceOnUse"
                >
                  <path d="M0,9.5 Q9,5 19,9.5 T38,9.5" stroke="#92400e" strokeWidth="0.6" fill="none" />
                  <path d="M0,14 Q14,11 28,14 T38,14" stroke="#b45309" strokeWidth="0.4" fill="none" opacity="0.6" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-natural-grain-${patternId})`} />
            </svg>
          </div>
        )
      }
    } else if (name.includes("ash") || name.includes("jesen")) {
      return (
        <div className={`relative overflow-hidden ${className}`}>
          <div className="absolute inset-0 bg-gradient-to-br from-stone-100 via-stone-200 to-stone-300"></div>
          <svg className="absolute inset-0 w-full h-full opacity-25">
            <defs>
              <pattern id={`ash-grain-${patternId}`} x="0" y="0" width="45" height="22" patternUnits="userSpaceOnUse">
                <path d="M0,11 Q11,7 22,11 T45,11" stroke="#78716c" strokeWidth="0.4" fill="none" />
                <path d="M0,16 Q18,13 36,16 T45,16" stroke="#a8a29e" strokeWidth="0.3" fill="none" opacity="0.8" />
                <path d="M0,6 Q7,3 15,6 T45,6" stroke="#57534e" strokeWidth="0.2" fill="none" opacity="0.6" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#ash-grain-${patternId})`} />
          </svg>
        </div>
      )
    }

    // Default wood texture
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <div className="absolute inset-0 bg-gradient-to-br from-amber-100 via-amber-200 to-amber-300"></div>
        <svg className="absolute inset-0 w-full h-full opacity-30">
          <defs>
            <pattern id={`default-grain-${patternId}`} x="0" y="0" width="40" height="20" patternUnits="userSpaceOnUse">
              <path d="M0,10 Q10,6 20,10 T40,10" stroke="#b45309" strokeWidth="0.5" fill="none" />
              <path d="M0,15 Q15,12 30,15 T40,15" stroke="#d97706" strokeWidth="0.3" fill="none" opacity="0.7" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#default-grain-${patternId})`} />
        </svg>
      </div>
    )
  }

  return getWoodPattern()
}

// Edge Fallback Component - Creates edge visualization when no image is available
const EdgeFallback = ({ edgeName, className, id }: { edgeName: string; className?: string; id?: string }) => {
  const name = edgeName.toLowerCase()
  const patternId = id || `edge-pattern-${Math.random().toString(36).substr(2, 9)}`

  // Generate edge pattern based on edge type
  const getEdgePattern = () => {
    if (name.includes("no edge") || name.includes("none")) {
      return (
        <div className={`relative overflow-hidden ${className} bg-gray-100 flex items-center justify-center`}>
          <div className="w-16 h-12 border-2 border-gray-300 bg-white rounded-sm relative">
            <div className="absolute inset-0 bg-gradient-to-r from-gray-50 to-gray-100 rounded-sm"></div>
            <div className="absolute inset-2 border border-dashed border-gray-300 rounded-sm flex items-center justify-center">
              <span className="text-xs text-gray-500 font-medium">Raw</span>
            </div>
          </div>
        </div>
      )
    } else if (name.includes("pvc") || name.includes("plastic")) {
      return (
        <div className={`relative overflow-hidden ${className} bg-gray-100 flex items-center justify-center`}>
          <div className="w-16 h-12 border-2 border-gray-400 bg-white rounded-sm relative">
            <div className="absolute inset-0 bg-gradient-to-r from-gray-100 to-gray-200 rounded-sm"></div>
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-200 to-blue-300 rounded-t-sm"></div>
            <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-200 to-blue-300 rounded-b-sm"></div>
            <div className="absolute inset-2 flex items-center justify-center">
              <span className="text-xs text-gray-600 font-medium">PVC</span>
            </div>
          </div>
        </div>
      )
    } else if (name.includes("abs")) {
      return (
        <div className={`relative overflow-hidden ${className} bg-gray-100 flex items-center justify-center`}>
          <div className="w-16 h-12 border-2 border-gray-400 bg-white rounded-sm relative">
            <div className="absolute inset-0 bg-gradient-to-r from-gray-200 to-gray-300 rounded-sm"></div>
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-gray-400 to-gray-500 rounded-t-sm"></div>
            <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-gray-400 to-gray-500 rounded-b-sm"></div>
            <div className="absolute inset-2 flex items-center justify-center">
              <span className="text-xs text-gray-600 font-medium">ABS</span>
            </div>
          </div>
        </div>
      )
    } else if (name.includes("wood") || name.includes("veneer")) {
      return (
        <div className={`relative overflow-hidden ${className} bg-amber-50 flex items-center justify-center`}>
          <div className="w-16 h-12 border-2 border-amber-400 bg-white rounded-sm relative">
            <div className="absolute inset-0 bg-gradient-to-r from-amber-100 to-amber-200 rounded-sm"></div>
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-600 to-amber-700 rounded-t-sm"></div>
            <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-600 to-amber-700 rounded-b-sm"></div>
            <svg className="absolute inset-0 w-full h-full opacity-30">
              <defs>
                <pattern id={`wood-edge-${patternId}`} x="0" y="0" width="20" height="10" patternUnits="userSpaceOnUse">
                  <path d="M0,5 Q5,3 10,5 T20,5" stroke="#92400e" strokeWidth="0.3" fill="none" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#wood-edge-${patternId})`} />
            </svg>
          </div>
        </div>
      )
    }

    // Default edge visualization
    return (
      <div className={`relative overflow-hidden ${className} bg-gray-100 flex items-center justify-center`}>
        <div className="w-16 h-12 border-2 border-gray-400 bg-white rounded-sm relative">
          <div className="absolute inset-0 bg-gradient-to-r from-gray-100 to-gray-200 rounded-sm"></div>
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-gray-500 to-gray-600 rounded-t-sm"></div>
          <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-gray-500 to-gray-600 rounded-b-sm"></div>
          <div className="absolute inset-2 flex items-center justify-center">
            <span className="text-xs text-gray-600 font-medium">Edge</span>
          </div>
        </div>
      </div>
    )
  }

  return getEdgePattern()
}

// Material Card Component - Updated to remove dimming and only show outline
const MaterialCard = ({
  material,
  isSelected,
  onSelect,
}: {
  material: WoodMaterial
  isSelected: boolean
  onSelect: () => void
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

  return (
    <div
      className={`relative border-2 rounded-lg p-3 transition-all duration-200 hover:shadow-md cursor-pointer ${
        isSelected ? "border-blue-500 shadow-md" : "border-gray-200 hover:border-gray-300"
      }`}
      onClick={onSelect}
    >
      {/* Selection indicator */}
      {isSelected && (
        <div className="absolute top-2 right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center z-10">
          <Check className="w-4 h-4 text-white" />
        </div>
      )}

      {/* Material preview */}
      <div className="aspect-[4/3] mb-3 rounded border border-gray-200 overflow-hidden bg-gray-100 relative">
        {imageUrl && !imageError ? (
          <>
            {imageLoading && (
              <WoodTexture
                materialName={material.name}
                className="w-full h-full flex items-center justify-center"
                id={`card-${material.id}`}
              >
                <div className="text-xs text-gray-600 bg-white bg-opacity-75 px-2 py-1 rounded">Loading...</div>
              </WoodTexture>
            )}
            <img
              src={imageUrl || "/placeholder.svg"}
              alt={material.name}
              className={`w-full h-full object-cover object-center transition-opacity ${imageLoading ? "opacity-0" : "opacity-100"}`}
              style={{
                objectFit: "cover",
                objectPosition: "center center",
                transform: "scale(5)",
                transformOrigin: "center center",
              }}
              onError={handleImageError}
              onLoad={handleImageLoad}
              loading="lazy"
            />
          </>
        ) : (
          <WoodTexture
            materialName={material.name}
            className="w-full h-full flex items-center justify-center"
            id={`card-fallback-${material.id}`}
          >
            <div className="text-center p-2">
              <div className="text-xs font-medium text-gray-700 mb-1">No Image</div>
              <div className="text-xs text-gray-600 leading-tight">
                {material.description || "No description available"}
              </div>
            </div>
          </WoodTexture>
        )}
      </div>

      {/* Material info - without price */}
      <div className="text-center">
        <div className="text-sm font-medium text-gray-800 mb-1 leading-tight">{material.name}</div>
        <div className="text-xs text-gray-600 leading-tight min-h-[2.5rem] flex items-center justify-center">
          {material.description || "No description available"}
        </div>
      </div>
    </div>
  )
}

interface EdgeOptionRowProps {
  edgeOption: EdgeOption
  isSelected: boolean
  isDefault: boolean
  onSelect: () => void
}

// Edge Option Row Component - Updated to remove dimming and only show outline
const EdgeOptionRow = ({ edgeOption, isSelected, isDefault, onSelect }: EdgeOptionRowProps) => {
  const [imageLoading, setImageLoading] = useState(true)
  const [imageError, setImageError] = useState(false)

  const handleImageError = () => {
    setImageError(true)
    setImageLoading(false)
  }

  const handleImageLoad = () => {
    setImageLoading(false)
    setImageError(false)
  }

  // Use image_url first, then thumbnail_url as fallback
  const imageUrl = edgeOption.image_url || edgeOption.thumbnail_url

  return (
    <div
      className={`relative overflow-hidden border-2 rounded-lg transition-all duration-200 hover:shadow-md cursor-pointer min-h-[80px] ${
        isSelected ? "border-blue-500 shadow-md" : "border-gray-200 hover:border-gray-300"
      }`}
      onClick={onSelect}
    >
      {/* Full-width background image */}
      <div className="absolute inset-0">
        {imageUrl && !imageError ? (
          <>
            {imageLoading && (
              <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                <div className="text-sm text-gray-500">Loading image...</div>
              </div>
            )}
            <img
              src={imageUrl || "/placeholder.svg"}
              alt={edgeOption.name}
              className={`w-full h-full object-cover transition-opacity ${imageLoading ? "opacity-0 absolute" : "opacity-100"}`}
              onError={handleImageError}
              onLoad={handleImageLoad}
              loading="lazy"
            />
          </>
        ) : (
          <EdgeFallback edgeName={edgeOption.name} className="w-full h-full" id={`row-fallback-${edgeOption.id}`} />
        )}

        {/* Semi-transparent overlay for better text readability - removed selected state dimming */}
        {/* <div className="absolute inset-0 bg-black/30 transition-colors"></div> */}
      </div>

      {/* Content overlay */}
      <div className="relative z-10 flex items-center justify-between p-4 h-full gap-3">
        {/* Edge info with background for readability */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 min-w-0">
            <div className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-md shadow-sm min-w-0 max-w-full">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-medium text-gray-800 truncate block">{edgeOption.name}</span>
                {isDefault && (
                  <Badge variant="secondary" className="text-xs flex-shrink-0">
                    Default
                  </Badge>
                )}
              </div>
            </div>
          </div>
          {edgeOption.description && edgeOption.description !== "No description available" && (
            <div className="bg-white/80 backdrop-blur-sm px-3 py-1 rounded-md shadow-sm inline-block max-w-full">
              <div className="text-xs text-gray-600 line-clamp-2">{edgeOption.description}</div>
            </div>
          )}
        </div>
        {/* </CHANGE> */}

        {/* Selection indicator */}
        {isSelected && (
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg">
            <Check className="w-5 h-5 text-white" />
          </div>
        )}
      </div>
    </div>
  )
}

// Pricing calculation functions
const calculatePlatePrice = (plate: PlateOrder, materialData?: WoodMaterial, edgeData?: EdgeOption) => {
  if (!materialData) return 0

  // Base price calculation
  const areaM2 = (Number(plate.length) * Number(plate.width)) / 1000000 // Convert mm² to m²
  const basePricePerM2 = materialData.price_per_sqm || 50 // Default price if not set
  const basePrice = areaM2 * basePricePerM2

  // Edge pricing
  let edgePrice = 0
  if (edgeData && edgeData.price_per_meter) {
    const lengthM = Number(plate.length) / 1000 // Convert mm to m
    const widthM = Number(plate.width) / 1000 // Convert mm to m

    // Calculate total edge length based on selected edges
    const totalEdgeLength = lengthM * plate.lengthEdges + widthM * plate.widthEdges
    edgePrice = totalEdgeLength * edgeData.price_per_meter
  }

  return (basePrice + edgePrice) * plate.quantity
}

const calculateTotalPrice = (
  plates: PlateOrder[],
  selectedMaterialData?: WoodMaterial,
  selectedEdgeData?: EdgeOption,
) => {
  return plates.reduce((total, plate) => {
    return total + calculatePlatePrice(plate, selectedMaterialData, selectedEdgeData)
  }, 0)
}

export default function OrderPlatesPage() {
  const { t } = useI18n()
  // </CHANGE>
  const router = useRouter()
  const searchParams = useSearchParams()
  const editItemId = searchParams.get("edit")

  const isMobile = useIsMobile()

  const [isEditing, setIsEditing] = useState(false)
  const [editingItemId, setEditingItemId] = useState<string | null>(null)

  const [plates, setPlates] = useState<PlateOrder[]>([
    {
      id: "1",
      position: 1,
      quantity: 1,
      length: 600,
      width: 400,
      lengthEdges: 0, // 0 = no edges, 1 = one edge, 2 = two edges
      widthEdges: 0, // 0 = no edges, 1 = one edge, 2 = two edges
      // </CHANGE>
      notes: "",
    },
  ])

  console.log("[v0] Plates state - lengthEdges:", plates[0]?.lengthEdges, "widthEdges:", plates[0]?.widthEdges)
  // </CHANGE>

  const [selectedCategory, setSelectedCategory] = useState<string>("")
  const [selectedMaterial, setSelectedMaterial] = useState<string>("")
  const [selectedThickness, setSelectedThickness] = useState<number>(18)
  const [selectedEdgeOption, setSelectedEdgeOption] = useState<string>("")

  const [materials, setMaterials] = useState<WoodMaterial[]>([])
  const [edgeOptions, setEdgeOptions] = useState<EdgeOption[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadingError, setLoadingError] = useState<string | null>(null)

  const [materialOpen, setMaterialOpen] = useState(true)
  const [thicknessOpen, setThicknessOpen] = useState(false)
  const [decorsOpen, setDecorsOpen] = useState(false)
  const [edgeOpen, setEdgeOpen] = useState(false)
  const [dimensionsOpen, setDimensionsOpen] = useState(false)
  const [materialSelectOpen, setMaterialSelectOpen] = useState(false) // New state for "Select Material" section

  const { addItem, formatPrice, state: cartState, removeItem, updateItem } = useCart()

  const [selectedMaterialType, setSelectedMaterialType] = useState<string>("")
  const [materialTypes, setMaterialTypes] = useState<string[]>([])
  const [availableThicknesses, setAvailableThicknesses] = useState<number[]>([])

  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(false)

  const isThicknessUnlocked = !!selectedMaterialType
  const isDecorsUnlocked = !!selectedMaterialType
  const isMaterialUnlocked = !!selectedMaterialType // New condition for Material Select section
  const isEdgeUnlocked = !!selectedMaterialType
  const isDimensionsUnlocked = !!selectedMaterialType
  // </CHANGE>

  // Load materials and edge options
  useEffect(() => {
    const loadData = async () => {
      try {
        console.log("[v0] Starting data load, isLoading:", isLoading)
        setIsLoading(true)
        setLoadingError(null)

        const [materialsData, edgeOptionsData] = await Promise.all([
          getAllWoodMaterials(false), // Only active materials
          getAllEdgeOptions(false), // Only active edge options
        ])

        console.log("[v0] Data loaded successfully, materials:", materialsData.length, "edges:", edgeOptionsData.length)

        setMaterials(materialsData)
        setEdgeOptions(edgeOptionsData)

        const types = [...new Set(materialsData.map((m) => m.material_type).filter(Boolean))]
        setMaterialTypes(types)

        if (materialsData.length > 0) {
          // First try to find 8685 decor specifically
          let targetMaterial = materialsData.find(
            (material) => material.name?.toLowerCase().includes("8685") || material.material_id?.includes("8685"),
          )

          // If 8685 not found, try to find any Particleboard material
          if (!targetMaterial) {
            targetMaterial = materialsData.find(
              (material) =>
                material.category?.toLowerCase().includes("pb") ||
                material.category?.toLowerCase().includes("particleboard") ||
                material.material_type?.toLowerCase().includes("pb") ||
                material.material_type?.toLowerCase().includes("particleboard"),
            )
          }

          // Fallback to first material if neither found
          if (!targetMaterial) {
            targetMaterial = materialsData[0]
          }

          setSelectedMaterial(targetMaterial.id)
          console.log("[v0] Auto-selected material:", targetMaterial.name || targetMaterial.material_id)

          // Set default thickness to 18mm
          setSelectedThickness(18)

          // Find default edge option for this material
          const defaultEdge = edgeOptionsData.find((edge) => edge.material_id === targetMaterial.material_id)
          if (defaultEdge) {
            setSelectedEdgeOption(defaultEdge.id)
            console.log("[v0] Auto-selected default edge:", defaultEdge.name)
          } else if (edgeOptionsData.length > 0) {
            // Fallback to first edge option
            setSelectedEdgeOption(edgeOptionsData[0].id)
            console.log("[v0] Auto-selected first edge option as fallback:", edgeOptionsData[0].name)
          }
        }

        console.log("[v0] Setting isLoading to false")
        setIsLoading(false)
      } catch (error) {
        console.error("[v0] Error loading data:", error)
        setLoadingError(error instanceof Error ? error.message : "Failed to load data")
        setIsLoading(false)
      }
    }

    loadData()
  }, []) // Added explicit empty dependency array to prevent re-runs

  const loadCategories = async () => {
    try {
      setCategoriesLoading(true)
      console.log("[v0] Loading categories from categories table...")

      const allCategories = await getCategories()
      const activeCategories = allCategories.filter((cat) => cat.active)
      console.log("[v0] Fetched active categories:", activeCategories)

      setCategories(activeCategories)
    } catch (error) {
      console.error("Error loading categories:", error)
      toast({
        title: "Error",
        description: "Failed to load material categories",
        variant: "destructive",
      })
    } finally {
      setCategoriesLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => {
    if (selectedMaterialType) {
      const materialsOfType = materials.filter((m) => m.material_type === selectedMaterialType)
      const thicknesses = [
        ...new Set(
          materialsOfType
            .flatMap((m) => m.available_dimensions?.map((d) => d.thickness) || [m.thickness])
            .filter(Boolean),
        ),
      ].sort((a, b) => a - b)
      setAvailableThicknesses(thicknesses)

      // Auto-select first thickness if only one available
      if (thicknesses.length === 1) {
        setSelectedThickness(thicknesses[0])
      } else {
        setSelectedThickness(0) // Reset thickness selection
      }
    }
  }, [selectedMaterialType, materials])

  const availableDecors = materials.filter(
    (m) =>
      m.material_type === selectedMaterialType &&
      (m.available_dimensions?.some((d) => d.thickness === selectedThickness) || m.thickness === selectedThickness),
  )

  const handleMaterialTypeSelect = (materialType: string, categoryId: string) => {
    setSelectedMaterialType(materialType)
    setSelectedCategory(categoryId)

    setTimeout(() => {
      setMaterialOpen(false)
      setThicknessOpen(true)
    }, 300)
    // Don't reset thickness to avoid cascading state changes that cause crashes
  }
  // </CHANGE>

  const handleThicknessSelect = (thickness: number) => {
    setSelectedThickness(thickness)

    setTimeout(() => {
      setThicknessOpen(false)
      setDecorsOpen(true)
    }, 300)

    // Material only changes when user explicitly clicks on a decor
    // </CHANGE>
  }

  const handleMaterialSelect = (materialId: string) => {
    setSelectedMaterial(materialId)

    const selectedMaterialData = availableDecors.find((m) => m.id === materialId)
    const isDecor = !!selectedMaterialData

    if (isDecor && selectedMaterialData) {
      // </CHANGE> Improved edge selection logic to find the correct matching edge
      // Try multiple strategies to find the best matching edge:

      // Strategy 1: Find edge with exact name match (e.g., "K003" material → "K003" edge)
      let defaultEdge = edgeOptions.find(
        (edge) =>
          edge.name &&
          selectedMaterialData.name &&
          edge.name.toLowerCase().includes(selectedMaterialData.name.toLowerCase()),
      )

      // Strategy 2: Find edge with matching material_id
      if (!defaultEdge) {
        defaultEdge = edgeOptions.find((edge) => edge.material_id === selectedMaterialData.material_id)
      }

      // Strategy 3: Find edge with matching material code (first part before space/dash)
      if (!defaultEdge && selectedMaterialData.name) {
        const materialCode = selectedMaterialData.name.split(/[\s-]/)[0] // Get "K003" from "K003 - Description"
        defaultEdge = edgeOptions.find((edge) => edge.name && edge.name.split(/[\s-]/)[0] === materialCode)
      }

      // Strategy 4: Fallback to first edge option
      if (!defaultEdge && edgeOptions.length > 0) {
        defaultEdge = edgeOptions[0]
      }

      if (defaultEdge) {
        setSelectedEdgeOption(defaultEdge.id)
        console.log("[v0] Auto-selected edge for material", selectedMaterialData.name, "→", defaultEdge.name)
      }
    }

    setTimeout(() => {
      setDecorsOpen(false)
      if (isDecor) {
        // Skip edge options for decors and go directly to dimensions
        setEdgeOpen(false)
        setDimensionsOpen(true)
      } else {
        // Regular materials still go to edge options
        setEdgeOpen(true)
        setDimensionsOpen(false)
      }
    }, 300)
  }

  const [isAddedToCart, setIsAddedToCart] = useState(false)

  const handleEdgeSelect = (edgeId: string) => {
    setSelectedEdgeOption(edgeId)

    setTimeout(() => {
      setEdgeOpen(false)
      setDimensionsOpen(true)
    }, 300)
  }

  useEffect(() => {
    if (!editItemId) {
      // Reset to initial state - only material section open
      setMaterialOpen(true)
      setThicknessOpen(false)
      setDecorsOpen(false)
      setEdgeOpen(false)
      setDimensionsOpen(false)
    }
  }, [editItemId])

  useEffect(() => {
    if (editItemId && cartState.items.length > 0) {
      const itemToEdit = cartState.items.find((item) => item.id === editItemId)
      if (itemToEdit && itemToEdit.type === "plate-order") {
        console.log("[v0] Starting edit process for item:", itemToEdit)
        setIsEditing(true)
        setEditingItemId(editItemId)

        if (itemToEdit.category) {
          console.log("[v0] Setting category:", itemToEdit.category.id, itemToEdit.category.abbreviation)
          setSelectedCategory(itemToEdit.category.id)
          setSelectedMaterialType(itemToEdit.category.abbreviation)
          setMaterialSelectOpen(true) // Open the material select section
        }
        // Pre-populate form with existing data
        if (itemToEdit.material) {
          console.log("[v0] Setting material:", itemToEdit.material.id, "Available materials:", materials?.length || 0)
          setSelectedMaterial(itemToEdit.material.id)

          setTimeout(() => {
            console.log("[v0] Re-setting material after delay:", itemToEdit.material.id)
            setSelectedMaterial(itemToEdit.material.id)
          }, 100)
        }
        if (itemToEdit.thickness) {
          console.log("[v0] Setting thickness:", itemToEdit.thickness)
          setSelectedThickness(itemToEdit.thickness)
        }
        if (itemToEdit.edgeOption) {
          console.log("[v0] Setting edge option:", itemToEdit.edgeOption.id)
          setSelectedEdgeOption(itemToEdit.edgeOption.id)
        }
        if (itemToEdit.plates && itemToEdit.plates.length > 0) {
          console.log("[v0] Setting plates:", itemToEdit.plates.length)
          setPlates(itemToEdit.plates)
          setSelectedPlateId(itemToEdit.plates[0].id)
        }

        setMaterialOpen(false)
        setThicknessOpen(false)
        setDecorsOpen(false)
        setEdgeOpen(true) // Open edge section when editing
        setDimensionsOpen(true) // Open dimensions section when editing
      }
    }
  }, [editItemId, cartState.items, materials])

  const addPlate = () => {
    const maxLength = selectedMaterialData?.length || 2440
    const maxWidth = selectedMaterialData?.width || 1220

    const newPlate: PlateOrder = {
      id: Date.now().toString(),
      position: plates.length + 1,
      quantity: 1,
      length: Math.min(600, maxLength), // Default to 600mm or max available
      width: Math.min(400, maxWidth), // Default to 400mm or max available
      lengthEdges: 0,
      widthEdges: 0,
      notes: "",
    }
    setPlates([...plates, newPlate])
  }

  const removePlate = (id: string) => {
    const updatedPlates = plates.filter((plate) => plate.id !== id)
    const reorderedPlates = updatedPlates.map((plate, index) => ({
      ...plate,
      position: index + 1,
    }))
    setPlates(reorderedPlates)

    // Update selected plate if the removed plate was selected
    if (selectedPlateId === id) {
      setSelectedPlateId(reorderedPlates.length > 0 ? reorderedPlates[0].id : "")
    }
  }

  const updatePlate = (id: string, field: keyof PlateOrder, value: any) => {
    setPlates(plates.map((plate) => (plate.id === id ? { ...plate, [field]: value } : plate)))
  }

  const calculateTotalPlates = () => {
    return plates.reduce((total, plate) => total + plate.quantity, 0)
  }

  const calculateTotalArea = () => {
    return plates.reduce((total, plate) => {
      const areaPerPlate = (Number(plate.length) * Number(plate.width)) / 1000000 // Convert to m²
      return total + areaPerPlate * plate.quantity
    }, 0)
  }

  const handleAddToCart = async () => {
    console.log("[v0] handleAddToCart called with state:", {
      selectedCategory,
      selectedMaterial,
      selectedMaterialType,
      selectedThickness,
      selectedEdgeOption,
      plates: plates.length,
      isEditing,
      editingItemId,
    })

    if (!selectedCategory || !selectedMaterial || !selectedEdgeOption || plates.length === 0) {
      console.log("[v0] Missing required data:", {
        hasSelectedCategory: !!selectedCategory,
        hasSelectedMaterial: !!selectedMaterial,
        hasSelectedEdgeOption: !!selectedEdgeOption,
        platesCount: plates.length,
      })
      toast({
        title: "Missing Information",
        description: "Please select category, material, edge option, and add at least one plate.",
        variant: "destructive",
      })
      return
    }

    const selectedMaterialData =
      materials && materials.length > 0 ? materials.find((m) => m.id === selectedMaterial) : null
    const selectedEdgeData =
      edgeOptions && edgeOptions.length > 0 ? edgeOptions.find((e) => e.id === selectedEdgeOption) : null
    const selectedCategoryData = categories.find((c) => c.id === selectedCategory)

    console.log("[v0] Found category, material and edge data:", {
      categoryFound: !!selectedCategoryData,
      categoryName: selectedCategoryData?.name,
      materialFound: !!selectedMaterialData,
      materialName: selectedMaterialData?.name,
      edgeFound: !!selectedEdgeData,
      edgeName: selectedEdgeData?.name,
      thickness: selectedThickness,
    })

    if (!selectedCategoryData || !selectedMaterialData || !selectedEdgeData) {
      toast({
        title: "Error",
        description: "Please select category, material and edge options",
        variant: "destructive",
      })
      return
    }

    const cartItem = {
      type: "plate-order" as const,
      category: selectedCategoryData, // Added category to cart item
      material: selectedMaterialData,
      thickness: selectedThickness,
      edgeOption: selectedEdgeData,
      plates,
      summary: {
        totalPlates: calculateTotalPlates(),
        totalArea: calculateTotalArea(),
        totalPrice: calculateTotalPrice(plates, selectedMaterialData, selectedEdgeData),
        orderDate: new Date().toISOString(),
        description: `${selectedMaterialData.name} - ${selectedThickness}mm - ${selectedEdgeData.name}`,
      },
    }

    console.log("[v0] Adding cart item:", cartItem)

    if (isEditing && editingItemId) {
      // When editing, update the existing item instead of adding a new one
      const updatedCartItem = {
        ...cartItem,
        id: editingItemId,
        addedAt: cartState.items.find((item) => item.id === editingItemId)?.addedAt || new Date().toISOString(),
      }
      updateItem(updatedCartItem)
    } else {
      // When not editing, add as new item
      addItem(cartItem)
    }

    if (isEditing) {
      toast({
        title: "Order Updated",
        description: "Your plate order has been updated successfully.",
      })
      router.push("/cart")
    } else {
      setIsAddedToCart(true)
      setTimeout(() => setIsAddedToCart(false), 2000)
    }
  }

  const selectedMaterialData =
    materials && materials.length > 0 ? materials.find((m) => m.id === selectedMaterial) : null
  const selectedEdgeData =
    edgeOptions && edgeOptions.length > 0 ? edgeOptions.find((e) => e.id === selectedEdgeOption) : null
  const defaultEdgeForMaterial =
    selectedMaterialData && edgeOptions && edgeOptions.length > 0
      ? edgeOptions.find((edge) => edge.material_id === selectedMaterialData.material_id)
      : null
  const [selectedPlateId, setSelectedPlateId] = useState<string>("1")
  const selectedPlate = plates.find((p) => p.id === selectedPlateId)

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading materials and edge options...</div>
        </div>
      </div>
    )
  }

  if (loadingError) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-lg text-red-600 mb-2">Error loading data</div>
            <div className="text-sm text-gray-600">{loadingError}</div>
            <Button onClick={() => window.location.reload()} className="mt-4">
              Retry
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (materials.length === 0) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-lg text-gray-600 mb-2">No materials available</div>
            <div className="text-sm text-gray-500">Please add materials in the admin panel first.</div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {console.log("[v0] Rendering page, plates:", plates.length)}
      {/* </CHANGE> */}
      {/* Main Content - Two Column Layout with Equal Width */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Current Selection Display */}
        <div className="col-span-1 order-1 lg:order-1 sticky top-0 z-20 lg:static lg:z-auto h-[35vh] lg:h-auto lg:overflow-visible bg-white lg:bg-transparent">
          <div className="lg:sticky lg:top-6 space-y-6 h-full lg:h-auto lg:p-0">
            {/* Current Selection Card - Optimized for mobile iOS */}
            <Card className="h-full lg:h-auto flex flex-col overflow-hidden">
              <CardHeader className="flex-shrink-0 pb-2 lg:pb-6">
                <CardTitle className="text-base lg:text-lg">{t("orderPlates.currentSelection")}</CardTitle>
                {/* </CHANGE> */}
              </CardHeader>

              <CardContent className="flex-1 overflow-hidden lg:overflow-visible flex items-center justify-center lg:py-4 p-2 lg:p-6">
                {/* Plate Preview Only */}
                {selectedPlate && selectedMaterialData && (
                  <div className="w-full h-full flex items-center justify-center">
                    <PlateVisualization
                      plate={selectedPlate}
                      materialData={selectedMaterialData}
                      edgeData={selectedEdgeData}
                    />
                  </div>
                )}

                {!selectedPlate && (
                  <div className="text-center text-gray-500 py-8">{t("orderPlates.selectPlatePreview")}</div>
                )}
                {/* </CHANGE> */}
              </CardContent>
            </Card>

            {/* Desktop Order Summary - Inside left column, below Current Selection */}
            {selectedMaterial && selectedThickness > 0 && plates.some((p) => p.length > 0 && p.width > 0) && (
              <Card className="border-green-200 bg-green-50 hidden lg:block">
                <CardContent className="p-4">
                  <div className="space-y-3">
                    {/* Desktop Layout - 4 columns */}
                    <div>
                      {/* Category Headers */}
                      <div className="grid grid-cols-4 gap-2 text-xs text-gray-500 font-medium">
                        <div className="text-center">{t("orderPlates.material")}</div>
                        <div className="text-center">{t("orderPlates.edge")}</div>
                        <div className="text-center">{t("orderPlates.thickness")}</div>
                        <div className="text-center">{t("orderPlates.plates")}</div>
                      </div>
                      {/* </CHANGE> */}

                      {/* Summary Values */}
                      <div className="grid grid-cols-4 gap-2 text-sm text-gray-700 font-medium">
                        <div className="text-center truncate" title={selectedMaterialData?.name}>
                          {selectedMaterialData?.name && selectedMaterialData.name.length > 8
                            ? selectedMaterialData.name.substring(0, 8) + "..."
                            : selectedMaterialData?.name}
                        </div>
                        <div className="text-center truncate" title={selectedEdgeData?.name}>
                          {selectedEdgeData?.name && selectedEdgeData.name.length > 8
                            ? selectedEdgeData.name.substring(0, 8) + "..."
                            : selectedEdgeData?.name}
                        </div>
                        <div className="text-center">{selectedThickness}mm</div>
                        <div className="text-center">{calculateTotalPlates()}</div>
                      </div>
                    </div>

                    {/* Price and Action */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-green-200">
                      <div className="text-lg font-bold text-green-600 sm:flex-1">
                        {formatPrice(calculateTotalPrice(plates, selectedMaterialData, selectedEdgeData))}
                      </div>
                      <Button
                        onClick={handleAddToCart}
                        disabled={!selectedMaterial || !selectedEdgeOption || plates.length === 0 || isAddedToCart}
                        className={`w-full sm:flex-1 transition-all duration-200 ${isAddedToCart ? "opacity-60" : ""}`}
                        size="lg"
                      >
                        {isEditing ? t("orderPlates.updateCart") : t("orderPlates.addToCart")}
                      </Button>
                      {/* </CHANGE> */}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Right Column - Configuration Sections */}
        <div className="col-span-1 order-2 lg:order-2 space-y-4">
          {/* Material Type Section */}
          <Card>
            <Collapsible open={materialOpen} onOpenChange={setMaterialOpen}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <CardTitle className="text-lg">1. {t("orderPlates.typeOfMaterial")}</CardTitle>
                      {/* </CHANGE> */}
                      {selectedMaterialType && (
                        <Badge variant="secondary" className="ml-2">
                          {selectedMaterialType}
                        </Badge>
                      )}
                    </div>
                    {materialOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      {categoriesLoading ? (
                        <div className="grid grid-cols-2 gap-3">
                          {[...Array(4)].map((_, i) => (
                            <div key={i} className="border-2 rounded-lg overflow-hidden">
                              <div className="aspect-[4/3] bg-gray-200 animate-pulse"></div>
                              <div className="p-3">
                                <div className="h-4 bg-gray-200 animate-pulse rounded"></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-3">
                          {categories.map((category) => (
                            <div
                              key={category.id}
                              className={`relative border-2 rounded-lg transition-all duration-200 hover:shadow-md cursor-pointer overflow-hidden ${
                                selectedMaterialType === category.abbreviation
                                  ? "border-blue-500 shadow-md"
                                  : "border-gray-200 hover:border-gray-300"
                              }`}
                              onClick={() => handleMaterialTypeSelect(category.abbreviation, category.id)}
                            >
                              {/* Selection indicator */}
                              {selectedMaterialType === category.abbreviation && (
                                <div className="absolute top-2 right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center z-10">
                                  <Check className="w-4 h-4 text-white" />
                                </div>
                              )}

                              {/* Category image */}
                              <div className="aspect-[4/3] overflow-hidden bg-gray-100 relative">
                                {category.image_url ? (
                                  <img
                                    src={category.image_url || "/placeholder.svg"}
                                    alt={`${category.name} material`}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                    onError={(e) => {
                                      const target = e.target as HTMLImageElement
                                      target.src =
                                        "/placeholder.svg?height=120&width=160&text=" +
                                        encodeURIComponent(category.abbreviation)
                                    }}
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-gray-200">
                                    <span className="text-2xl font-bold text-gray-500">{category.abbreviation}</span>
                                  </div>
                                )}
                              </div>

                              {/* Category name */}
                              <div className="p-3 text-center">
                                <div className="font-medium text-gray-800">
                                  {t(`orderPlates.materialCategories.${category.name}`) || category.name}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* 2. Thickness */}
          <Card className={!isThicknessUnlocked ? "opacity-50 pointer-events-none" : ""}>
            <Collapsible
              open={thicknessOpen}
              onOpenChange={(open) => {
                if (isThicknessUnlocked) setThicknessOpen(open)
              }}
            >
              <CollapsibleTrigger asChild>
                <CardHeader
                  className={`cursor-pointer transition-colors ${isThicknessUnlocked ? "hover:bg-gray-50" : "bg-gray-100"}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <CardTitle className="text-lg">2. {t("orderPlates.thickness")}</CardTitle>
                      {/* </CHANGE> */}
                      {selectedThickness > 0 && (
                        <Badge variant="secondary" className="ml-2">
                          {selectedThickness}mm
                        </Badge>
                      )}
                    </div>
                    {thicknessOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="grid grid-cols-4 gap-3">
                        {availableThicknesses.map((thickness) => (
                          <div
                            key={thickness}
                            className={`relative border-2 rounded-lg p-3 transition-all duration-200 hover:shadow-md cursor-pointer flex items-center justify-center ${
                              selectedThickness === thickness
                                ? "border-blue-500 shadow-md bg-blue-50"
                                : "border-gray-200 hover:border-gray-300"
                            }`}
                            onClick={() => handleThicknessSelect(thickness)}
                          >
                            <div className="font-medium">{thickness}mm</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* 3. Decors */}
          <Card className={!isDecorsUnlocked ? "opacity-50 pointer-events-none" : ""}>
            <Collapsible
              open={decorsOpen}
              onOpenChange={(open) => {
                if (isDecorsUnlocked) setDecorsOpen(open)
              }}
            >
              <CollapsibleTrigger asChild>
                <CardHeader
                  className={`cursor-pointer transition-colors ${isDecorsUnlocked ? "hover:bg-gray-50" : "bg-gray-100"}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <CardTitle className="text-lg">3. {t("orderPlates.selectMaterial")}</CardTitle>
                      {/* </CHANGE> */}
                      {selectedMaterial && availableDecors && availableDecors.length > 0 && (
                        <Badge variant="secondary" className="ml-2">
                          {availableDecors.find((m) => m.id === selectedMaterial)?.name || "Selected Material"}
                        </Badge>
                      )}
                    </div>
                    {decorsOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      {availableDecors.length > 0 ? (
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          {availableDecors.map((material) => (
                            <MaterialCard
                              key={material.id}
                              material={material}
                              isSelected={selectedMaterial === material.id}
                              onSelect={() => {
                                setSelectedMaterial(material.id)
                                handleMaterialSelect(material.id)
                              }}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <p>{t("orderPlates.noDecorsAvailable")}</p>
                          <p className="text-sm mt-2">{t("orderPlates.firstSelectMaterialTypeAndThickness")}</p>
                          {/* </CHANGE> */}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* 4. Edgebanding */}
          <Card className={!isEdgeUnlocked ? "opacity-50 pointer-events-none" : ""}>
            <Collapsible
              open={edgeOpen}
              onOpenChange={(open) => {
                if (isEdgeUnlocked) setEdgeOpen(open)
              }}
            >
              <CollapsibleTrigger asChild>
                <CardHeader
                  className={`cursor-pointer transition-colors ${isEdgeUnlocked ? "hover:bg-gray-50" : "bg-gray-100"}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <CardTitle className="text-lg">4. {t("orderPlates.selectEdge")}</CardTitle>
                      {/* </CHANGE> */}
                      {selectedEdgeOption && (
                        <Badge variant="secondary" className="ml-2">
                          {edgeOptions && edgeOptions.length > 0
                            ? edgeOptions.find((e) => e.id === selectedEdgeOption)?.name
                            : ""}
                        </Badge>
                      )}
                    </div>
                    {edgeOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  {!selectedMaterial ? (
                    <div className="text-center text-gray-500 py-4">{t("orderPlates.firstSelectMaterial")}</div>
                    /* </CHANGE> */
                  ) : (
                    <div className="space-y-3">
                      {edgeOptions.map((edge) => (
                        <EdgeOptionRow
                          key={edge.id}
                          edgeOption={edge}
                          isSelected={selectedEdgeOption === edge.id}
                          isDefault={defaultEdgeForMaterial?.id === edge.id}
                          onSelect={() => handleEdgeSelect(edge.id)}
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* 5. Plate Dimensions */}
          <Card className={!isDimensionsUnlocked ? "opacity-50 pointer-events-none" : ""}>
            <Collapsible
              open={dimensionsOpen}
              onOpenChange={(open) => {
                if (isDimensionsUnlocked) setDimensionsOpen(open)
              }}
            >
              <CollapsibleTrigger asChild>
                <CardHeader
                  className={`cursor-pointer transition-colors ${isDimensionsUnlocked ? "hover:bg-gray-50" : "bg-gray-100"}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <CardTitle className="text-lg">5. {t("orderPlates.plateDimensions")}</CardTitle>
                      {/* </CHANGE> */}
                      {plates.length > 0 && (
                        <Badge variant="secondary" className="ml-2">
                          {plates.length} {t("orderPlates.plate")}
                          {plates.length !== 1 ? "s" : ""}
                          {/* </CHANGE> */}
                        </Badge>
                      )}
                    </div>
                    {dimensionsOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  {!selectedEdgeOption ? (
                    <div className="text-center text-gray-500 py-4">{t("orderPlates.firstSelectEdge")}</div>
                    /* </CHANGE> */
                  ) : (
                    <>
                      {/* Header - Removed Del column */}
                      <div className="grid grid-cols-6 lg:grid-cols-9 gap-3 text-xs font-medium text-gray-600 border-b pb-2 mb-3">
                        <div className="col-span-1 text-center">{t("orderPlates.position")}</div>
                        <div className="col-span-1 lg:col-span-2 text-center font-semibold">{t("orderPlates.qty")}</div>
                        {/* </CHANGE> */}
                        <div className="col-span-2 lg:col-span-2 text-center">
                          <div>{t("orderPlates.length")}</div>
                          <div className="text-xs text-gray-500 mt-1">
                            {t("orderPlates.minMax", { min: "50", max: String(selectedMaterialData?.length || 2440) })}
                          </div>
                        </div>
                        <div className="col-span-2 lg:col-span-2 text-center">
                          <div>{t("orderPlates.width")}</div>
                          <div className="text-xs text-gray-500 mt-1">
                            {t("orderPlates.minMax", { min: "50", max: String(selectedMaterialData?.width || 1220) })}
                          </div>
                        </div>
                        <div className="hidden lg:block lg:col-span-2 text-center">{t("orderPlates.notes")}</div>
                      </div>
                      {/* </CHANGE> */}

                      {/* Plate Rows */}
                      {plates.map((plate) => (
                        <div
                          key={plate.id}
                          className={`py-3 border-b border-gray-100 cursor-pointer transition-colors ${
                            selectedPlateId === plate.id ? "bg-blue-50 border-blue-200" : "hover:bg-gray-50"
                          }`}
                          onClick={() => setSelectedPlateId(plate.id)}
                        >
                          {/* Mobile layout: Two rows */}
                          <div className="lg:hidden">
                            <div className="grid grid-cols-7 gap-3 items-start mb-2">
                              {/* Position - col-1 */}
                              <div className="col-span-1 flex justify-center pt-1">
                                <Badge
                                  variant={selectedPlateId === plate.id ? "default" : "outline"}
                                  className="text-xs"
                                >
                                  {plate.position}
                                </Badge>
                              </div>

                              {/* Quantity - col-2 */}
                              <div className="col-span-2">
                                <div className="relative">
                                  <button
                                    type="button"
                                    className="absolute left-1 top-1/2 -translate-y-1/2 z-10 text-gray-600 hover:text-gray-900 font-bold text-lg"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      updatePlate(plate.id, "quantity", Math.max(1, plate.quantity - 1))
                                    }}
                                  >
                                    −
                                  </button>
                                  <Input
                                    type="number"
                                    min="1"
                                    value={plate.quantity}
                                    onChange={(e) =>
                                      updatePlate(
                                        plate.id,
                                        "quantity",
                                        Math.max(1, Number.parseInt(e.target.value) || 1),
                                      )
                                    }
                                    className="h-8 w-full text-xs text-center px-7 font-medium [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setSelectedPlateId(plate.id)
                                    }}
                                    readOnly={isMobile}
                                  />
                                  <button
                                    type="button"
                                    className="absolute right-1 top-1/2 -translate-y-1/2 z-10 text-gray-600 hover:text-gray-900 font-bold text-lg"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      updatePlate(plate.id, "quantity", plate.quantity + 1)
                                    }}
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                              {/* </CHANGE> */}

                              {/* Length input - col-2 */}
                              <div className="col-span-2">
                                <Input
                                  type="number"
                                  min="50"
                                  max={selectedMaterialData?.length || 2440}
                                  value={plate.length}
                                  onChange={(e) => {
                                    const value = e.target.value === "" ? "" : Number.parseInt(e.target.value)
                                    updatePlate(plate.id, "length", value)
                                  }}
                                  onFocus={(e) => e.target.select()}
                                  onBlur={(e) => {
                                    const value = Number.parseInt(e.target.value) || 0
                                    const maxLength = selectedMaterialData?.length || 2440
                                    const clampedValue = Math.min(Math.max(value, 50), maxLength)
                                    if (value !== clampedValue) {
                                      updatePlate(plate.id, "length", clampedValue)
                                    }
                                  }}
                                  className={`h-8 lg:h-12 text-xs lg:text-base text-center px-2 lg:px-3 font-medium border-2 focus:ring-2 focus:ring-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                                    plate.length < 50 || plate.length > (selectedMaterialData?.length || 2440)
                                      ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                                      : "border-gray-300 focus:border-blue-500"
                                  }`}
                                  placeholder={t("orderPlates.mm")}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSelectedPlateId(plate.id)
                                  }}
                                />
                              </div>

                              {/* Width input - col-2 */}
                              <div className="col-span-2">
                                <Input
                                  type="number"
                                  min="50"
                                  max={selectedMaterialData?.width || 1220}
                                  value={plate.width}
                                  onChange={(e) => {
                                    const value = e.target.value === "" ? "" : Number.parseInt(e.target.value)
                                    updatePlate(plate.id, "width", value)
                                  }}
                                  onFocus={(e) => e.target.select()}
                                  onBlur={(e) => {
                                    const value = Number.parseInt(e.target.value) || 0
                                    const maxWidth = selectedMaterialData?.width || 1220
                                    const clampedValue = Math.min(Math.max(value, 50), maxWidth)
                                    if (value !== clampedValue) {
                                      updatePlate(plate.id, "width", clampedValue)
                                    }
                                  }}
                                  className={`h-8 lg:h-12 text-xs lg:text-base text-center px-2 lg:px-3 font-medium border-2 focus:ring-2 focus:ring-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                                    plate.width < 50 || plate.width > (selectedMaterialData?.width || 1220)
                                      ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                                      : "border-gray-300 focus:border-blue-500"
                                  }`}
                                  placeholder={t("orderPlates.mm")}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSelectedPlateId(plate.id)
                                  }}
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-7 gap-3 items-start">
                              {/* Delete button - col-1, under # */}
                              <div className="col-span-1 flex justify-center">
                                <Button
                                  variant="destructive"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    removePlate(plate.id)
                                  }}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>

                              {/* Notes field - col-2 */}
                              <div className="col-span-2">
                                <Input
                                  type="text"
                                  value={plate.notes}
                                  onChange={(e) => updatePlate(plate.id, "notes", e.target.value)}
                                  className="h-8 w-full text-xs"
                                  placeholder="Notes"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSelectedPlateId(plate.id)
                                  }}
                                />
                                {/* </CHANGE> */}
                              </div>

                              {/* Length edges - col-2, under length input */}
                              <div className="col-span-2">
                                <div className="flex gap-1 justify-center">
                                  <EdgeIcon
                                    isSelected={(plate.lengthEdges & 1) !== 0}
                                    onClick={() => {
                                      const newEdges = plate.lengthEdges ^ 1
                                      updatePlate(plate.id, "lengthEdges", newEdges)
                                    }}
                                    orientation="horizontal"
                                    edgePosition="first"
                                  />
                                  <EdgeIcon
                                    isSelected={(plate.lengthEdges & 2) !== 0}
                                    onClick={() => {
                                      const newEdges = plate.lengthEdges ^ 2
                                      updatePlate(plate.id, "lengthEdges", newEdges)
                                    }}
                                    orientation="horizontal"
                                    edgePosition="second"
                                  />
                                </div>
                              </div>

                              {/* Width edges - col-2, under width input */}
                              <div className="col-span-2">
                                <div className="flex gap-1 justify-center">
                                  <EdgeIcon
                                    isSelected={(plate.widthEdges & 1) !== 0}
                                    onClick={() => {
                                      const newEdges = plate.widthEdges ^ 1
                                      updatePlate(plate.id, "widthEdges", newEdges)
                                    }}
                                    orientation="vertical"
                                    edgePosition="first"
                                  />
                                  <EdgeIcon
                                    isSelected={(plate.widthEdges & 2) !== 0}
                                    onClick={() => {
                                      const newEdges = plate.widthEdges ^ 2
                                      updatePlate(plate.id, "widthEdges", newEdges)
                                    }}
                                    orientation="vertical"
                                    edgePosition="second"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Desktop layout: Single row with edges under inputs */}
                          <div className="hidden lg:grid lg:grid-cols-9 gap-3 items-start mt-1">
                            {/* Position badge - col-1 */}
                            <div className="col-span-1 flex justify-center pt-1">
                              <Badge variant={selectedPlateId === plate.id ? "default" : "outline"} className="text-xs">
                                {plate.position}
                              </Badge>
                            </div>

                            {/* Quantity - col-2 */}
                            <div className="col-span-2">
                              <div className="relative">
                                <button
                                  type="button"
                                  className="absolute left-1 top-1/2 -translate-y-1/2 z-10 text-gray-600 hover:text-gray-900 font-bold text-lg"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    updatePlate(plate.id, "quantity", Math.max(1, plate.quantity - 1))
                                  }}
                                >
                                  −
                                </button>
                                <Input
                                  type="number"
                                  min="1"
                                  value={plate.quantity}
                                  onChange={(e) =>
                                    updatePlate(plate.id, "quantity", Math.max(1, Number.parseInt(e.target.value) || 1))
                                  }
                                  className="h-12 w-full text-base text-center px-7 font-medium [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none cursor-default md:cursor-text"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSelectedPlateId(plate.id)
                                  }}
                                  readOnly
                                />
                                <button
                                  type="button"
                                  className="absolute right-1 top-1/2 -translate-y-1/2 z-10 text-gray-600 hover:text-gray-900 font-bold text-lg"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    updatePlate(plate.id, "quantity", plate.quantity + 1)
                                  }}
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            {/* Length input - col-2 */}
                            <div className="col-span-2">
                              <Input
                                type="number"
                                min="50"
                                max={selectedMaterialData?.length || 2440}
                                value={plate.length}
                                onChange={(e) => {
                                  const value = e.target.value === "" ? "" : Number.parseInt(e.target.value)
                                  updatePlate(plate.id, "length", value)
                                }}
                                onFocus={(e) => e.target.select()}
                                onBlur={(e) => {
                                  const value = Number.parseInt(e.target.value) || 0
                                  const maxLength = selectedMaterialData?.length || 2440
                                  const clampedValue = Math.min(Math.max(value, 50), maxLength)
                                  if (value !== clampedValue) {
                                    updatePlate(plate.id, "length", clampedValue)
                                  }
                                }}
                                className={`h-12 text-base text-center px-3 font-medium border-2 focus:ring-2 focus:ring-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                                  plate.length < 50 || plate.length > (selectedMaterialData?.length || 2440)
                                    ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                                    : "border-gray-300 focus:border-blue-500"
                                }`}
                                placeholder="mm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setSelectedPlateId(plate.id)
                                }}
                              />
                            </div>

                            {/* Width input - col-2 */}
                            <div className="col-span-2">
                              <Input
                                type="number"
                                min="50"
                                max={selectedMaterialData?.width || 1220}
                                value={plate.width}
                                onChange={(e) => {
                                  const value = e.target.value === "" ? "" : Number.parseInt(e.target.value)
                                  updatePlate(plate.id, "width", value)
                                }}
                                onFocus={(e) => e.target.select()}
                                onBlur={(e) => {
                                  const value = Number.parseInt(e.target.value) || 0
                                  const maxWidth = selectedMaterialData?.width || 1220
                                  const clampedValue = Math.min(Math.max(value, 50), maxWidth)
                                  if (value !== clampedValue) {
                                    updatePlate(plate.id, "width", clampedValue)
                                  }
                                }}
                                className={`h-12 text-base text-center px-3 font-medium border-2 focus:ring-2 focus:ring-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                                  plate.width < 50 || plate.width > (selectedMaterialData?.width || 1220)
                                    ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                                    : "border-gray-300 focus:border-blue-500"
                                }`}
                                placeholder="mm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setSelectedPlateId(plate.id)
                                }}
                              />
                            </div>

                            {/* Notes - col-2 */}
                            <div className="col-span-2">
                              <Input
                                type="text"
                                value={plate.notes}
                                onChange={(e) => updatePlate(plate.id, "notes", e.target.value)}
                                className="h-12 w-full text-base"
                                placeholder="Notes"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setSelectedPlateId(plate.id)
                                }}
                              />
                              {/* </CHANGE> */}
                            </div>
                          </div>

                          {/* Desktop layout: Second row with delete button and edge icons */}
                          <div className="hidden lg:grid lg:grid-cols-9 gap-3 items-start mt-1">
                            {/* Delete button - under # column */}
                            <div className="col-span-1 flex justify-center">
                              <Button
                                variant="destructive"
                                size="icon"
                                className="h-8 w-8"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  removePlate(plate.id)
                                }}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>

                            {/* Empty space under Qty */}
                            <div className="col-span-2"></div>
                            {/* </CHANGE> */}

                            {/* Length edges - under length input */}
                            <div className="col-span-2">
                              <div className="flex gap-1 justify-center">
                                <EdgeIcon
                                  isSelected={(plate.lengthEdges & 1) !== 0}
                                  onClick={() => {
                                    const newEdges = plate.lengthEdges ^ 1
                                    updatePlate(plate.id, "lengthEdges", newEdges)
                                  }}
                                  orientation="horizontal"
                                  edgePosition="first"
                                />
                                <EdgeIcon
                                  isSelected={(plate.lengthEdges & 2) !== 0}
                                  onClick={() => {
                                    const newEdges = plate.lengthEdges ^ 2
                                    updatePlate(plate.id, "lengthEdges", newEdges)
                                  }}
                                  orientation="horizontal"
                                  edgePosition="second"
                                />
                              </div>
                            </div>

                            {/* Width edges - under width input */}
                            <div className="col-span-2">
                              <div className="flex gap-1 justify-center">
                                <EdgeIcon
                                  isSelected={(plate.widthEdges & 1) !== 0}
                                  onClick={() => {
                                    const newEdges = plate.widthEdges ^ 1
                                    updatePlate(plate.id, "widthEdges", newEdges)
                                  }}
                                  orientation="vertical"
                                  edgePosition="first"
                                />
                                <EdgeIcon
                                  isSelected={(plate.widthEdges & 2) !== 0}
                                  onClick={() => {
                                    const newEdges = plate.widthEdges ^ 2
                                    updatePlate(plate.id, "widthEdges", newEdges)
                                  }}
                                  orientation="vertical"
                                  edgePosition="second"
                                />
                              </div>
                            </div>

                            {/* Empty space under Notes */}
                            <div className="col-span-3"></div>
                          </div>
                          {/* </CHANGE> */}
                        </div>
                      ))}

                      {/* Add Plate Button */}
                      <Button onClick={addPlate} variant="outline" className="w-full mt-4 bg-transparent">
                        <Plus className="w-4 h-4 mr-2" />
                        {t("orderPlates.addPlate")}
                        {/* </CHANGE> */}
                      </Button>
                    </>
                  )}
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </div>

        {selectedMaterial && selectedThickness > 0 && plates.some((p) => p.length > 0 && p.width > 0) && (
          <div className="col-span-1 order-3 lg:hidden">
            <Card className="border-green-200 bg-green-50">
              <CardContent className="p-4">
                <div className="space-y-3">
                  {/* Mobile Layout - 2x2 grid */}
                  <div>
                    {/* Top Row - Material and Edge */}
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="text-center">
                        <div className="text-xs text-gray-500 font-medium mb-1">{t("orderPlates.material")}</div>
                        <div className="text-sm text-gray-700 font-medium truncate" title={selectedMaterialData?.name}>
                          {selectedMaterialData?.name && selectedMaterialData.name.length > 12
                            ? selectedMaterialData.name.substring(0, 12) + "..."
                            : selectedMaterialData?.name}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-gray-500 font-medium mb-1">{t("orderPlates.edge")}</div>
                        <div className="text-sm text-gray-700 font-medium truncate" title={selectedEdgeData?.name}>
                          {selectedEdgeData?.name && selectedEdgeData.name.length > 12
                            ? selectedEdgeData.name.substring(0, 12) + "..."
                            : selectedEdgeData?.name}
                        </div>
                      </div>
                    </div>

                    {/* Bottom Row - Thickness and Plates */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="text-center">
                        <div className="text-xs text-gray-500 font-medium mb-1">{t("orderPlates.thickness")}</div>
                        <div className="text-sm text-gray-700 font-medium">{selectedThickness}mm</div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-gray-500 font-medium mb-1">{t("orderPlates.plates")}</div>
                        <div className="text-sm text-gray-700 font-medium">{calculateTotalPlates()}</div>
                      </div>
                    </div>
                  </div>

                  {/* Price and Action */}
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-green-200">
                    <div className="text-lg font-bold text-green-600 sm:flex-1">
                      {formatPrice(calculateTotalPrice(plates, selectedMaterialData, selectedEdgeData))}
                    </div>
                    <Button
                      onClick={handleAddToCart}
                      disabled={!selectedMaterial || !selectedEdgeOption || plates.length === 0 || isAddedToCart}
                      className={`w-full sm:flex-1 transition-all duration-200 ${isAddedToCart ? "opacity-60" : ""}`}
                      size="lg"
                    >
                      {isEditing ? t("orderPlates.updateCart") : t("orderPlates.addToCart")}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

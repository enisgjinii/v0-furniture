"use client"

import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import { getPatternsByCategory } from "@/utils/pattern-service"
import { MATERIAL_CATEGORIES } from "@/constants/furniture-constants"
import type { Pattern } from "@/types/pattern-types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChevronDown, Palette, Star, TrendingUp } from "lucide-react"

interface ColorSquaresProps {
  selectedPatternId: string | null
  onSelectPattern: (pattern: Pattern) => void
  categoryFilter?: string
  showPopularFirst?: boolean
}

export function ColorSquares({ 
  selectedPatternId, 
  onSelectPattern, 
  categoryFilter,
  showPopularFirst = false 
}: ColorSquaresProps) {
  const [patterns, setPatterns] = useState<Pattern[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [showSubcategories, setShowSubcategories] = useState(false)

  // Convert material categories to patterns
  const convertMaterialsToPatterns = () => {
    const allPatterns: Pattern[] = []
    
    MATERIAL_CATEGORIES.forEach((category) => {
      category.options.forEach((option) => {
        const pattern: Pattern = {
          id: `${category.id}-${option.id}`,
          name: option.name,
          color: option.color,
          finishType: category.id,
          category: category.id,
          thumbnail_url: null,
          description: option.description,
          price: option.price,
          // Add new properties for enhanced functionality
          popularity: (option as any).popularity || 50,
          subcategory: (option as any).subcategory,
        }
        allPatterns.push(pattern)
      })
    })
    
    return allPatterns
  }

  useEffect(() => {
    const loadPatterns = async () => {
      try {
        setLoading(true)
        
        // First, try to load patterns from the database
        let fetchedPatterns: Pattern[] = []
        
        try {
          const category = categoryFilter || "solid-wood"
          console.log(`Loading patterns for category: ${category}`)
          fetchedPatterns = await getPatternsByCategory(category)
          console.log(`Received ${fetchedPatterns.length} patterns from database`)
        } catch (dbError) {
          console.warn("Database patterns not available:", dbError)
        }

        // Always include patterns from static material categories
        const staticPatterns = convertMaterialsToPatterns()
        console.log(`Generated ${staticPatterns.length} patterns from static materials`)

        // Combine database and static patterns, avoiding duplicates
        const allPatterns = [...fetchedPatterns]
        staticPatterns.forEach((staticPattern) => {
          if (!allPatterns.find((p) => p.id === staticPattern.id)) {
            allPatterns.push(staticPattern)
          }
        })

        // Filter by category if specified
        const filteredPatterns = categoryFilter && categoryFilter !== "all" 
          ? allPatterns.filter((p) => p.category === categoryFilter)
          : allPatterns

        // Sort patterns
        const sortedPatterns = showPopularFirst 
          ? filteredPatterns.sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
          : filteredPatterns.sort((a, b) => a.name.localeCompare(b.name))

        console.log(`Final patterns count: ${sortedPatterns.length}`)
        setPatterns(sortedPatterns)
        setError(null)
      } catch (err) {
        console.error("Error loading patterns:", err)
        setError("Failed to load materials")
        
        // Provide minimal fallback patterns
        const fallbackPatterns = convertMaterialsToPatterns().slice(0, 8)
        setPatterns(fallbackPatterns)
      } finally {
        setLoading(false)
      }
    }

    loadPatterns()
  }, [categoryFilter, showPopularFirst])

  // Filter patterns by selected category
  const getFilteredPatterns = () => {
    if (selectedCategory === "all") return patterns
    return patterns.filter((p) => p.category === selectedCategory)
  }

  // Get available categories from patterns
  const getAvailableCategories = () => {
    const categories = MATERIAL_CATEGORIES.map((cat) => ({
      id: cat.id,
      name: cat.name,
      count: patterns.filter((p) => p.category === cat.id).length
    }))
    return [{ id: "all", name: "All Categories", count: patterns.length }, ...categories]
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-gray-400" />
          <div className="h-4 bg-gray-200 animate-pulse rounded w-32"></div>
        </div>
        <div className="grid grid-cols-6 gap-3">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="group">
              <div className="w-16 h-16 bg-gray-200 animate-pulse rounded-lg mb-2"></div>
              <div className="h-3 bg-gray-200 animate-pulse rounded w-full"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-sm text-red-600 font-medium">Error loading colors</p>
        <p className="text-xs text-red-500 mt-1">{error}</p>
      </div>
    )
  }

  const filteredPatterns = getFilteredPatterns()
  const availableCategories = getAvailableCategories()

  return (
    <div className="space-y-4">
      {/* Header with category filter */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium text-gray-700">
            {filteredPatterns.length} Colors Available
          </span>
        </div>
        
        {showPopularFirst && (
          <Badge variant="secondary" className="text-xs">
            <Star className="w-3 h-3 mr-1" />
            Popular First
          </Badge>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {availableCategories.map((category) => (
          <Button
            key={category.id}
            variant={selectedCategory === category.id ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(category.id)}
            className="text-xs h-7 px-2"
          >
            {category.name}
            <Badge variant="secondary" className="ml-1 text-[10px] px-1">
              {category.count}
            </Badge>
          </Button>
        ))}
      </div>

      {/* Color Grid */}
      <div className="grid grid-cols-6 gap-3 max-h-80 overflow-y-auto pr-2">
        {filteredPatterns.map((pattern) => {
          const isSelected = selectedPatternId === pattern.id
          const popularity = pattern.popularity || 0
          
          return (
            <div key={pattern.id} className="group">
              <button
                onClick={() => onSelectPattern(pattern)}
                className={cn(
                  "relative w-16 h-16 rounded-lg border-2 transition-all duration-200",
                  "hover:scale-105 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/50",
                  isSelected 
                    ? "border-primary scale-105 shadow-lg ring-2 ring-primary/20" 
                    : "border-gray-200 hover:border-gray-300"
                )}
                aria-label={`Select ${pattern.name}`}
                title={`${pattern.name} - ${pattern.description || 'Premium finish'}`}
              >
                {/* Color/Pattern Display */}
                {pattern.thumbnail_url || (pattern as any).texture_url ? (
                  <img
                    src={(pattern.thumbnail_url || (pattern as any).texture_url) as string}
                    alt={pattern.name}
                    className="w-full h-full object-cover rounded-md"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement
                      target.style.display = 'none'
                      target.nextElementSibling?.classList.remove('hidden')
                    }}
                  />
                ) : null}
                <div 
                  className={cn(
                    "w-full h-full rounded-md",
                    pattern.thumbnail_url || (pattern as any).texture_url ? "hidden" : ""
                  )}
                  style={{ backgroundColor: pattern.color || "#CCCCCC" }}
                />
                
                {/* Selection Indicator */}
                {isSelected && (
                  <div className="absolute inset-0 bg-primary/20 rounded-md flex items-center justify-center">
                    <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-white rounded-full" />
                    </div>
                  </div>
                )}
                
                {/* Popularity Indicator */}
                {popularity > 80 && (
                  <div className="absolute -top-1 -right-1">
                    <div className="w-4 h-4 bg-orange-400 rounded-full flex items-center justify-center">
                      <TrendingUp className="w-2 h-2 text-white" />
                    </div>
                  </div>
                )}
              </button>
              
              {/* Pattern Name */}
              <div className="mt-2 text-center">
                <p className="text-xs font-medium text-gray-700 truncate" title={pattern.name}>
                  {pattern.name}
                </p>
                {pattern.price && (
                  <p className="text-[10px] text-gray-500">
                    +{((pattern.price - 1) * 100).toFixed(0)}%
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
      
      {filteredPatterns.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Palette className="w-8 h-8 mx-auto mb-2 text-gray-300" />
          <p className="text-sm">No colors available for this category</p>
        </div>
      )}
    </div>
  )
}

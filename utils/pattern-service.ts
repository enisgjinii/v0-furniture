import { supabase } from "@/lib/supabase"
import { MATERIAL_CATEGORIES } from "@/constants/furniture-constants"
import type { Pattern as PatternType, PatternCategory as PatternCategoryType } from "@/types/pattern-types"

// Re-export types for backwards compatibility
export type Pattern = PatternType
export type PatternCategory = PatternCategoryType

class PatternService {
  private patterns: Pattern[] = []
  private categories: PatternCategory[] = [
    { id: "premium-decor", name: "Premium Decor", description: "High-quality melamine finishes" },
    { id: "wood-veneer", name: "Wood Veneer", description: "Natural wood grain patterns" },
    { id: "high-gloss", name: "High Gloss", description: "Glossy acrylic finishes" },
    { id: "matte-textured", name: "Matte & Textured", description: "Sophisticated non-reflective surfaces" },
    { id: "solid-wood", name: "Solid Wood", description: "Real wood materials" },
    { id: "fabric", name: "Fabric Patterns", description: "Textile and fabric patterns" },
    { id: "metal", name: "Metal Finishes", description: "Metallic surface patterns" },
  ]

  // Convert material categories to patterns
  private convertMaterialsToPatterns(): Pattern[] {
    const patterns: Pattern[] = []
    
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
          popularity: (option as any).popularity || 50,
          subcategory: (option as any).subcategory,
        }
        patterns.push(pattern)
      })
    })
    
    return patterns
  }

  // Load patterns from database with fallback to static materials
  private async loadPatterns(): Promise<void> {
    try {
      // Always start with static patterns
      const staticPatterns = this.convertMaterialsToPatterns()
      this.patterns = [...staticPatterns]

      // Try to load additional patterns from database if available
      if (supabase) {
        try {
          const { data: dbPatterns, error } = await supabase
            .from('patterns')
            .select('*')
            .eq('active', true)
            .order('name')

          if (!error && dbPatterns && Array.isArray(dbPatterns)) {
            console.log(`[PatternService] Loaded ${dbPatterns.length} patterns from database`)
            
            // Convert database patterns and add them if they don't exist
            dbPatterns.forEach((dbPattern) => {
              const existingPattern = this.patterns.find(p => p.id === dbPattern.id)
              if (!existingPattern) {
                const pattern: Pattern = {
                  id: dbPattern.id,
                  name: dbPattern.name || 'Unnamed Pattern',
                  color: dbPattern.color_hex || dbPattern.color || '#CCCCCC',
                  finishType: dbPattern.finish_type || dbPattern.category || 'solid-wood',
                  category: dbPattern.category || 'solid-wood',
                  thumbnail_url: dbPattern.thumbnail_url,
                  texture_url: dbPattern.texture_url,
                  description: dbPattern.description,
                  price: dbPattern.price_factor || 1.0,
                  popularity: dbPattern.popularity || 50,
                  subcategory: dbPattern.subcategory,
                  created_at: dbPattern.created_at,
                  updated_at: dbPattern.updated_at,
                }
                this.patterns.push(pattern)
              }
            })
          }
        } catch (dbError) {
          console.warn('[PatternService] Database patterns not available:', dbError)
        }
      }

      console.log(`[PatternService] Total patterns loaded: ${this.patterns.length}`)
    } catch (error) {
      console.error('[PatternService] Error loading patterns:', error)
      // Fallback to static patterns only
      this.patterns = this.convertMaterialsToPatterns()
    }
  }

  async getPatterns(): Promise<Pattern[]> {
    if (this.patterns.length === 0) {
      await this.loadPatterns()
    }
    return this.patterns
  }

  async getPatternById(id: string): Promise<Pattern | null> {
    if (this.patterns.length === 0) {
      await this.loadPatterns()
    }
    return this.patterns.find((pattern) => pattern.id === id) || null
  }

  async getPatternsByCategory(categoryId: string): Promise<Pattern[]> {
    if (this.patterns.length === 0) {
      await this.loadPatterns()
    }
    
    // If requesting 'all' or empty category, return all patterns
    if (!categoryId || categoryId === 'all') {
      return this.patterns
    }
    
    return this.patterns.filter((pattern) => 
      pattern.category === categoryId || 
      pattern.finishType === categoryId
    )
  }

  async getCategories(): Promise<PatternCategory[]> {
    return this.categories
  }

  // Get patterns by subcategory
  async getPatternsBySubcategory(categoryId: string, subcategoryId: string): Promise<Pattern[]> {
    if (this.patterns.length === 0) {
      await this.loadPatterns()
    }
    
    return this.patterns.filter((pattern) => 
      pattern.category === categoryId && pattern.subcategory === subcategoryId
    )
  }

  // Get popular patterns
  async getPopularPatterns(limit: number = 10): Promise<Pattern[]> {
    if (this.patterns.length === 0) {
      await this.loadPatterns()
    }
    
    return this.patterns
      .filter((pattern) => (pattern.popularity || 0) > 70)
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, limit)
  }

  // Search patterns by name or description
  async searchPatterns(query: string): Promise<Pattern[]> {
    if (this.patterns.length === 0) {
      await this.loadPatterns()
    }
    
    const lowerQuery = query.toLowerCase()
    return this.patterns.filter((pattern) => 
      pattern.name.toLowerCase().includes(lowerQuery) ||
      (pattern.description && pattern.description.toLowerCase().includes(lowerQuery))
    )
  }

  // Force reload patterns from database
  async reloadPatterns(): Promise<void> {
    this.patterns = []
    await this.loadPatterns()
  }

  async addPattern(pattern: Omit<Pattern, "id">): Promise<Pattern> {
    const newPattern: Pattern = {
      ...pattern,
      id: `pattern_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    }
    
    // Try to add to database if available
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('patterns')
          .insert([{
            id: newPattern.id,
            name: newPattern.name,
            color_hex: newPattern.color,
            category: newPattern.category,
            finish_type: newPattern.finishType,
            thumbnail_url: newPattern.thumbnail_url,
            texture_url: newPattern.texture_url,
            description: newPattern.description,
            price_factor: newPattern.price,
            popularity: newPattern.popularity,
            subcategory: newPattern.subcategory,
            active: true,
          }])
          .select()
          .single()
        
        if (!error && data) {
          console.log('[PatternService] Pattern added to database:', data.id)
        }
      } catch (dbError) {
        console.warn('[PatternService] Could not add pattern to database:', dbError)
      }
    }
    
    this.patterns.push(newPattern)
    return newPattern
  }

  async updatePattern(id: string, updates: Partial<Pattern>): Promise<Pattern | null> {
    const index = this.patterns.findIndex((pattern) => pattern.id === id)
    if (index === -1) return null

    this.patterns[index] = { ...this.patterns[index], ...updates }
    
    // Try to update in database if available
    if (supabase) {
      try {
        const { error } = await supabase
          .from('patterns')
          .update({
            name: updates.name,
            color_hex: updates.color,
            category: updates.category,
            finish_type: updates.finishType,
            thumbnail_url: updates.thumbnail_url,
            texture_url: updates.texture_url,
            description: updates.description,
            price_factor: updates.price,
            popularity: updates.popularity,
            subcategory: updates.subcategory,
            updated_at: new Date().toISOString(),
          })
          .eq('id', id)
        
        if (!error) {
          console.log('[PatternService] Pattern updated in database:', id)
        }
      } catch (dbError) {
        console.warn('[PatternService] Could not update pattern in database:', dbError)
      }
    }
    
    return this.patterns[index]
  }

  async deletePattern(id: string): Promise<boolean> {
    const index = this.patterns.findIndex((pattern) => pattern.id === id)
    if (index === -1) return false

    // Try to delete from database if available
    if (supabase) {
      try {
        const { error } = await supabase
          .from('patterns')
          .update({ active: false })
          .eq('id', id)
        
        if (!error) {
          console.log('[PatternService] Pattern deactivated in database:', id)
        }
      } catch (dbError) {
        console.warn('[PatternService] Could not deactivate pattern in database:', dbError)
      }
    }

    this.patterns.splice(index, 1)
    return true
  }

  // Helper method to get patterns with fallback to static materials
  static async getPatternsByCategory(categoryId: string): Promise<Pattern[]> {
    return patternService.getPatternsByCategory(categoryId)
  }

  // Helper method to get all patterns
  static async getAllPatterns(): Promise<Pattern[]> {
    return patternService.getPatterns()
  }

  // Helper method to get popular patterns
  static async getPopular(limit?: number): Promise<Pattern[]> {
    return patternService.getPopularPatterns(limit)
  }
}

// Export singleton instance
export const patternService = new PatternService()

// Convenience functions for easier usage
export const getPatterns = () => patternService.getPatterns()
export const getPatternById = (id: string) => patternService.getPatternById(id)
export const getPatternsByCategory = (categoryId: string) => patternService.getPatternsByCategory(categoryId)
export const getPatternsBySubcategory = (categoryId: string, subcategoryId: string) => 
  patternService.getPatternsBySubcategory(categoryId, subcategoryId)
export const getPopularPatterns = (limit?: number) => patternService.getPopularPatterns(limit)
export const searchPatterns = (query: string) => patternService.searchPatterns(query)
export const getCategories = () => patternService.getCategories()
export const reloadPatterns = () => patternService.reloadPatterns()

export default patternService

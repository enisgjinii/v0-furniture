import type { Pattern, PatternCategory } from "@/types/pattern-types"

class PatternService {
  private patterns: Pattern[] = []
  private categories: PatternCategory[] = [
    { id: "wood", name: "Wood Patterns", description: "Natural wood grain patterns" },
    { id: "fabric", name: "Fabric Patterns", description: "Textile and fabric patterns" },
    { id: "metal", name: "Metal Finishes", description: "Metallic surface patterns" },
    { id: "solid", name: "Solid Colors", description: "Plain color finishes" },
  ]

  async getPatterns(): Promise<Pattern[]> {
    // Return empty array for now - can be populated later
    return this.patterns
  }

  async getPatternById(id: string): Promise<Pattern | null> {
    return this.patterns.find((pattern) => pattern.id === id) || null
  }

  async getPatternsByCategory(categoryId: string): Promise<Pattern[]> {
    return this.patterns.filter((pattern) => pattern.category === categoryId)
  }

  async getCategories(): Promise<PatternCategory[]> {
    return this.categories
  }

  async addPattern(pattern: Omit<Pattern, "id">): Promise<Pattern> {
    const newPattern: Pattern = {
      ...pattern,
      id: `pattern_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
    }
    this.patterns.push(newPattern)
    return newPattern
  }

  async updatePattern(id: string, updates: Partial<Pattern>): Promise<Pattern | null> {
    const index = this.patterns.findIndex((pattern) => pattern.id === id)
    if (index === -1) return null

    this.patterns[index] = { ...this.patterns[index], ...updates }
    return this.patterns[index]
  }

  async deletePattern(id: string): Promise<boolean> {
    const index = this.patterns.findIndex((pattern) => pattern.id === id)
    if (index === -1) return false

    this.patterns.splice(index, 1)
    return true
  }
}

// Export singleton instance
export const patternService = new PatternService()
export default patternService

// Backwards-compatible named exports used across the codebase
export async function getAllPatterns() {
  return patternService.getPatterns()
}

export async function getPatternById(id: string) {
  return patternService.getPatternById(id)
}

export async function getPatternsByCategory(categoryId: string) {
  return patternService.getPatternsByCategory(categoryId)
}

export async function getPatternCategories() {
  return patternService.getCategories()
}

export async function addPattern(pattern: Omit<Pattern, "id">) {
  return patternService.addPattern(pattern)
}

export async function updatePattern(id: string, updates: Partial<Pattern>) {
  return patternService.updatePattern(id, updates)
}

export async function deletePattern(id: string) {
  return patternService.deletePattern(id)
}

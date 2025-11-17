/**
 * Utility functions for bevel configuration localStorage persistence
 * These functions help debug and verify that bevel settings are being saved correctly
 */

import type { BevelConfig } from "@/types/furniture-types"

const BEVEL_STORAGE_KEY = "furniture_bevel_config"

/**
 * Save bevel configuration to localStorage
 */
export function saveBevelConfig(furnitureId: string, bevelConfig: BevelConfig): void {
  try {
    const allConfigs = getAllBevelConfigs()
    allConfigs[furnitureId] = {
      ...bevelConfig,
      lastUpdated: Date.now(),
    }
    localStorage.setItem(BEVEL_STORAGE_KEY, JSON.stringify(allConfigs))
    console.log("[BevelStorage] Saved bevel config for", furnitureId, ":", bevelConfig)
  } catch (error) {
    console.error("[BevelStorage] Error saving bevel config:", error)
  }
}

/**
 * Load bevel configuration from localStorage
 */
export function loadBevelConfig(furnitureId: string): BevelConfig | null {
  try {
    const allConfigs = getAllBevelConfigs()
    const config = allConfigs[furnitureId]
    if (config) {
      console.log("[BevelStorage] Loaded bevel config for", furnitureId, ":", config)
      // Remove the lastUpdated timestamp before returning
      const { lastUpdated, ...bevelConfig } = config
      return bevelConfig as BevelConfig
    }
    return null
  } catch (error) {
    console.error("[BevelStorage] Error loading bevel config:", error)
    return null
  }
}

/**
 * Get all bevel configurations from localStorage
 */
export function getAllBevelConfigs(): Record<string, any> {
  try {
    const stored = localStorage.getItem(BEVEL_STORAGE_KEY)
    return stored ? JSON.parse(stored) : {}
  } catch (error) {
    console.error("[BevelStorage] Error getting all bevel configs:", error)
    return {}
  }
}

/**
 * Clear bevel configuration for a specific furniture item
 */
export function clearBevelConfig(furnitureId: string): void {
  try {
    const allConfigs = getAllBevelConfigs()
    delete allConfigs[furnitureId]
    localStorage.setItem(BEVEL_STORAGE_KEY, JSON.stringify(allConfigs))
    console.log("[BevelStorage] Cleared bevel config for", furnitureId)
  } catch (error) {
    console.error("[BevelStorage] Error clearing bevel config:", error)
  }
}

/**
 * Clear all bevel configurations
 */
export function clearAllBevelConfigs(): void {
  try {
    localStorage.removeItem(BEVEL_STORAGE_KEY)
    console.log("[BevelStorage] Cleared all bevel configs")
  } catch (error) {
    console.error("[BevelStorage] Error clearing all bevel configs:", error)
  }
}

/**
 * Debug: Print all stored bevel configurations
 */
export function debugBevelStorage(): void {
  const allConfigs = getAllBevelConfigs()
  console.log("[BevelStorage] All stored bevel configurations:")
  console.table(allConfigs)
}

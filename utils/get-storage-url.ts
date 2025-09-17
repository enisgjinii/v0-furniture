import { createClient } from "@/lib/supabase/client"

/**
 * Get public URL for a file in Supabase storage
 */
export function getStorageUrl(bucket: string, path: string): string {
  try {
    const supabase = createClient()
    const { data } = supabase.storage.from(bucket).getPublicUrl(path)
    return data.publicUrl
  } catch (error) {
    console.error(`[v0] Error getting storage URL for ${bucket}/${path}:`, error)
    // Return a fallback placeholder URL
    return `/placeholder.svg?height=400&width=600&text=${encodeURIComponent(path)}`
  }
}

/**
 * Get landing page image URLs - lazy loaded to avoid module load time issues
 */
export const landingPageImages = {
  get hero() {
    return getStorageUrl("images", "landing/furniture-configurator-demo.gif")
  },
  showcase: {
    get studyDesk() {
      return getStorageUrl("images", "landing/study desk.png")
    },
    get bedroom() {
      return getStorageUrl("images", "landing/bedroom.png")
    },
    get entertainmentCenter() {
      return getStorageUrl("images", "landing/entertainment center.png")
    },
    get modernKitchenIsland() {
      return getStorageUrl("images", "landing/modern kitchen island.png")
    },
    get walkInCloset() {
      return getStorageUrl("images", "landing/walk-in closet.png")
    },
    get bathroomSetup() {
      return getStorageUrl("images", "landing/Bathroom setup.png")
    },
  },
}

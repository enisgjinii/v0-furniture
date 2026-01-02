import { createClient } from "@/lib/supabase/client"

export interface FloorOption {
  name: string
  url: string
  displayName: string
  width?: number
  height?: number
}

/**
 * Load image dimensions from a URL
 */
async function getImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      resolve({ width: img.width, height: img.height })
    }
    img.onerror = () => {
      reject(new Error("Failed to load image"))
    }
    img.src = url
  })
}

/**
 * Fetch available floor options from Supabase storage
 * Floor images are stored in the 'images' bucket under 'builder/Floor/' path
 */
export async function getFloorOptions(): Promise<FloorOption[]> {
  try {
    const supabase = createClient()

    // List files in the builder/Floor directory
    const { data, error } = await supabase.storage.from("images").list("builder/Floor", {
      limit: 100,
      offset: 0,
    })

    if (error) {
      console.error("Error listing floor options:", error)
      return []
    }

    if (!data || data.length === 0) {
      return []
    }

    // Convert file list to floor options with public URLs
    const floorOptionsPromises = data
      .filter((file) => {
        // Only include image files
        const lowerName = file.name.toLowerCase()
        return (
          lowerName.endsWith(".jpg") ||
          lowerName.endsWith(".jpeg") ||
          lowerName.endsWith(".png") ||
          lowerName.endsWith(".webp")
        )
      })
      .map(async (file) => {
        const { data: urlData } = supabase.storage.from("images").getPublicUrl(`builder/Floor/${file.name}`)

        // Create display name from filename
        const displayName = file.name
          .replace(/\.[^/.]+$/, "") // Remove extension
          .replace(/_/g, " ") // Replace underscores with spaces
          .replace(/\b\w/g, (char) => char.toUpperCase()) // Capitalize first letter of each word

        let dimensions: { width: number; height: number } | undefined
        try {
          dimensions = await getImageDimensions(urlData.publicUrl)
        } catch (error) {
          // Silently handle dimension loading errors
        }

        return {
          name: file.name,
          url: urlData.publicUrl,
          displayName,
          width: dimensions?.width,
          height: dimensions?.height,
        }
      })

    const floorOptions = await Promise.all(floorOptionsPromises)

    const sortedOptions = floorOptions.sort((a, b) => {
      const aName = a.displayName.toLowerCase()
      const bName = b.displayName.toLowerCase()

      // Define priority order
      const getPriority = (name: string): number => {
        if (name.includes("laminate floor 1")) return 1
        if (name.includes("laminate floor 2")) return 2
        if (name.includes("wood floor")) return 3
        if (name.includes("interior tiles")) return 4
        if (name.includes("patio tiles")) return 5
        return 999 // Put any other items at the end
      }

      const aPriority = getPriority(aName)
      const bPriority = getPriority(bName)

      if (aPriority !== bPriority) {
        return aPriority - bPriority
      }

      // If same priority or both unlisted, sort alphabetically
      return a.displayName.localeCompare(b.displayName)
    })

    return sortedOptions
  } catch (error) {
    console.error("Exception fetching floor options:", error)
    return []
  }
}

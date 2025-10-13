import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing required environment variables")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

// Mapping of hardware component name patterns to GLB file names
const hardwareModelMappings = [
  { pattern: /kitchen.*leg.*60/i, glbFile: "kitchen-leg-60.glb" },
  { pattern: /kitchen.*leg.*100/i, glbFile: "kitchen-leg-100.glb" },
  { pattern: /kitchen.*leg.*120/i, glbFile: "kitchen-leg-120.glb" },
  { pattern: /round.*leg/i, glbFile: "round-leg-100.glb" },
  { pattern: /square.*leg/i, glbFile: "square-leg-100.glb" },
  { pattern: /rolling.*wheel|wheel.*diameter/i, glbFile: "rolling-wheel-48.glb" },
  { pattern: /clothes.*rail/i, glbFile: "clothes-rail.glb" },
]

async function updateHardwareUrls() {
  console.log("Fetching hardware components...")

  // Fetch all hardware components
  const { data: components, error: fetchError } = await supabase
    .from("hardware_components")
    .select("id, name, model_3d_url")

  if (fetchError) {
    console.error("Error fetching hardware components:", fetchError)
    return
  }

  console.log(`Found ${components.length} hardware components`)

  // Update each component with the correct Supabase URL
  for (const component of components) {
    // Find matching GLB file
    const mapping = hardwareModelMappings.find((m) => m.pattern.test(component.name))

    if (mapping) {
      const newUrl = `${supabaseUrl}/storage/v1/object/public/hardware-models/${mapping.glbFile}`

      console.log(`\nUpdating: ${component.name}`)
      console.log(`  Old URL: ${component.model_3d_url}`)
      console.log(`  New URL: ${newUrl}`)

      const { error: updateError } = await supabase
        .from("hardware_components")
        .update({ model_3d_url: newUrl })
        .eq("id", component.id)

      if (updateError) {
        console.error(`  ❌ Error updating ${component.name}:`, updateError)
      } else {
        console.log(`  ✅ Updated successfully`)
      }
    } else {
      console.log(`\nSkipping: ${component.name} (no matching GLB file)`)
    }
  }

  console.log("\n✅ Hardware URL update complete!")

  // Verify updates
  console.log("\nVerifying updates...")
  const { data: updated } = await supabase
    .from("hardware_components")
    .select("name, model_3d_url")
    .not("model_3d_url", "is", null)
    .order("name")

  console.log("\nUpdated hardware components:")
  updated.forEach((c) => {
    console.log(`  ${c.name}: ${c.model_3d_url}`)
  })
}

updateHardwareUrls().catch(console.error)

import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

// Direct mapping of hardware component names to GLB files
const hardwareMapping = {
  "Kitchen Leg 60mm": "kitchen-leg-60.glb",
  "Kitchen Leg 100mm": "kitchen-leg-100.glb",
  "Kitchen Leg 120mm": "kitchen-leg-120.glb",
  "Round Leg 100mm": "round-leg-100.glb",
  "Square Leg 100mm": "square-leg-100.glb",
  "Rolling Wheel Diameter 48mm": "rolling-wheel-48.glb",
  "Blazic Leg": "blazic-leg-detailed.glb",
  "Clothes Rail": "clothes-rail.glb",
  "Rail Support": "rail-support.glb",
  "Clothes Lift": "clothes-lift.glb",
}

async function updateHardwareUrls() {
  console.log("Fetching all hardware components...")

  // Get all hardware components
  const { data: components, error: fetchError } = await supabase
    .from("hardware_components")
    .select("id, name, model_3d_url")

  if (fetchError) {
    console.error("Error fetching components:", fetchError)
    return
  }

  console.log(`Found ${components.length} hardware components`)

  // Update each component
  for (const component of components) {
    // Find matching GLB file
    let glbFile = null

    for (const [componentName, fileName] of Object.entries(hardwareMapping)) {
      if (
        component.name.toLowerCase().includes(componentName.toLowerCase()) ||
        componentName.toLowerCase().includes(component.name.toLowerCase())
      ) {
        glbFile = fileName
        break
      }
    }

    if (glbFile) {
      const newUrl = `${supabaseUrl}/storage/v1/object/public/hardware-models/${glbFile}`

      console.log(`Updating "${component.name}" -> ${glbFile}`)

      const { error: updateError } = await supabase
        .from("hardware_components")
        .update({ model_3d_url: newUrl })
        .eq("id", component.id)

      if (updateError) {
        console.error(`Error updating ${component.name}:`, updateError)
      } else {
        console.log(`✓ Updated ${component.name}`)
      }
    } else {
      console.log(`⚠ No GLB file found for: ${component.name}`)
    }
  }

  // Verify updates
  console.log("\n--- Verification ---")
  const { data: updated } = await supabase.from("hardware_components").select("name, model_3d_url").order("name")

  updated.forEach((comp) => {
    console.log(`${comp.name}: ${comp.model_3d_url || "NO URL"}`)
  })
}

updateHardwareUrls()

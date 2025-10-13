import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing required environment variables")
  console.error("NEXT_PUBLIC_SUPABASE_URL:", supabaseUrl ? "Set" : "Missing")
  console.error("SUPABASE_SERVICE_ROLE_KEY:", supabaseServiceKey ? "Set" : "Missing")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

// Mapping of hardware component names/patterns to their GLB file names
const hardwareModelMappings = [
  {
    pattern: /kitchen.*leg.*60/i,
    fileName: "kitchen-leg-60.glb",
    description: "Kitchen Leg 60mm",
  },
  {
    pattern: /kitchen.*leg.*100/i,
    fileName: "kitchen-leg-100.glb",
    description: "Kitchen Leg 100mm",
  },
  {
    pattern: /kitchen.*leg.*120/i,
    fileName: "kitchen-leg-120.glb",
    description: "Kitchen Leg 120mm",
  },
  {
    pattern: /round.*leg.*100/i,
    fileName: "round-leg-100.glb",
    description: "Round Leg 100mm",
  },
  {
    pattern: /square.*leg.*100/i,
    fileName: "square-leg-100.glb",
    description: "Square Leg 100mm",
  },
  {
    pattern: /blazic.*leg/i,
    fileName: "blazic-leg-detailed.glb",
    description: "Blazic Leg",
  },
  {
    pattern: /rolling.*wheel/i,
    fileName: "rolling-wheel-diameter-48.glb",
    description: "Rolling Wheel Diameter 48mm",
  },
]

async function updateHardwareModelUrls() {
  console.log("Starting hardware model URL updates...\n")

  // Fetch all hardware components
  const { data: components, error: fetchError } = await supabase
    .from("hardware_components")
    .select("id, name, model_3d_url")

  if (fetchError) {
    console.error("Error fetching hardware components:", fetchError)
    return
  }

  console.log(`Found ${components.length} hardware components\n`)

  let updatedCount = 0
  let skippedCount = 0

  for (const component of components) {
    // Find matching mapping
    const mapping = hardwareModelMappings.find(
      (m) => m.pattern.test(component.name) || (component.model_3d_url && m.pattern.test(component.model_3d_url)),
    )

    if (!mapping) {
      console.log(`⏭️  Skipping: ${component.name} (no mapping found)`)
      skippedCount++
      continue
    }

    // Construct the Supabase storage URL
    const newUrl = `${supabaseUrl}/storage/v1/object/public/hardware-models/${mapping.fileName}`

    // Check if URL is already correct
    if (component.model_3d_url === newUrl) {
      console.log(`✓ Already correct: ${component.name}`)
      skippedCount++
      continue
    }

    // Update the component
    const { error: updateError } = await supabase
      .from("hardware_components")
      .update({ model_3d_url: newUrl })
      .eq("id", component.id)

    if (updateError) {
      console.error(`❌ Error updating ${component.name}:`, updateError)
      continue
    }

    console.log(`✅ Updated: ${component.name}`)
    console.log(`   Old: ${component.model_3d_url || "null"}`)
    console.log(`   New: ${newUrl}\n`)
    updatedCount++
  }

  console.log("\n" + "=".repeat(60))
  console.log(`Update complete!`)
  console.log(`Updated: ${updatedCount}`)
  console.log(`Skipped: ${skippedCount}`)
  console.log(`Total: ${components.length}`)
  console.log("=".repeat(60))

  // Verify the updates
  console.log("\nVerifying updates...\n")
  const { data: verifyData, error: verifyError } = await supabase
    .from("hardware_components")
    .select("name, model_3d_url")
    .not("model_3d_url", "is", null)
    .order("name")

  if (verifyError) {
    console.error("Error verifying updates:", verifyError)
    return
  }

  console.log("Current hardware components with model URLs:")
  verifyData.forEach((item) => {
    console.log(`  ${item.name}: ${item.model_3d_url}`)
  })
}

updateHardwareModelUrls().catch(console.error)

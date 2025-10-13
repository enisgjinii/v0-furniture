import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing required environment variables")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function fixHardwareModelMappings() {
  console.log("Starting hardware model mapping fix...\n")

  // Step 1: List all files in the hardware-models bucket
  console.log("Step 1: Checking files in hardware-models bucket...")
  const { data: files, error: listError } = await supabase.storage.from("hardware-models").list()

  if (listError) {
    console.error("Error listing files:", listError)
    return
  }

  console.log(`Found ${files.length} files in bucket:`)
  files.forEach((file) => console.log(`  - ${file.name}`))
  console.log()

  // Step 2: Get all hardware components from database
  console.log("Step 2: Fetching hardware components from database...")
  const { data: components, error: fetchError } = await supabase.from("hardware_components").select("*")

  if (fetchError) {
    console.error("Error fetching components:", fetchError)
    return
  }

  console.log(`Found ${components.length} hardware components in database\n`)

  // Step 3: Create mapping between component names and GLB files
  const mappings = [
    { name: "Kitchen Leg 60mm", file: "kitchen-leg-60.glb" },
    { name: "Kitchen Leg 100mm", file: "kitchen-leg-100.glb" },
    { name: "Kitchen Leg 120mm", file: "kitchen-leg-120.glb" },
    { name: "Round Leg 100mm", file: "round-leg-100.glb" },
    { name: "Square Leg 100mm", file: "square-leg-100.glb" },
    { name: "Rolling Wheel Diameter 48mm", file: "rolling-wheel-48.glb" },
    { name: "Blazic Leg", file: "blazic-leg-detailed.glb" },
  ]

  // Step 4: Update each component with correct Supabase URL
  console.log("Step 3: Updating hardware components with correct URLs...\n")

  for (const mapping of mappings) {
    // Check if file exists in bucket
    const fileExists = files.some((f) => f.name === mapping.file)

    if (!fileExists) {
      console.log(`⚠️  File not found in bucket: ${mapping.file}`)
      continue
    }

    // Get public URL for the file
    const { data: urlData } = supabase.storage.from("hardware-models").getPublicUrl(mapping.file)

    const publicUrl = urlData.publicUrl

    // Find component in database
    const component = components.find(
      (c) => c.name === mapping.name || c.name?.toLowerCase().includes(mapping.name.toLowerCase()),
    )

    if (!component) {
      console.log(`⚠️  Component not found in database: ${mapping.name}`)
      console.log(`   Creating new component...`)

      // Insert new component
      const { error: insertError } = await supabase.from("hardware_components").insert({
        name: mapping.name,
        model_3d_url: publicUrl,
        hardware_category: "base",
        is_active: true,
        description: `${mapping.name} hardware component`,
      })

      if (insertError) {
        console.log(`   ❌ Error creating component: ${insertError.message}`)
      } else {
        console.log(`   ✅ Created: ${mapping.name} → ${publicUrl}`)
      }
    } else {
      // Update existing component
      const { error: updateError } = await supabase
        .from("hardware_components")
        .update({ model_3d_url: publicUrl })
        .eq("id", component.id)

      if (updateError) {
        console.log(`❌ Error updating ${mapping.name}: ${updateError.message}`)
      } else {
        console.log(`✅ Updated: ${mapping.name} → ${publicUrl}`)
      }
    }
  }

  // Step 5: Verify updates
  console.log("\nStep 4: Verifying updates...")
  const { data: updatedComponents } = await supabase
    .from("hardware_components")
    .select("name, model_3d_url")
    .in(
      "name",
      mappings.map((m) => m.name),
    )

  console.log("\nFinal hardware component URLs:")
  updatedComponents?.forEach((c) => {
    console.log(`  ${c.name}: ${c.model_3d_url || "NOT SET"}`)
  })

  console.log("\n✅ Hardware model mapping fix complete!")
}

fixHardwareModelMappings().catch(console.error)

import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

// Hardware components to add
const hardwareComponents = [
  // Foundations
  { name: "No Base", type: "foundation", category: "base", model_3d_url: null },
  { name: "Plinth", type: "foundation", category: "base", model_3d_url: null },
  { name: "Wall-Mounted", type: "foundation", category: "base", model_3d_url: null },

  // Kitchen Legs
  {
    name: "Kitchen Leg 60mm",
    type: "leg",
    category: "base",
    height: 60,
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/kitchen-leg-60.glb`,
  },
  {
    name: "Kitchen Leg 100mm",
    type: "leg",
    category: "base",
    height: 100,
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/kitchen-leg-100.glb`,
  },
  {
    name: "Kitchen Leg 120mm",
    type: "leg",
    category: "base",
    height: 120,
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/kitchen-leg-120.glb`,
  },

  // Round Legs
  {
    name: "Round Leg 100mm",
    type: "leg",
    category: "base",
    height: 100,
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/round-leg-100.glb`,
  },

  // Square Legs
  {
    name: "Square Leg 100mm",
    type: "leg",
    category: "base",
    height: 100,
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/square-leg-100.glb`,
  },

  // Rolling Wheels
  {
    name: "Rolling Wheel 48mm",
    type: "wheel",
    category: "base",
    height: 48,
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/rolling-wheel-48.glb`,
  },

  // Closet Accessories
  { name: "Clothes Rail", type: "accessory", category: "closet", model_3d_url: null },
  { name: "Rail Support", type: "accessory", category: "closet", model_3d_url: null },
  { name: "Clothes Lift", type: "accessory", category: "closet", model_3d_url: null },

  // Kitchen Supports
  { name: "Worktop Support", type: "support", category: "kitchen", model_3d_url: null },
]

async function addHardwareComponents() {
  console.log("Adding hardware components...")

  for (const component of hardwareComponents) {
    console.log(`\nProcessing: ${component.name}`)

    // Check if component already exists
    const { data: existing } = await supabase
      .from("hardware_components")
      .select("id, name")
      .eq("name", component.name)
      .single()

    if (existing) {
      // Update existing component
      const { error } = await supabase.from("hardware_components").update(component).eq("id", existing.id)

      if (error) {
        console.error(`  ❌ Error updating ${component.name}:`, error.message)
      } else {
        console.log(`  ✅ Updated ${component.name}`)
      }
    } else {
      // Insert new component
      const { error } = await supabase.from("hardware_components").insert(component)

      if (error) {
        console.error(`  ❌ Error inserting ${component.name}:`, error.message)
      } else {
        console.log(`  ✅ Added ${component.name}`)
      }
    }
  }

  console.log("\n✅ Hardware components processing complete!")
}

addHardwareComponents().catch(console.error)

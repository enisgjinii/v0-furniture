import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing required environment variables")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

// Hardware components from the corpus builder base tab
const hardwareComponents = [
  // Foundations
  {
    name: "No Base",
    description: "Cabinet sits directly on the floor",
    hardware_category: "foundation",
    model_3d_url: null,
    specifications: {
      type: "standard",
      height: 0,
      placement: { type: "none", mount: "ground" },
      showSolidBase: false,
    },
    is_active: true,
  },
  {
    name: "Plinth Base",
    description: "Continuous plinth for a built-in look",
    hardware_category: "foundation",
    model_3d_url: null,
    specifications: {
      type: "plinth",
      height: 10,
      placement: { type: "center", mount: "ground" },
      showSolidBase: true,
    },
    dimensions: { height: 100 },
    is_active: true,
  },
  {
    name: "Wall Mounted",
    description: "Cabinet mounted to the wall with hidden brackets",
    hardware_category: "foundation",
    model_3d_url: null,
    specifications: {
      type: "wall-mounted",
      height: 0,
      placement: { type: "wall", mount: "wall" },
      showSolidBase: false,
    },
    is_active: true,
  },
  // Kitchen Legs
  {
    name: "Kitchen Leg 60mm",
    description: "Compact kitchen leg for low toe-kick applications",
    hardware_category: "leg",
    model_number: "kitchen-leg-60",
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/kitchen-leg-60.glb`,
    specifications: {
      type: "legs",
      height: 6,
      placement: { type: "corners", insetCm: 4, mount: "ground" },
      targetHeightCm: 6,
    },
    dimensions: { height: 60 },
    is_active: true,
  },
  {
    name: "Kitchen Leg 100mm",
    description: "Standard kitchen cabinet leg height",
    hardware_category: "leg",
    model_number: "kitchen-leg-100",
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/kitchen-leg-100.glb`,
    specifications: {
      type: "legs",
      height: 10,
      placement: { type: "corners", insetCm: 4, mount: "ground" },
      targetHeightCm: 10,
    },
    dimensions: { height: 100 },
    is_active: true,
  },
  {
    name: "Kitchen Leg 120mm",
    description: "Extra clearance for uneven floors or taller toe kicks",
    hardware_category: "leg",
    model_number: "kitchen-leg-120",
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/kitchen-leg-120.glb`,
    specifications: {
      type: "legs",
      height: 12,
      placement: { type: "corners", insetCm: 4, mount: "ground" },
      targetHeightCm: 12,
    },
    dimensions: { height: 120 },
    is_active: true,
  },
  // Round & Square Legs
  {
    name: "Round Leg 100mm",
    description: "Round profile leg for modern cabinetry",
    hardware_category: "leg",
    model_number: "round-leg-100",
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/round-leg-100.glb`,
    specifications: {
      type: "legs",
      height: 10,
      placement: { type: "corners", insetCm: 3, mount: "ground" },
      targetHeightCm: 10,
      heightOptionsMm: [55, 100, 150, 200, 250],
      colorOptions: ["white", "black", "silver", "inox", "chrome", "antracit"],
    },
    dimensions: { height: 100 },
    is_active: true,
  },
  {
    name: "Square Leg 100mm",
    description: "Square-profile leg with architectural lines",
    hardware_category: "leg",
    model_number: "square-leg-100",
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/square-leg-100.glb`,
    specifications: {
      type: "legs",
      height: 10,
      placement: { type: "corners", insetCm: 3, mount: "ground" },
      targetHeightCm: 10,
      heightOptionsMm: [55, 100, 150, 200, 250],
      colorOptions: ["white", "black", "silver", "inox", "chrome", "antracit"],
    },
    dimensions: { height: 100 },
    is_active: true,
  },
  // Rolling Wheels
  {
    name: "Rolling Wheel Ø48mm",
    description: "Locking caster for mobile cabinetry",
    hardware_category: "wheel",
    model_number: "rolling-wheel-48",
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/rolling-wheel-diameter-48.glb`,
    specifications: {
      type: "legs",
      height: 7,
      placement: { type: "corners", insetCm: 5, mount: "ground" },
      targetHeightCm: 7,
    },
    dimensions: { height: 70, diameter: 48 },
    is_active: true,
  },
  // Closet Accessories
  {
    name: "Clothes Rail",
    description: "Horizontal rail spanning the wardrobe interior",
    hardware_category: "accessory",
    model_number: "clothes-rail",
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/clothes-rail.glb`,
    specifications: {
      type: "standard",
      height: 0,
      placement: { type: "center", mount: "body", heightRatio: 0.85, align: "center" },
      targetHeightCm: 4,
    },
    dimensions: { height: 40 },
    is_active: true,
  },
  {
    name: "Rail Support",
    description: "Side-mounted supports for additional rail stability",
    hardware_category: "accessory",
    model_number: "clothes-rail-support",
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/clothes-rail-support.glb`,
    specifications: {
      type: "standard",
      height: 0,
      placement: { type: "left-right", insetCm: 3, mount: "body", heightRatio: 0.85, align: "center" },
      targetHeightCm: 8,
    },
    dimensions: { height: 80 },
    is_active: true,
  },
  {
    name: "Clothes Lift",
    description: "Lift-assisted rail for tall wardrobes",
    hardware_category: "accessory",
    model_number: "clothes-lift",
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/clothes-lift.glb`,
    specifications: {
      type: "standard",
      height: 0,
      placement: { type: "center", mount: "body", heightRatio: 0.95, align: "top" },
      targetHeightCm: 80,
    },
    dimensions: { height: 800 },
    is_active: true,
  },
  // Kitchen Supports
  {
    name: "Cover Support",
    description: "Support bracket for kitchen countertop runs",
    hardware_category: "support",
    model_number: "kitchen-cover-support",
    model_3d_url: `${supabaseUrl}/storage/v1/object/public/hardware-models/kitchen-cover-support.glb`,
    specifications: {
      type: "standard",
      height: 0,
      placement: { type: "front-back", insetCm: 4, mount: "body", heightRatio: 0.05, align: "bottom" },
      targetHeightCm: 6,
    },
    dimensions: { height: 60 },
    is_active: true,
  },
]

async function seedHardwareComponents() {
  console.log("🚀 Starting hardware components seed...\n")

  let inserted = 0
  let updated = 0
  let failed = 0

  for (const component of hardwareComponents) {
    try {
      console.log(`Processing: ${component.name}`)

      // Check if component already exists
      const { data: existing, error: checkError } = await supabase
        .from("hardware_components")
        .select("id, name")
        .eq("name", component.name)
        .maybeSingle()

      if (checkError) {
        console.error(`  ❌ Error checking: ${checkError.message}`)
        failed++
        continue
      }

      if (existing) {
        // Update existing component
        const { error: updateError } = await supabase
          .from("hardware_components")
          .update({
            description: component.description,
            hardware_category: component.hardware_category,
            model_number: component.model_number || null,
            model_3d_url: component.model_3d_url,
            specifications: component.specifications,
            dimensions: component.dimensions || null,
            is_active: component.is_active,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)

        if (updateError) {
          console.error(`  ❌ Failed to update: ${updateError.message}`)
          failed++
        } else {
          console.log(`  ✅ Updated`)
          updated++
        }
      } else {
        // Insert new component
        const { error: insertError } = await supabase.from("hardware_components").insert({
          name: component.name,
          description: component.description,
          hardware_category: component.hardware_category,
          model_number: component.model_number || null,
          model_3d_url: component.model_3d_url,
          specifications: component.specifications,
          dimensions: component.dimensions || null,
          is_active: component.is_active,
        })

        if (insertError) {
          console.error(`  ❌ Failed to insert: ${insertError.message}`)
          failed++
        } else {
          console.log(`  ✅ Inserted`)
          inserted++
        }
      }
    } catch (error) {
      console.error(`  ❌ Unexpected error: ${error.message}`)
      failed++
    }
  }

  console.log("\n" + "=".repeat(50))
  console.log("📊 Summary:")
  console.log(`  ✅ Inserted: ${inserted}`)
  console.log(`  🔄 Updated: ${updated}`)
  console.log(`  ❌ Failed: ${failed}`)
  console.log("=".repeat(50))

  // Display final count
  const { count, error: countError } = await supabase
    .from("hardware_components")
    .select("*", { count: "exact", head: true })

  if (!countError) {
    console.log(`\n📦 Total hardware components in database: ${count}`)
  }
}

seedHardwareComponents().catch((error) => {
  console.error("💥 Fatal error:", error)
  process.exit(1)
})

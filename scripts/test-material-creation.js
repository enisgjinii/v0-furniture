// Test script to verify material creation functionality
import { getSupabaseClient } from "../lib/supabase.js"

async function testMaterialCreation() {
  console.log("=== Testing Material Creation ===")

  try {
    const supabase = getSupabaseClient()

    // Test 1: Check if we can connect to the database
    console.log("1. Testing database connection...")
    const { data: connectionTest, error: connectionError } = await supabase
      .from("wood_materials")
      .select("count")
      .limit(1)

    if (connectionError) {
      console.error("❌ Database connection failed:", connectionError.message)
      return
    }
    console.log("✅ Database connection successful")

    // Test 2: Check authentication
    console.log("2. Testing authentication...")
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession()

    if (authError) {
      console.error("❌ Auth error:", authError.message)
      return
    }

    if (!session) {
      console.log("⚠️ No active session - user needs to be logged in")
      return
    }

    console.log("✅ User authenticated:", session.user.email)

    // Test 3: Check table structure
    console.log("3. Testing table structure...")
    const { data: existingMaterials, error: selectError } = await supabase.from("wood_materials").select("*").limit(1)

    if (selectError) {
      console.error("❌ Table access failed:", selectError.message)
      return
    }
    console.log("✅ Table access successful")

    // Test 4: Try to create a test material
    console.log("4. Testing material creation...")
    const testMaterial = {
      name: `Test Material ${Date.now()}`,
      description: "Test material created by diagnostic script",
      material_type: "plywood",
      available_dimensions: [{ width: 1220, height: 2440, thickness: 18 }],
      base_price: 30.0,
      price_per_sqm: 20.0,
      wait_time_days: 5,
      active: true,
      created_by: session.user.id,
    }

    const { data: newMaterial, error: insertError } = await supabase
      .from("wood_materials")
      .insert([testMaterial])
      .select()
      .single()

    if (insertError) {
      console.error("❌ Material creation failed:", insertError.message)
      console.error("Error details:", insertError)
      return
    }

    console.log("✅ Material created successfully:", newMaterial.name)

    // Test 5: Clean up - delete the test material
    console.log("5. Cleaning up test material...")
    const { error: deleteError } = await supabase.from("wood_materials").delete().eq("id", newMaterial.id)

    if (deleteError) {
      console.error("⚠️ Failed to clean up test material:", deleteError.message)
    } else {
      console.log("✅ Test material cleaned up successfully")
    }

    console.log("\n=== All Tests Completed Successfully ===")
  } catch (error) {
    console.error("❌ Unexpected error during testing:", error)
  }
}

// Run the test
testMaterialCreation()

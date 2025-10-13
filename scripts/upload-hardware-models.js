const { createClient } = require("@supabase/supabase-js")
const fs = require("fs")
const path = require("path")

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("❌ Missing Supabase environment variables")
  console.error("Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

// Hardware models to upload
// Note: You'll need to provide the actual GLB files in the specified paths
const hardwareModels = [
  {
    name: "Kitchen Leg 60mm",
    localPath: "public/models/hardware/kitchen-leg-60.glb",
    bucketPath: "legs/kitchen-leg-60.glb",
    category: "leg",
    description: "Compact kitchen leg for low toe-kick applications",
    dimensions: { height: 60, width: 40, depth: 40 },
  },
  {
    name: "Kitchen Leg 100mm",
    localPath: "public/models/hardware/kitchen-leg-100.glb",
    bucketPath: "legs/kitchen-leg-100.glb",
    category: "leg",
    description: "Standard kitchen cabinet leg height",
    dimensions: { height: 100, width: 40, depth: 40 },
  },
  {
    name: "Kitchen Leg 120mm",
    localPath: "public/models/hardware/kitchen-leg-120.glb",
    bucketPath: "legs/kitchen-leg-120.glb",
    category: "leg",
    description: "Extra clearance for uneven floors or taller toe kicks",
    dimensions: { height: 120, width: 40, depth: 40 },
  },
  {
    name: "Round Leg 100mm",
    localPath: "public/models/hardware/round-leg-100.glb",
    bucketPath: "legs/round-leg-100.glb",
    category: "leg",
    description: "Round profile leg for modern cabinetry",
    dimensions: { height: 100, width: 30, depth: 30 },
  },
  {
    name: "Square Leg 100mm",
    localPath: "public/models/hardware/square-leg-100.glb",
    bucketPath: "legs/square-leg-100.glb",
    category: "leg",
    description: "Square-profile leg with architectural lines",
    dimensions: { height: 100, width: 35, depth: 35 },
  },
  {
    name: "Blazic Leg Detailed",
    localPath: "public/models/hardware/blazic-leg-detailed.glb",
    bucketPath: "legs/blazic-leg-detailed.glb",
    category: "leg",
    description: "Detailed Blazic brand adjustable leg",
    dimensions: { height: 100, width: 40, depth: 40 },
  },
]

async function ensureBucketExists(bucketName) {
  try {
    console.log(`🔍 Checking if bucket '${bucketName}' exists...`)

    const { data: bucketData, error: getBucketError } = await supabase.storage.getBucket(bucketName)

    if (getBucketError && getBucketError.message.includes("not found")) {
      console.log(`📦 Creating bucket: ${bucketName}`)

      const { data: createData, error: createError } = await supabase.storage.createBucket(bucketName, {
        public: true,
        fileSizeLimit: 52428800, // 50MB
        allowedMimeTypes: ["model/gltf-binary", "model/gltf+json", "application/octet-stream"],
      })

      if (createError) {
        console.error(`❌ Error creating bucket ${bucketName}:`, createError)
        return false
      }

      console.log(`✅ Successfully created bucket: ${bucketName}`)
    } else if (getBucketError) {
      console.error(`❌ Error checking bucket ${bucketName}:`, getBucketError)
      return false
    } else {
      console.log(`✅ Bucket '${bucketName}' already exists`)
    }

    return true
  } catch (error) {
    console.error(`❌ Exception ensuring bucket exists:`, error)
    return false
  }
}

async function uploadModel(modelInfo) {
  try {
    // Check if local file exists
    if (!fs.existsSync(modelInfo.localPath)) {
      console.log(`⚠️  File not found: ${modelInfo.localPath}`)
      console.log(`   Skipping ${modelInfo.name}`)
      return null
    }

    console.log(`📤 Uploading: ${modelInfo.name}`)

    // Read the GLB file
    const fileBuffer = fs.readFileSync(modelInfo.localPath)
    const fileSize = fileBuffer.length

    // Upload to Supabase storage
    const { data, error } = await supabase.storage.from("hardware-models").upload(modelInfo.bucketPath, fileBuffer, {
      contentType: "model/gltf-binary",
      cacheControl: "3600",
      upsert: true,
    })

    if (error) {
      console.error(`❌ Error uploading ${modelInfo.bucketPath}:`, error)
      return null
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from("hardware-models").getPublicUrl(modelInfo.bucketPath)

    console.log(`✅ Uploaded: ${modelInfo.name}`)
    console.log(`   URL: ${publicUrl}`)
    console.log(`   Size: ${(fileSize / 1024).toFixed(2)} KB`)

    return {
      ...modelInfo,
      publicUrl,
      fileSize,
    }
  } catch (error) {
    console.error(`❌ Exception uploading ${modelInfo.bucketPath}:`, error)
    return null
  }
}

async function updateHardwareComponent(modelInfo, publicUrl) {
  try {
    // First, check if a hardware component with this name exists
    const { data: existing, error: fetchError } = await supabase
      .from("hardware_components")
      .select("id")
      .eq("name", modelInfo.name)
      .eq("hardware_category", modelInfo.category)
      .single()

    if (fetchError && fetchError.code !== "PGRST116") {
      // PGRST116 is "not found" error
      console.error(`❌ Error checking existing component:`, fetchError)
      return false
    }

    if (existing) {
      // Update existing component
      console.log(`🔄 Updating existing component: ${modelInfo.name}`)

      const { error: updateError } = await supabase
        .from("hardware_components")
        .update({
          model_3d_url: publicUrl,
          model_format: "glb",
          dimensions: modelInfo.dimensions,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id)

      if (updateError) {
        console.error(`❌ Error updating component:`, updateError)
        return false
      }

      console.log(`✅ Updated component: ${modelInfo.name}`)
    } else {
      // Create new component
      console.log(`➕ Creating new component: ${modelInfo.name}`)

      const { error: insertError } = await supabase.from("hardware_components").insert({
        name: modelInfo.name,
        description: modelInfo.description,
        hardware_category: modelInfo.category,
        manufacturer: "Standard",
        brand: "Generic",
        price: 19.99,
        stock_quantity: 100,
        dimensions: modelInfo.dimensions,
        material: "Steel",
        finish: "Powder coated",
        model_3d_url: publicUrl,
        model_format: "glb",
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })

      if (insertError) {
        console.error(`❌ Error creating component:`, insertError)
        return false
      }

      console.log(`✅ Created component: ${modelInfo.name}`)
    }

    return true
  } catch (error) {
    console.error(`❌ Exception updating hardware component:`, error)
    return false
  }
}

async function main() {
  console.log("🚀 Starting hardware model upload to Supabase...\n")

  // Ensure the hardware-models bucket exists
  const bucketReady = await ensureBucketExists("hardware-models")
  if (!bucketReady) {
    console.error("❌ Failed to ensure hardware-models bucket exists")
    console.log("\n💡 Tip: Run the SQL script first:")
    console.log("   scripts/create-hardware-models-bucket.sql")
    process.exit(1)
  }

  console.log("\n📁 Uploading hardware models...\n")

  const uploadResults = []
  const updateResults = []

  for (const modelInfo of hardwareModels) {
    const result = await uploadModel(modelInfo)
    if (result) {
      uploadResults.push(result)

      // Update or create hardware component in database
      const updated = await updateHardwareComponent(modelInfo, result.publicUrl)
      if (updated) {
        updateResults.push(modelInfo.name)
      }
    }
  }

  console.log("\n📊 Upload Summary:")
  console.log(`✅ Successfully uploaded: ${uploadResults.length}/${hardwareModels.length} models`)
  console.log(`✅ Successfully updated database: ${updateResults.length}/${uploadResults.length} components`)

  if (uploadResults.length > 0) {
    console.log("\n🔗 Uploaded model URLs:")
    uploadResults.forEach((result) => {
      console.log(`   ${result.name}: ${result.publicUrl}`)
    })
  }

  const skipped = hardwareModels.length - uploadResults.length
  if (skipped > 0) {
    console.log(`\n⚠️  Skipped ${skipped} model(s) - files not found`)
    console.log("💡 Place your GLB files in the public/models/hardware/ directory")
  }

  console.log("\n✨ Upload process completed!")
  console.log("💡 The hardware components now reference Supabase storage URLs")
}

main().catch(console.error)

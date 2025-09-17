const { createClient } = require("@supabase/supabase-js")

// Initialize Supabase client with service role key for admin operations
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

// Image mappings with blob URLs
const showcaseImages = [
  {
    name: "kitchen-island.png",
    blobUrl:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/modern%20kitchen%20island-FxXVSxc8LsGL86TxE72Dm5NiUcra8a.png",
    path: "landing/kitchen-island.png",
  },
  {
    name: "bedroom-furniture.png",
    blobUrl: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/bedroom-wVjN6jUcPG8fu1qCbe43MNDz1weRy7.png",
    path: "landing/bedroom-furniture.png",
  },
  {
    name: "study-desk-modern.png",
    blobUrl: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/study%20desk-28nvt7XeLsH9d9vSzaTHa9sd49QwuR.png",
    path: "landing/study-desk-modern.png",
  },
  {
    name: "walk-in-closet.png",
    blobUrl:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/walk-in%20closet-LBCcmFa8La6fKvN2YwB4xzk7TDdjzi.png",
    path: "landing/walk-in-closet.png",
  },
  {
    name: "bathroom-setup.png",
    blobUrl:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Bathroom%20setup-CmI8SKs1O6tQsscicSCFgtd1MW3vND.png",
    path: "landing/bathroom-setup.png",
  },
  {
    name: "entertainment-center.png",
    blobUrl:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/entertainment%20center-3D5T3PmbS3u8j0mhjWOyZSo2lqNMHw.png",
    path: "landing/entertainment-center.png",
  },
]

async function uploadShowcaseImages() {
  try {
    console.log("🚀 Starting showcase images upload...")

    // Ensure images bucket exists
    const { data: buckets } = await supabase.storage.listBuckets()
    const imagesBucket = buckets?.find((bucket) => bucket.name === "images")

    if (!imagesBucket) {
      console.log("📦 Creating images bucket...")
      const { error: bucketError } = await supabase.storage.createBucket("images", {
        public: true,
        allowedMimeTypes: ["image/*"],
      })

      if (bucketError) {
        console.error("❌ Failed to create bucket:", bucketError.message)
        return
      }
      console.log("✅ Images bucket created successfully")
    }

    // Upload each image
    for (const image of showcaseImages) {
      try {
        console.log(`📥 Downloading ${image.name}...`)

        // Fetch image from blob URL
        const response = await fetch(image.blobUrl)
        if (!response.ok) {
          throw new Error(`Failed to fetch ${image.name}: ${response.statusText}`)
        }

        const imageBuffer = await response.arrayBuffer()
        const uint8Array = new Uint8Array(imageBuffer)

        console.log(`📤 Uploading ${image.name} to Supabase...`)

        // Upload to Supabase storage
        const { data, error } = await supabase.storage.from("images").upload(image.path, uint8Array, {
          contentType: "image/png",
          upsert: true,
        })

        if (error) {
          console.error(`❌ Failed to upload ${image.name}:`, error.message)
        } else {
          console.log(`✅ Successfully uploaded ${image.name}`)
        }
      } catch (imageError) {
        console.error(`❌ Error processing ${image.name}:`, imageError.message)
      }
    }

    console.log("🎉 Showcase images upload completed!")
  } catch (error) {
    console.error("❌ Upload process failed:", error.message)
  }
}

// Run the upload
uploadShowcaseImages()

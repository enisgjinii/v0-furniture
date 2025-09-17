const { createClient } = require("@supabase/supabase-js")

async function uploadImages() {
  console.log("Starting image upload to Supabase...")

  // Initialize Supabase client with service role key for admin operations
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

  // Images to upload with their blob URLs
  const images = [
    {
      name: "furniture-configurator-demo.gif",
      url: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/gif%20landing%20page.gif-wDbgD6Mnedw4GKjV1y0Renajwapr5b.jpeg",
      path: "landing/furniture-configurator-demo.gif",
    },
    {
      name: "kitchen-island.png",
      url: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/modern%20kitchen%20island-FxXVSxc8LsGL86TxE72Dm5NiUcra8a.png",
      path: "landing/kitchen-island.png",
    },
    {
      name: "bedroom-furniture.png",
      url: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/bedroom-sTd5Z69hgT7RTSWOn2yFFjeLietUGQ.png",
      path: "landing/bedroom-furniture.png",
    },
    {
      name: "study-desk-modern.png",
      url: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/study%20desk-bm6UmFgF8I4wiNexWjrACPOn1Bj5Ue.png",
      path: "landing/study-desk-modern.png",
    },
    {
      name: "walk-in-closet.png",
      url: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/walk-in%20closet-wlyZwqKKLBIARjmWMZq4gs5wEbC2Uv.png",
      path: "landing/walk-in-closet.png",
    },
    {
      name: "bathroom-setup.png",
      url: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Bathroom%20setup-92hm9ZUvu5FcJwonzY7o05ahoSWkQL.png",
      path: "landing/bathroom-setup.png",
    },
    {
      name: "entertainment-center.png",
      url: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/entertainment%20center-6aOBWmR7i0beasIXQMfGMiUJ5r42mh.png",
      path: "landing/entertainment-center.png",
    },
  ]

  try {
    // Ensure the images bucket exists
    const { data: buckets } = await supabase.storage.listBuckets()
    const imagesBucket = buckets?.find((bucket) => bucket.name === "images")

    if (!imagesBucket) {
      console.log("Creating images bucket...")
      const { error: bucketError } = await supabase.storage.createBucket("images", {
        public: true,
        allowedMimeTypes: ["image/*"],
        fileSizeLimit: 10485760, // 10MB
      })

      if (bucketError) {
        console.error("Failed to create bucket:", bucketError)
        return
      }
    }

    // Upload each image
    for (const image of images) {
      try {
        console.log(`Downloading ${image.name}...`)
        const response = await fetch(image.url)

        if (!response.ok) {
          console.error(`Failed to download ${image.name}: ${response.statusText}`)
          continue
        }

        const arrayBuffer = await response.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)

        console.log(`Uploading ${image.name} to Supabase...`)
        const { error: uploadError } = await supabase.storage.from("images").upload(image.path, buffer, {
          contentType: response.headers.get("content-type") || "image/png",
          upsert: true,
        })

        if (uploadError) {
          console.error(`Failed to upload ${image.name}:`, uploadError)
        } else {
          console.log(`✅ Successfully uploaded ${image.name}`)
        }
      } catch (error) {
        console.error(`Error processing ${image.name}:`, error)
      }
    }

    console.log("Image upload process completed!")
  } catch (error) {
    console.error("Script failed:", error)
  }
}

uploadImages()

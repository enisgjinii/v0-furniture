const { createClient } = require("@supabase/supabase-js")
const fs = require("fs")
const path = require("path")

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing Supabase environment variables")
  console.error("Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

// Images that need to be uploaded to Supabase
const imagesToUpload = [
  {
    localPath: "public/images/furniture-configurator-demo.gif",
    bucketPath: "landing/furniture-configurator-demo.gif",
    description: "Main hero GIF showing 3D configurator",
    blobUrl:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/gif%20landing%20page.gif-wDbgD6Mnedw4GKjV1y0Renajwapr5b.jpeg",
  },
  {
    localPath: "public/images/modern-kitchen-island.png",
    bucketPath: "landing/modern-kitchen-island.png",
    description: "Modern kitchen island showcase image",
    blobUrl:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/modern%20kitchen%20island-FxXVSxc8LsGL86TxE72Dm5NiUcra8a.png",
  },
  {
    localPath: "public/images/bedroom.png",
    bucketPath: "landing/bedroom.png",
    description: "Bedroom furniture showcase image",
    blobUrl: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/bedroom-wVjN6jUcPG8fu1qCbe43MNDz1weRy7.png",
  },
  {
    localPath: "public/images/study-desk.png",
    bucketPath: "landing/study-desk.png",
    description: "Study desk showcase image",
    blobUrl: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/study%20desk-28nvt7XeLsH9d9vSzaTHa9sd49QwuR.png",
  },
  {
    localPath: "public/images/walk-in-closet.png",
    bucketPath: "landing/walk-in-closet.png",
    description: "Walk-in closet showcase image",
    blobUrl:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/walk-in%20closet-LBCcmFa8La6fKvN2YwB4xzk7TDdjzi.png",
  },
  {
    localPath: "public/images/bathroom-setup.png",
    bucketPath: "landing/bathroom-setup.png",
    description: "Bathroom setup showcase image",
    blobUrl:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Bathroom%20setup-CmI8SKs1O6tQsscicSCFgtd1MW3vND.png",
  },
  {
    localPath: "public/images/entertainment-center.png",
    bucketPath: "landing/entertainment-center.png",
    description: "Entertainment center showcase image",
    blobUrl:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/entertainment%20center-3D5T3PmbS3u8j0mhjWOyZSo2lqNMHw.png",
  },
]

async function fetchWithFallback(url) {
  try {
    // Try native fetch first (Node.js 18+)
    if (typeof fetch !== "undefined") {
      return await fetch(url)
    }

    // Fallback for older Node.js versions
    const https = require("https")
    const http = require("http")

    return new Promise((resolve, reject) => {
      const client = url.startsWith("https:") ? https : http

      client
        .get(url, (res) => {
          const chunks = []
          res.on("data", (chunk) => chunks.push(chunk))
          res.on("end", () => {
            const buffer = Buffer.concat(chunks)
            resolve({
              ok: res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode,
              headers: {
                get: (name) => res.headers[name.toLowerCase()],
              },
              arrayBuffer: () =>
                Promise.resolve(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)),
            })
          })
          res.on("error", reject)
        })
        .on("error", reject)
    })
  } catch (error) {
    throw error
  }
}

async function ensureBucketExists(bucketName) {
  try {
    console.log(`🔍 Checking if bucket '${bucketName}' exists...`)

    const { data: bucketData, error: getBucketError } = await supabase.storage.getBucket(bucketName)

    if (getBucketError && getBucketError.message.includes("not found")) {
      console.log(`📦 Creating bucket: ${bucketName}`)

      const { data: createData, error: createError } = await supabase.storage.createBucket(bucketName, {
        public: true,
        allowedMimeTypes: ["image/*"],
        fileSizeLimit: 10485760, // 10MB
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

async function uploadImage(localPath, bucketPath, description, options = {}) {
  try {
    let fileBuffer
    let contentType = "image/png"

    // Try to read local file first
    if (fs.existsSync(localPath)) {
      fileBuffer = fs.readFileSync(localPath)
      console.log(`📁 Using local file: ${localPath}`)
    }
    // Try to download from blob URL if provided
    else if (options.blobUrl) {
      console.log(`🌐 Downloading from blob URL: ${options.blobUrl}`)
      try {
        const response = await fetchWithFallback(options.blobUrl)
        if (!response.ok) throw new Error(`HTTP ${response.status}`)

        const arrayBuffer = await response.arrayBuffer()
        fileBuffer = Buffer.from(arrayBuffer)

        // Determine content type from response or file extension
        contentType = response.headers.get("content-type") || contentType
        console.log(`✅ Downloaded from blob URL`)
      } catch (fetchError) {
        console.error(`❌ Failed to download from blob URL:`, fetchError)
        if (options.generatePlaceholder) {
          return await createPlaceholderImage(bucketPath, description)
        }
        return null
      }
    }
    // Generate placeholder if requested
    else if (options.generatePlaceholder) {
      console.log(`📝 Generating placeholder for: ${description}`)
      return await createPlaceholderImage(bucketPath, description)
    }
    // File not found and no alternatives
    else {
      console.log(`⚠️  File not found: ${localPath} - ${description}`)
      return null
    }

    // Determine content type from file extension if not set
    const fileExtension = path.extname(bucketPath).toLowerCase()
    if (fileExtension === ".gif") contentType = "image/gif"
    else if (fileExtension === ".jpg" || fileExtension === ".jpeg") contentType = "image/jpeg"
    else if (fileExtension === ".webp") contentType = "image/webp"
    else if (fileExtension === ".png") contentType = "image/png"

    console.log(`📤 Uploading: ${description}`)

    // Upload to Supabase storage
    const { data, error } = await supabase.storage.from("images").upload(bucketPath, fileBuffer, {
      contentType,
      cacheControl: "3600",
      upsert: true,
    })

    if (error) {
      console.error(`❌ Error uploading ${bucketPath}:`, error)
      return null
    }

    // Get public URL
    const { data: urlData } = supabase.storage.from("images").getPublicUrl(bucketPath)

    console.log(`✅ Uploaded: ${description}`)
    console.log(`   URL: ${urlData.publicUrl}`)

    return urlData.publicUrl
  } catch (error) {
    console.error(`❌ Exception uploading ${bucketPath}:`, error)
    return null
  }
}

async function createPlaceholderImage(bucketPath, description) {
  try {
    // Create a simple placeholder text file that can be used as fallback
    const placeholderText = `Placeholder for: ${description}\nPath: ${bucketPath}\nGenerated: ${new Date().toISOString()}`
    const placeholderBuffer = Buffer.from(placeholderText, "utf8")

    const placeholderPath = bucketPath.replace(/\.(png|jpg|jpeg|gif|webp)$/i, ".txt")

    const { data, error } = await supabase.storage.from("images").upload(placeholderPath, placeholderBuffer, {
      contentType: "text/plain",
      cacheControl: "3600",
      upsert: true,
    })

    if (error) {
      console.error(`❌ Error creating placeholder for ${bucketPath}:`, error)
      return null
    }

    const { data: urlData } = supabase.storage.from("images").getPublicUrl(placeholderPath)
    console.log(`📝 Created placeholder: ${description}`)

    return urlData.publicUrl
  } catch (error) {
    console.error(`❌ Exception creating placeholder:`, error)
    return null
  }
}

async function main() {
  console.log("🚀 Starting landing page image upload to Supabase...\n")

  // Ensure the images bucket exists
  const bucketReady = await ensureBucketExists("images")
  if (!bucketReady) {
    console.error("❌ Failed to ensure images bucket exists")
    process.exit(1)
  }

  console.log("\n📁 Uploading images...\n")

  const uploadResults = {}

  for (const image of imagesToUpload) {
    const url = await uploadImage(image.localPath, image.bucketPath, image.description, {
      blobUrl: image.blobUrl,
      generatePlaceholder: image.generatePlaceholder,
    })
    if (url) {
      uploadResults[image.bucketPath] = url
    }
  }

  console.log("\n📊 Upload Summary:")
  console.log(`✅ Successfully processed: ${Object.keys(uploadResults).length}/${imagesToUpload.length} images`)

  if (Object.keys(uploadResults).length > 0) {
    console.log("\n🔗 Processed image URLs:")
    Object.entries(uploadResults).forEach(([path, url]) => {
      console.log(`   ${path}: ${url}`)
    })
  }

  console.log("\n✨ Upload process completed!")
  console.log("💡 The landing page is already configured to use these Supabase URLs")
}

main().catch(console.error)

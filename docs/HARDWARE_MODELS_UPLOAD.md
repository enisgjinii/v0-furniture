# Hardware Models Upload Guide

This guide explains how to upload hardware 3D models (GLB files) to Supabase storage and link them to the hardware_components table.

## Prerequisites

1. Supabase project set up with environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

2. GLB model files ready in `public/models/hardware/` directory

## Steps

### 1. Create Storage Bucket

First, create the storage bucket for hardware models by running the SQL script:

\`\`\`bash
# Run this script in your Supabase SQL editor or via the v0 script runner
scripts/create-hardware-models-bucket.sql
\`\`\`

This will:
- Create a `hardware-models` bucket with 50MB file size limit
- Set up RLS policies for public read access
- Allow authenticated users to upload/update/delete models

### 2. Prepare GLB Files

Place your GLB model files in the `public/models/hardware/` directory with these names:
- `kitchen-leg-60.glb`
- `kitchen-leg-100.glb`
- `kitchen-leg-120.glb`
- `round-leg-100.glb`
- `square-leg-100.glb`
- `blazic-leg-detailed.glb`

Or modify the `hardwareModels` array in `scripts/upload-hardware-models.js` to match your file names.

### 3. Upload Models

Run the upload script:

\`\`\`bash
node scripts/upload-hardware-models.js
\`\`\`

This script will:
- Check if the storage bucket exists
- Upload each GLB file to Supabase storage
- Get the public URL for each uploaded model
- Update or create hardware_components records with the model URLs

### 4. Verify Upload

After running the script, you should see:
- ✅ Success messages for each uploaded model
- 🔗 Public URLs for the uploaded models
- ✅ Database update confirmations

You can verify in Supabase:
1. Go to Storage → hardware-models bucket
2. Check that your GLB files are there
3. Go to Table Editor → hardware_components
4. Verify that `model_3d_url` fields are populated with Supabase URLs

## Model File Format

The GLB files should be:
- Binary glTF format (.glb extension)
- Optimized for web (< 5MB recommended)
- Properly scaled (1 unit = 1mm recommended)
- Centered at origin

## Troubleshooting

### Files Not Found
If you see "⚠️ File not found" messages:
- Check that GLB files exist in `public/models/hardware/`
- Verify file names match the script configuration
- Ensure file permissions allow reading

### Upload Errors
If uploads fail:
- Verify Supabase environment variables are set
- Check that the storage bucket was created successfully
- Ensure you have sufficient storage quota in Supabase

### Database Update Errors
If database updates fail:
- Verify the hardware_components table exists
- Check that you have write permissions
- Review the error messages for specific issues

## Next Steps

After uploading models:
1. Update frontend components to use Supabase URLs instead of local paths
2. Test model loading in the builder interface
3. Add more hardware models as needed
4. Consider adding image thumbnails for each hardware component

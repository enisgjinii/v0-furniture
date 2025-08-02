-- Alternative: Storage Setup Instructions for Supabase Dashboard
-- If the SQL approach doesn't work, use the Supabase Dashboard instead

/*
INSTRUCTIONS FOR SUPABASE DASHBOARD SETUP:

1. Go to your Supabase project dashboard
2. Navigate to Storage > Buckets
3. Create the following buckets:

BUCKET 1: materials
- Name: materials
- Public: Yes
- File size limit: 5MB
- Allowed MIME types: image/jpeg, image/jpg, image/png, image/webp, image/gif

BUCKET 2: public  
- Name: public
- Public: Yes
- File size limit: 5MB
- Allowed MIME types: image/jpeg, image/jpg, image/png, image/webp, image/gif

BUCKET 3: images
- Name: images
- Public: Yes  
- File size limit: 5MB
- Allowed MIME types: image/jpeg, image/jpg, image/png, image/webp, image/gif

4. The default RLS policies should allow:
   - Authenticated users to upload files
   - Public read access to files
   
5. If you need custom policies, set them up in Storage > Policies

After creating these buckets, the material upload functionality should work.
*/

-- Run this query to verify buckets exist:
SELECT 'Checking for required storage buckets...' as status;
SELECT 
  id,
  name, 
  public,
  file_size_limit,
  allowed_mime_types,
  CASE 
    WHEN id IN ('materials', 'public', 'images') THEN '✅ Required bucket found'
    ELSE '❌ Not a required bucket'
  END as status
FROM storage.buckets 
ORDER BY id;

-- Check if all required buckets exist
SELECT 
  CASE 
    WHEN COUNT(*) >= 3 THEN '✅ All required buckets are configured'
    ELSE '❌ Missing required buckets. Please create them via Dashboard.'
  END as overall_status
FROM storage.buckets 
WHERE id IN ('materials', 'public', 'images');

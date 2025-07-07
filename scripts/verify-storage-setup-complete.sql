-- Verify storage buckets and their configuration
SELECT 
  'Storage Setup Verification' as section,
  id as bucket_name,
  name,
  public,
  file_size_limit,
  allowed_mime_types,
  created_at
FROM storage.buckets 
WHERE id IN ('materials', 'hardware', 'patterns', 'gallery')
ORDER BY id;

-- Count objects in each bucket
SELECT 
  'Object Counts' as section,
  bucket_id,
  COUNT(*) as object_count
FROM storage.objects 
WHERE bucket_id IN ('materials', 'hardware', 'patterns', 'gallery')
GROUP BY bucket_id
UNION ALL
SELECT 'Total Objects', '', COUNT(*)::text
FROM storage.objects 
WHERE bucket_id IN ('materials', 'hardware', 'patterns', 'gallery');
